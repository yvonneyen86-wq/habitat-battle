/* Classroom-runner check: loads the runner's own testbench page (https://reading-cert.vercel.app/cr-kit/testbench.html,
   or a saved copy given as TESTBENCH=path) with this repo's index.html as the activity, plays one battle question
   and reads the testbench checklist (items 2–8; item 1 "opens alone" is what tests.js / lesson.js cover).
   usage: node tools/e2e/runner.js   (FINAL=1: the battle is a Build Battle + Final and the runner's cr:end arrives in the middle of the Final) */
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');const http=require('http');
const MOCK=fs.readFileSync(path.join(__dirname,'mockpeer.js'),'utf8');const ROOT=path.join(__dirname,'..','..');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const BENCH_URL='https://reading-cert.vercel.app/cr-kit/testbench.html';
(async()=>{
  /* the testbench is served from the same local server (an https page may not embed http://127.0.0.1 frames) */
  const bench=process.env.TESTBENCH?fs.readFileSync(process.env.TESTBENCH):Buffer.from(await (await fetch(BENCH_URL)).arrayBuffer());
  const srv=http.createServer((q,r)=>{let f=decodeURIComponent(q.url.split('?')[0]);if(f==='/__bench.html'){r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return r.end(bench);}if(f==='/')f='/index.html';const fp=path.join(ROOT,f);if(!fp.startsWith(ROOT))return r.writeHead(403).end();fs.readFile(fp,(e,d)=>{if(e)return r.writeHead(404).end();r.writeHead(200,{'Content-Type':fp.endsWith('.html')?'text/html; charset=utf-8':'text/plain; charset=utf-8'});r.end(d);});});
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));const game=`http://127.0.0.1:${srv.address().port}/index.html`;
  const browser=await chromium.launch();const ctx=await browser.newContext({viewport:{width:1500,height:1000}});const errors=[];const reg=new Map();
  await ctx.route(/cdn\.jsdelivr|cdnjs\.cloudflare|fonts\.g|drive\.google|googleusercontent/,r=>r.abort());
  /* board and tablets are iframes of one page: route the mock PeerJS by frame */
  await ctx.exposeBinding('__net',async({frame},m)=>{
    if(m.k==='reg'){reg.set(m.id,frame);return;}if(m.k==='unreg'){if(reg.get(m.id)===frame)reg.delete(m.id);return;}
    const t=reg.get(m.to);if(!t||t.isDetached()){if(m.k==='connect')frame.evaluate(x=>window.__recv(x),{k:'nopeer',to:m.from}).catch(()=>{});return;}
    t.evaluate(x=>window.__recv(x),m).catch(()=>{});});
  await ctx.addInitScript(MOCK);
  const page=await ctx.newPage();
  page.on('pageerror',e=>errors.push('PAGEERROR '+e.message));page.on('console',m=>{if(m.type()==='error'&&!/ERR_FAILED|Failed to load resource/.test(m.text()))errors.push('console.error '+m.text().slice(0,300));});
  await page.goto(`http://127.0.0.1:${srv.address().port}/__bench.html`);await page.fill('#url',game);await page.click('#go');
  const board=()=>page.frames().find(f=>/screen=board/.test(f.url()));const tabs=()=>page.frames().filter(f=>/screen=tablet/.test(f.url()));
  await page.waitForFunction(()=>document.querySelector('#check li[data-k="ready"]').classList.contains('ok'),null,{timeout:20000});
  await board().waitForFunction(()=>typeof S!=='undefined'&&S&&Object.values(S.players).filter(p=>p.online).length>=2,null,{timeout:20000});
  const noJoinUI=await board().evaluate(()=>!document.querySelector('#qr canvas,#qr img')&&!/New class/.test(document.body.innerText));
  /* every step waits for its own result, never for a fixed time (all.js runs other browsers beside this one) */
  const FIN=!!process.env.FINAL;const on=async(fr,name,fn,arg)=>{await fr.waitForFunction(fn,arg===undefined?null:arg,{timeout:20000}).catch(()=>{throw new Error('timeout: '+name);});};
  let finOK=true,finInfo='',setupOK=true;
  if(FIN){/* the teacher chooses the Final with ⚙️ Setup inside the runner: real clicks */
    const b=board();await b.click('[data-act="setup"]');await b.click('[data-act="d-mode"][data-k="final"]');await b.click('[data-act="d-min"][data-n="15"]');await b.click('[data-act="d-save"]');
    setupOK=await b.evaluate(()=>S.final===true&&S.battleMin===15);}
  await board().evaluate(()=>{S.talk=0;document.querySelector('[data-act="start-battle"]').click();});await on(board(),'battle started',()=>S.phase==='battle'&&!H.busy);
  await board().evaluate(()=>nextRound(battleQs().find(q=>q.type==='T')));
  for(const t of tabs()){await on(t,'answer box on the tablet',()=>!!document.querySelector('#ans')&&!!document.querySelector('[data-sact="send"]:not([disabled])'));await t.evaluate(()=>{const a=document.querySelector('#ans');a.value='Bears eat fish and berries.';a.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-sact="send"]').click();});}
  await on(board(),'both answers on the board',n=>Object.keys(S.battle.subs).length>=n&&!H.busy&&!!document.querySelector('[data-act="tier"]'),tabs().length);
  await board().evaluate(()=>document.querySelector('[data-act="tier"]').click());await on(board(),'one answer graded',()=>Object.keys(S.battle.ok).length>=1);
  if(FIN){/* preliminary → the Final → a knock from a tablet → cr:end */
    await board().evaluate(async()=>{H.rules=false;await resolveRound();startFinal();S.battle.base.forEach(x=>{x.n=x.goal-1;x.lv=3;});S.battle.fin.show=false;changed();await nextRound({type:'S',text:'Tell us about bears.',model:''});Object.keys(S.players).forEach(p=>markCorrect(p,1));});
    const t=tabs()[0];await on(t,'Knock button open on the tablet',()=>{const b=document.querySelector('[data-k="knock"]');return !!b&&!b.disabled;});await t.evaluate(()=>document.querySelector('[data-k="knock"]').click());
    await on(board(),'the board has the knock',()=>Object.values(S.battle.acts).some(a=>a==='knock'||(a&&(a.k==='knock'||a.kind==='knock'))));
    await board().evaluate(()=>resolveRound());await on(board(),'round resolved',()=>!H.busy);}
  await page.click('#end');await on(page,'finish reached the runner',()=>{const li=document.querySelector('#check li[data-k="finish"]');return li.classList.contains('ok')||li.classList.contains('bad');}).catch(()=>{});await sleep(300);
  if(FIN){const r=await board().evaluate(()=>({st:S.battle&&S.battle.fin&&S.battle.fin.st,ph:S.phase,fin:S.results&&S.results.fin,kn:S.battle&&S.battle.ev.filter(e=>e[2]<0).length}));finOK=r.st==='final'&&r.kn===1&&r.ph==='end'&&!!r.fin&&r.fin[0].w.length===1;finInfo=JSON.stringify(r);}
  const res=await page.evaluate(()=>[...document.querySelectorAll('#check li')].map(li=>[li.dataset.k,li.classList.contains('ok')?'ok':li.classList.contains('bad')?'BAD':'-',(li.querySelector('.hint')||{}).textContent||'']));
  let bad=0;for(const [k,st,hint] of res){if(k==='solo')continue;if(st!=='ok')bad++;console.log((st==='ok'?'PASS ':'FAIL ')+k+(hint?'  · '+hint.trim().slice(0,80):''));}
  console.log((noJoinUI?'PASS ':'FAIL ')+'board shows no QR / New class inside the runner');if(!noJoinUI)bad++;
  if(FIN){console.log((setupOK?'PASS ':'FAIL ')+'inside the runner the teacher can open Setup and choose the Final');if(!setupOK)bad++;console.log((finOK?'PASS ':'FAIL ')+'the lesson ends in the Final: the match is decided by progress  · '+finInfo);if(!finOK)bad++;}
  console.log((errors.length?'FAIL ':'PASS ')+'no page errors'+(errors.length?'  · '+errors.join(' | ').slice(0,300):''));if(errors.length)bad++;
  console.log(bad?`\n${bad} check(s) failed`:'\nRunner testbench: all green');
  await browser.close();srv.close();process.exit(bad?1:0);
})().catch(e=>{console.error('SCRIPT FAIL',e);process.exit(2);});
