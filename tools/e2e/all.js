/* Everything to run before a change goes live, in one command:  node tools/e2e/all.js
   (syntax of the three inline scripts, bank check, 3D smoke test, regression checks, Build Battle checks, Build Battle + Final checks, one bot-played lesson per battle game, runner testbench with and without the Final)
   Prints one PASS/FAIL line per step; exit code 1 if any step fails. QUICK=1 skips the lessons and the runner testbench; LANES=1 runs the browser steps one after another. */
const {spawnSync,spawn}=require('child_process');const fs=require('fs');const path=require('path');const os=require('os');
const ROOT=path.join(__dirname,'..','..');const steps=[];
const run=(name,cmd,args,opt={})=>{const t0=Date.now();const r=spawnSync(cmd,args,{cwd:ROOT,encoding:'utf8',timeout:opt.timeout||600000,env:process.env});const out=(r.stdout||'')+(r.stderr||'');const ok=r.status===0&&(!opt.ok||opt.ok(out));
  steps.push([name,ok]);console.log(`${ok?'PASS':'FAIL'}  ${name}  (${Math.round((Date.now()-t0)/1000)}s)`);if(!ok)console.log(out.split('\n').filter(l=>opt.show?opt.show(l):true).slice(-25).map(l=>'      '+l.slice(0,300)).join('\n'));};
/* 1. every inline <script> of index.html must parse */
{const html=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');const parts=[...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);let ok=parts.length>=3,msg='';
  parts.forEach((src,i)=>{const f=path.join(os.tmpdir(),`hb-inline-${process.pid}-${i}.js`);fs.writeFileSync(f,src);const r=spawnSync(process.execPath,['--check',f],{encoding:'utf8'});fs.unlinkSync(f);if(r.status!==0){ok=false;msg+=(r.stderr||'').split('\n').slice(0,6).join('\n')+'\n';}});
  steps.push(['inline scripts parse',ok]);console.log(`${ok?'PASS':'FAIL'}  inline scripts parse (${parts.length} scripts)`);if(!ok)console.log(msg);}
run('bank files (tools/check_bank.py)','python3',['tools/check_bank.py'],{ok:o=>/\bOK\s*$/.test(o.trim())});
run('3D stage smoke test (3d/stubtest.js)',process.execPath,['3d/stubtest.js'],{ok:o=>/smoke ok/.test(o)});
/* the browser steps do not depend on each other and run in lanes: 2 at a time on 4 cores or fewer, 3 on a bigger machine; LANES=1 = one after another */
const LANES=Math.max(1,Math.min(8,parseInt(process.env.LANES,10)||(os.cpus().length>4?3:2)));
const runA=(name,args,opt={})=>new Promise(done=>{const t0=Date.now();let out='';const c=spawn(process.execPath,args,{cwd:ROOT,env:{...process.env,...(opt.env||{})}});const to=setTimeout(()=>c.kill('SIGKILL'),opt.timeout||600000);
  c.stdout.on('data',d=>out+=d);c.stderr.on('data',d=>out+=d);c.on('close',code=>{clearTimeout(to);const ok=code===0;steps.push([name,ok]);console.log(`${ok?'PASS':'FAIL'}  ${name}  (${Math.round((Date.now()-t0)/1000)}s)`);
    if(!ok)console.log(out.split('\n').filter(l=>opt.show?opt.show(l):true).slice(-25).map(l=>'      '+l.slice(0,300)).join('\n'));done();});});
const ls=l=>/^!!|problem|FAIL|Error/.test(l),ts=l=>/FAIL|passed|Error/.test(l);
(async()=>{
const quick=!!process.env.QUICK;
/* the longest step first; every free lane takes the next one */
const jobs=[
  ['regression checks (tools/e2e/tests.js)',['tools/e2e/tests.js'],{show:ts}],
  ['Build Battle checks (tools/e2e/build.js)',['tools/e2e/build.js'],{show:ts}],
  ['Build Battle + Final checks (tools/e2e/final.js)',['tools/e2e/final.js'],{show:ts}],
  ...(quick?[]:[
  ['classroom-runner testbench (tools/e2e/runner.js)',['tools/e2e/runner.js'],{timeout:180000}],
  ['classroom-runner testbench in the Final (FINAL=1 tools/e2e/runner.js)',['tools/e2e/runner.js'],{timeout:180000,env:{FINAL:'1'}}],
  ['bot-played lesson OD1 U1, Build Battle + Final (BATTLE=final tools/e2e/lesson.js)',['tools/e2e/lesson.js','OD1','1','.8','9'],{show:ls,env:{BATTLE:'final'}}],
  ['bot-played lesson OD1 U1, Classic Battle (BATTLE=fight tools/e2e/lesson.js)',['tools/e2e/lesson.js','OD1','1','.8','6'],{show:ls,env:{BATTLE:'fight'}}],
  ['bot-played lesson OD1 U1, Build Battle (tools/e2e/lesson.js)',['tools/e2e/lesson.js','OD1','1','.8','6'],{show:ls}]])];
console.log(`(${LANES} browser step${LANES>1?'s':''} at a time, ${os.cpus().length} CPU cores)`);
await Promise.all(Array.from({length:LANES},async()=>{while(jobs.length)await runA(...jobs.shift());}));
const bad=steps.filter(s=>!s[1]);console.log(bad.length?`\n${bad.length} step(s) failed — do not push`:'\nAll steps passed');process.exit(bad.length?1:0);
})();
