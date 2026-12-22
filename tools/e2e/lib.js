/* Test world: one teacher page + student pages in separate browser contexts, joined by a mock PeerJS (mockpeer.js) routed through Playwright. */
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const MOCK=fs.readFileSync(path.join(__dirname,'mockpeer.js'),'utf8');
const http=require('http');const ROOT=path.join(__dirname,'..','..');
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.txt':'text/plain; charset=utf-8','.json':'application/json','.png':'image/png'};
/* tiny static server for the repo root, so the suite needs nothing but `node` */
function serve(){return new Promise(res=>{const srv=http.createServer((q,r)=>{let f=decodeURIComponent(q.url.split('?')[0]);if(f==='/__runner.html'){r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return r.end('<!doctype html><html><body></body></html>');}/* bare parent page: the runner's place in iframe checks */if(f==='/')f='/index.html';const fp=path.join(ROOT,f);if(!fp.startsWith(ROOT))return r.writeHead(403).end();fs.readFile(fp,(e,d)=>{if(e)return r.writeHead(404).end();r.writeHead(200,{'Content-Type':MIME[path.extname(fp)]||'application/octet-stream'});r.end(d);});});srv.listen(0,'127.0.0.1',()=>res(srv));});}
const shot=async(page,name)=>{if(process.env.SHOTS){fs.mkdirSync(process.env.SHOTS,{recursive:true});await page.screenshot({path:path.join(process.env.SHOTS,name+'.png')});}};
async function world(opts={}){
  const srv=process.env.BASE?null:await serve();const BASE=process.env.BASE||`http://127.0.0.1:${srv.address().port}/index.html`;
  const browser=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});/* fake microphone for the voice-answer tests */const reg=new Map();const links=[];const errors=[];const all=[];
  async function mk(name,url,vp){
    const ctx=await browser.newContext({viewport:vp||{width:1366,height:768},deviceScaleFactor:+process.env.DSF||1,permissions:['microphone','clipboard-read','clipboard-write']});
    await ctx.route(/cdn\.jsdelivr|cdnjs\.cloudflare|fonts\.g|drive\.google|googleusercontent/,r=>r.abort());
    /* THREE_JS=/path/three.min.js (r128): run with the real 3D houses instead of the 2D ones */
    if(process.env.THREE_JS)await ctx.route(/cdnjs\.cloudflare.*three/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(process.env.THREE_JS,'utf8')}));
    /* routed by frame, so a board and tablets that are iframes of one page (classroom-runner checks) work like separate pages */
    await ctx.exposeBinding('__net',async({frame},m)=>{
      if(m.k==='reg'){reg.set(m.id,frame);return;}
      if(m.k==='unreg'){if(reg.get(m.id)===frame)reg.delete(m.id);return;}
      if(m.k==='connect')links.push({a:m.from,b:m.to,cn:m.cn});
      const t=reg.get(m.to);
      if(!t||t.isDetached()){if(m.k==='connect')frame.evaluate(x=>window.__recv(x),{k:'nopeer',to:m.from}).catch(()=>{});return;}
      t.evaluate(x=>window.__recv(x),m).catch(()=>{});
    });
    await ctx.addInitScript(MOCK);
    if(opts.init)await ctx.addInitScript(opts.init);
    const page=await ctx.newPage();
    /* a reloading page drops its data channels like a real browser: the other side gets 'close' (teacher or tablet reload) */
    page.on('framenavigated',f=>{const mine=[...reg].filter(([,fr])=>fr===f).map(([id])=>id);if(!mine.length)return;mine.forEach(id=>reg.delete(id));
      for(let i=links.length-1;i>=0;i--){const l=links[i];const side=mine.includes(l.a)?[l.a,l.b]:mine.includes(l.b)?[l.b,l.a]:null;if(!side)continue;links.splice(i,1);const t=reg.get(side[1]);if(t&&!t.isDetached())t.evaluate(x=>window.__recv(x),{k:'close',from:side[0],to:side[1],cn:l.cn}).catch(()=>{});}});
    page.on('pageerror',e=>{errors.push(`[${name}] PAGEERROR ${e.message}\n${(e.stack||'').split('\n').slice(0,4).join('\n')}`);});
    page.on('console',msg=>{if(msg.type()==='error'){const t=msg.text();if(/net::ERR_FAILED|Failed to load resource/.test(t))return;errors.push(`[${name}] console.error ${t.slice(0,600)}`);}});
    await page.goto(url);all.push(page);page._name=name;return page;
  }
  return {browser,mk,errors,reg,BASE,close:async()=>{await browser.close();if(srv)srv.close();}};
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// visible buttons summary
async function btns(page,sel='body'){return page.evaluate(sel=>[...document.querySelectorAll(sel+' [data-act],'+sel+' [data-s],'+sel+' button')].filter(b=>b.offsetParent!==null).map(b=>(b.dataset.act||b.dataset.s||b.id||'?')+(b.disabled?'(dis)':'')+':'+b.textContent.trim().slice(0,24)).join(' | '),sel);}
module.exports={world,sleep,btns,shot};
