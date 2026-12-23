/* Build Battle + Final checks (three stages, rules approved by the teacher 2026-12-23).
   usage: node tools/e2e/final.js   → prints PASS/FAIL per check, exit code 1 on any failure   (SHOTS=dir saves screenshots) */
const {setup}=require('./join');const {sleep,shot}=require('./lib');
const res=[];const T=(name,ok,info='')=>{res.push([name,ok]);console.log((ok?'PASS ':'FAIL ')+name+(info?'  · '+info:''));};
const SQ={type:'S',text:'What will you do on the Moon?',model:''};
const idle=h=>h.waitForFunction(()=>!H.busy,null,{timeout:30000});
const ask=async h=>{await idle(h);await h.evaluate(q=>{nextRound({...q});},SQ);await idle(h);await sleep(100);};
const resolve=async h=>{await h.evaluate(()=>{resolveRound();});await idle(h);await sleep(120);};
const until=(pg,re)=>pg.waitForFunction(([s,f])=>new RegExp(s,f).test((document.querySelector('#s-root')||{}).textContent||''),[re.source,re.flags],{timeout:9000}).then(()=>true).catch(()=>false);
const ns=h=>h.evaluate(()=>S.battle.base.map(x=>x.n).join());
/* right answers and choices for several players: {p1:'build',p2:['knock',3]} (3 = Amazing) */
const play=async(h,o)=>{await ask(h);const r=await h.evaluate(o=>{const err=[];const keep=sendTo;sendTo=(p,m)=>{if(m.t==='toast')err.push(p+': '+m.msg);};for(const[pid,v]of Object.entries(o)){const[k,t]=[].concat(v);markCorrect(pid,t||1);if(k)onAct(pid,k);}sendTo=keep;return err;},o);await resolve(h);return r;};
const setN=(h,n,lv)=>h.evaluate(([n,lv])=>{S.battle.base.forEach((x,i)=>{x.n=n[i];x.lv=lv[i];x.done=0;});changed();},[n,lv]);
/* n teams: the tablets join teams 0/1, more players without a tablet fill the teams; per = blocks per student */
async function mk(names,teams,extra,per){const g=await setup(names,{});await g.host.evaluate(([teams,extra,per])=>{S.teamCount=Math.max(...teams,...extra)+1;S.scene='space';S.final=true;S.goalPer=per;Object.values(S.players).forEach((p,i)=>{p.team=teams[i];});extra.forEach((t,i)=>newPlayer('Kid'+(i+1),['egg','trex','monkey','dragon','bronto','detective','elephant','lion'][i%8],t,true));changed();startBattle();},[teams,extra,per]);await sleep(300);return g;}

async function four(){/* ---------- 4 teams of 2: caps, matches, knock, locks, results ---------- */
  const {w,host,studs}=await mk([['Amy'],['Ben'],['Cal'],['Dan']],[0,1,2,3],[0,1,2,3],6);/* goal 12, Level 2 = 4, Level 3 = 8; p1 p5 · p2 p6 · p3 p7 · p4 p8 */
  T('three stages: the battle starts in the preliminary',await host.evaluate(()=>S.battle.fin.st==='pre'&&S.battle.base.every(x=>x.goal===12)));
  T('rules card: up to Level 3, no knocking yet',await host.evaluate(()=>/up to Level 3/.test(document.querySelector('#ovl').textContent)&&/No knocking yet/.test(document.querySelector('#ovl').textContent)));
  T('header: 🧱, scene subtitle about building',await host.evaluate(()=>/^🧱/.test(document.querySelector('#phase').textContent)&&document.querySelector('#sc-tag').textContent==='Build your space shuttle together!'));
  let e=await play(host,{p1:'knock',p5:'build'});T('preliminary: knock is refused',e.length===1&&/No knocking before the Final/.test(e[0])&&await ns(host)==='1,0,0,0',e.join()+' '+await ns(host));
  await setN(host,[7,3,2,1],[2,1,1,1]);await play(host,{p1:['build',3],p5:['build',3]});
  T('preliminary: a building stops at Level 3; blocks that do not fit go to another team as a Give',await ns(host)==='8,3,2,4',await ns(host));
  T('Level 3 reached: only Give is open',await host.evaluate(()=>{const o=finOpt(0);return /Level 3/.test(o.b)&&o.k==='give'&&!o.w;}));
  await host.evaluate(()=>{S.players.p1.coins=4;S.players.p1.blk=0;changed();buy('p1','block');});T('the shop sells no block to a team at Level 3',await host.evaluate(()=>S.players.p1.coins===4&&S.battle.base[0].n===8));
  await setN(host,[8,7,2,1],[3,2,1,1]);await host.evaluate(()=>{H.bp={on:true,pid:null};});await play(host,{p2:'',p6:''});await host.evaluate(()=>{H.bp.on=false;});T('Team Bonus also stops at Level 3',await ns(host)==='8,8,2,1',await ns(host));
  T('Give skips teams that are at Level 3',await host.evaluate(()=>{S.battle.base[2].n=8;S.battle.base[3].n=7;const r=giveTarget(0);S.battle.base[2].n=2;S.battle.base[3].n=1;return r;})===3);
  // half time in the middle of a question
  await ask(host);await host.evaluate(()=>{S.battle.fin.half=Date.now()-1000;});await sleep(1300);T('half time in the middle of a question: the question is finished first',await host.evaluate(()=>S.battle.fin.st==='pre'&&S.battle.step==='question'));
  T('Start the Final is grey during a question',await host.evaluate(()=>document.querySelector('[data-act="start-final"]').disabled));
  await setN(host,[8,8,5,6],[3,3,2,2]);await host.evaluate(()=>{S.battle.base[1].help=2;S.battle.base[0].help=0;S.battle.fin.half=Date.now()-1;});await resolve(host);
  T('… then the Final starts by itself',await host.waitForFunction(()=>S.battle.fin.st==='final',null,{timeout:4000}).then(()=>true).catch(()=>false));
  T('4 teams: top two = Champion Match, bottom two = Challenger Match; 🤝 breaks a tie',await host.evaluate(()=>JSON.stringify(S.battle.fin.m)==='[{"k":"champ","t":[1,0]},{"k":"chal","t":[3,2]}]'),await host.evaluate(()=>JSON.stringify(S.battle.fin.m)));
  T('the board announces both matches',await host.evaluate(()=>{const t=document.querySelector('#ovl').textContent;return !document.querySelector('#ovl').hidden&&/Champion Match/.test(t)&&/Challenger Match/.test(t);}));
  T('the tablet says who the opponent is',await until(studs[0],/Champion Match: you play Blue Team/));await shot(host,'final-match');
  await host.click('[data-act="match-close"]');await sleep(200);
  T('header: The Final; opponents stand side by side',await host.evaluate(()=>/^🏆 The Final/.test(document.querySelector('#phase').textContent)&&[...document.querySelectorAll('#terrs .terr')].map(x=>x.id).join()==='terr-1,terr-0,terr-3,terr-2'&&document.querySelectorAll('.mhead').length===2&&document.querySelectorAll('.vs').length===2));
  // locks and limits
  await setN(host,[8,8,5,6],[3,3,2,2]);T('exactly at a level: Knock is grey with the reason',await host.evaluate(()=>finOpt(0).w)==='Level 3 is locked.');
  e=await play(host,{p1:'knock'});T('… and the host refuses it',/Level 3 is locked\. Choose Build!/.test(e[0]||'')&&await ns(host)==='8,8,5,6');
  await setN(host,[9,11,5,6],[3,3,2,2]);await ask(host);await host.evaluate(()=>{['p1','p5','p2','p3'].forEach(p=>markCorrect(p,p==='p1'?3:1));});await sleep(200);
  T('tablet: Build and Knock with numbers',await until(studs[0],/Build\+3 🧱 for Red Team/)&&await until(studs[0],/Knock−1 🧱 from Blue Team · 1 left/));await shot(studs[0],'final-choose');
  T('Give is refused in the Final while the match is open',await host.evaluate(()=>{let r='';const k=sendTo;sendTo=(p,m)=>{if(m.t==='toast')r=m.msg;};onAct('p1','give');sendTo=k;return r;}).then(x=>/It is the Final now/.test(x)));
  await studs[0].click('[data-k="knock"]');await sleep(200);
  T('teams of 5 or fewer lose at most 1 block per question: the next student sees a grey button',await host.evaluate(()=>finOpt(0).w)==='No knocks left.'&&/No knocks left\. Choose Build!/.test(await host.evaluate(()=>{let r='';const k=sendTo;sendTo=(p,m)=>{if(m.t==='toast')r=m.msg;};onAct('p5','knock');sendTo=k;return r;})));
  T('undoing the answer gives the knock back',await host.evaluate(()=>{markCorrect('p1',0);const a=finOpt(0).w;markCorrect('p1',3);onAct('p1','knock');return a;})==='');
  await host.evaluate(()=>{markCorrect('p6',1);});await host.evaluate(()=>onAct('p5','build'));
  await host.evaluate(()=>{H.order=[];const f=log;log=t=>{H.order.push(t);f(t);};resolveRound();});await until(studs[1],/knocked 1 block off your building/);await shot(studs[1],'final-knocked');await shot(host,'final-knock-board');
  await idle(host);T('a knock takes 1 block, also for an Amazing answer; the other team keeps the rest',await ns(host)==='10,10,5,6',await ns(host));
  const od=await host.evaluate(()=>H.order.filter(t=>/^(💥|🧱|🎁)/.test(t)).map(t=>t.slice(0,2)).join(''));T('knocks come before builds',/^💥/.test(od),od);
  T('the knocked team reads who did it and what is safe',await until(studs[1],/Amy knocked 1 block off your building/)||await until(studs[1],/Amy.*knocked 1 block off your building/));
  // finished team, loser, Give order
  await setN(host,[11,10,5,6],[3,3,2,2]);await play(host,{p1:'build'});
  T('the first finished team wins its match',await host.evaluate(()=>S.battle.base[0].done===1&&matchWin(S.battle.fin.m[0],S.battle.base).join()==='0'));
  T('a finished team can only Give, first to the team it played (its match is over)',await host.evaluate(()=>{const o=finOpt(0);return /finished/.test(o.b)&&o.k==='give'&&o.t===1;}));
  T('the other team goes on building; nobody can knock in this match',await host.evaluate(()=>{const o=finOpt(1);return !o.b&&o.k==='knock'&&o.w==='This match is over.';}));
  await host.evaluate(()=>{S.battle.base[2].n=6;changed();});T('the other match goes on',await host.evaluate(()=>finOpt(3).k==='knock'&&!finOpt(3).w));
  // shop block locks a level after the choice
  await setN(host,[8,8,6,7],[3,3,2,2]);await ask(host);await host.evaluate(()=>{markCorrect('p3',1);onAct('p3','knock');S.players.p4.coins=9;S.players.p4.blk=0;buy('p4','block');});await resolve(host);
  T('a level locked by a shop block after the choice: the answer builds instead, it is never lost',await ns(host)==='8,8,7,8',await ns(host));
  // grey button text on the tablet
  await setN(host,[8,8,6,8],[3,3,2,3]);await ask(host);await host.evaluate(()=>markCorrect('p3',1));T('tablet: grey Knock says why',await until(studs[2],/Knock.*Level 3 is locked\./)&&await studs[2].evaluate(()=>document.querySelector('[data-k="knock"]').disabled));await shot(studs[2],'final-grey');
  await host.evaluate(()=>onAct('p3','build'));await resolve(host);
  // reload
  const f0=await host.evaluate(()=>JSON.stringify([S.battle.fin,S.battle.base]));await host.reload();await host.waitForFunction(()=>typeof S!=='undefined'&&S&&S.battle&&H.status==='on');await sleep(300);T('reloading the teacher page keeps the Final',await host.evaluate(()=>JSON.stringify([S.battle.fin,S.battle.base]))===f0);
  T('one state message with 32 students stays under 16 KB',await host.evaluate(()=>{const keep=JSON.stringify(S);for(let i=0;i<24;i++)newPlayer('Student Name'+i,'lion',i%4);const n=new TextEncoder().encode(JSON.stringify({t:'state',s:pub(),me:'p1',my:myView('p1')})).length;S=JSON.parse(keep);return n;}).then(n=>{console.log('     ('+n+' bytes)');return n<16000;}));
  // time up: progress decides, tie
  await setN(host,[10,9,7,7],[3,3,2,2]);await host.evaluate(()=>{H.hideResults=false;endBattle();});await sleep(500);
  const t=await host.evaluate(()=>document.querySelector('#ovl').textContent);T('End Battle: higher % wins its match, equal = a tie; no places 1–4',/Champion MatchRed Team wins!/.test(t)&&/Challenger MatchIt is a tie!/.test(t)&&!/🥇|🥈|🥉|🏅/.test(t)&&/Show the buildings/.test(t),t.slice(0,200));await shot(host,'final-end');
  T('tablet: the winner of the match is told, a tie is a tie',await until(studs[0],/Your team won the Champion Match!/)&&await until(studs[2],/It is a tie!/));await shot(studs[0],'final-end-tab');
  await host.evaluate(()=>backToGather());T('no page errors (4 teams)',w.errors.length===0,w.errors.join(' | ').slice(0,300));await w.close();}

async function small(){/* ---------- 3 teams (ring), 2 teams with 6 students, empty teams, mission ---------- */
  const {w,host,studs}=await mk([['Amy'],['Ben'],['Cal']],[0,1,2],[0,1,2],6);
  await setN(host,[5,8,6],[2,3,2]);await host.click('[data-act="start-final"]');await sleep(300);
  T('3 teams: a ring — 1st knocks 3rd, 2nd knocks 1st, 3rd knocks 2nd',await host.evaluate(()=>JSON.stringify([S.battle.fin.m,S.battle.fin.opp])==='[[{"k":"all","t":[1,2,0]}],{"0":2,"1":0,"2":1}]'),await host.evaluate(()=>JSON.stringify(S.battle.fin)));
  await shot(host,'final3-match');await play(host,{p1:'knock',p2:'knock',p3:'build'});await shot(host,'final3-board');await shot(studs[0],'final3-tab');
  T('3 teams: every team can knock its own target only',await ns(host)==='4,8,6',await ns(host));
  T('tablet: both neighbours are named',await until(studs[0],/You can knock them/)&&await until(studs[0],/They can knock you/));
  await setN(host,[11,9,10],[3,3,3]);await play(host,{p1:'build'});T('3 teams: first finished wins, no knocks between the other two',await host.evaluate(()=>finOpt(1).w==='This match is over.'&&finOpt(2).w==='This match is over.'&&finOpt(0).k==='give'));
  await setN(host,[12,12,11],[3,3,3]);await host.evaluate(()=>{S.battle.base[0].done=1;S.battle.base[1].done=2;changed();H.hideResults=false;});await play(host,{p3:'build'});
  T('all finished: MISSION COMPLETE with the match winner',await host.waitForFunction(()=>S.phase==='end',null,{timeout:6000}).then(()=>host.evaluate(()=>/MISSION COMPLETE/.test(document.querySelector('#ovl').textContent)&&/The FinalRed Team finished first!/.test(document.querySelector('#ovl').textContent))).catch(()=>false));
  // 2 teams, 6 students against 5
  await host.evaluate(()=>{backToGather();S.teamCount=2;Object.values(S.players).forEach((p,i)=>{p.team=i<3?0:1;});for(let i=0;i<3;i++)newPlayer('R'+i,'lion',0,true);for(let i=0;i<2;i++)newPlayer('B'+i,'panda',1,true);S.goalPer=3;changed();startBattle();});await sleep(200);
  await host.evaluate(()=>startFinal());await setN(host,[15,12],[3,3]);await sleep(200);
  T('2 teams: one match',await host.evaluate(()=>JSON.stringify(S.battle.fin.m)==='[{"k":"all","t":[0,1]}]'));
  const ids=await host.evaluate(()=>[0,1].map(t=>Object.values(S.players).filter(p=>p.team===t).map(p=>p.pid)));
  let o={};ids[1].slice(0,3).forEach(p=>o[p]='knock');let e=await play(host,o);T('a team of 6 can lose 2 blocks in one question, not 3',await ns(host)==='13,12'&&e.length===1&&/No knocks left/.test(e[0]),await ns(host)+' '+e.join());
  o={};ids[0].slice(0,2).forEach(p=>o[p]='knock');e=await play(host,o);T('a team of 5 can lose 1',await ns(host)==='13,11'&&e.length===1,await ns(host));await shot(host,'final2-board');
  await host.evaluate(()=>{H.hideResults=false;endBattle();});await sleep(300);await shot(host,'final2-end');T('2 teams: time up → the higher % wins',await host.evaluate(()=>S.results.fin[0].w.join())===await host.evaluate(()=>teamStats(S).sort((a,b)=>b.pct-a.pct)[0].name));
  // everybody at Level 3 → the Final comes early; a removed team; a class without tablets
  await host.evaluate(()=>{backToGather();S.teamCount=3;Object.values(S.players).forEach((p,i)=>{p.team=i%3;});changed();startBattle();S.battle.base.forEach(x=>{x.n=lvLine(x,3);});changed();});await sleep(1300);
  T('all teams at Level 3 before the first question: wait for a question',await host.evaluate(()=>S.battle.fin.st==='pre'));await play(host,{});
  T('all teams at Level 3: the Final starts by itself',await host.waitForFunction(()=>S.battle.fin.st==='final',null,{timeout:4000}).then(()=>true).catch(()=>false));
  await host.evaluate(()=>{S.teamCount=2;rebalanceTeams();changed();});T('a team removed in Setup: the matches are made again',await host.evaluate(()=>S.battle.fin.m.length===1&&S.battle.fin.m[0].t.slice().sort().join()==='0,1'));
  await host.evaluate(()=>{S.battle.base.forEach(x=>{x.n=x.goal-1;x.lv=3;x.done=0;});changed();});await ask(host);await host.evaluate(()=>{const p=Object.values(S.players).find(p=>p.manual);markCorrect(p.pid,1);openManualAct(p.pid);});
  T('student without a tablet: the teacher chooses Build or Knock',/Build for .*Knock 1 block off /.test(await host.evaluate(()=>document.querySelector('#modal-root').textContent)));await host.click('#modal-root [data-k="knock"]');T('… and it counts',await host.evaluate(()=>Object.values(S.battle.acts)[0].kind==='knock'));
  T('no page errors (3 and 2 teams)',w.errors.length===0,w.errors.join(' | ').slice(0,300));await w.close();}

async function choice(){/* ---------- Setup, default, short battles, wording ---------- */
  const {w,host,studs}=await setup([['Amy'],['Ben']],{});
  T('a new game does not use the Final',await host.evaluate(()=>newState().final===false&&modeKey()==='build'));
  await host.evaluate(()=>startBattle());T('co-op game: no Final data in the battle or in the tablet message',await host.evaluate(()=>S.battle.fin===null&&!('fin' in pub().battle)&&!('lv' in pub().battle.base[0])&&!('opt' in myView('p1'))&&!document.querySelector('[data-act="start-final"]')&&!document.querySelector('.lvl3')));
  await host.evaluate(()=>{endBattle();});await sleep(200);T('co-op results keep the medals, button says buildings',await host.evaluate(()=>/🥇/.test(document.querySelector('#ovl').textContent)&&/Show the buildings/.test(document.querySelector('#ovl').textContent)));await host.evaluate(()=>backToGather());
  const tags={jungle:'Build your treehouse together!',space:'Build your space shuttle together!',dino:'Build a home for the dinosaurs!',town:'Heroes, build our town!'};
  T('scene subtitles: building words in Build Battle, the old ones in the Classic Battle',await host.evaluate(t=>Object.entries(t).every(([k,v])=>{S.scene=k;S.mode='build';render();const a=document.querySelector('#sc-tag').textContent===v;S.mode='fight';render();const b=document.querySelector('#sc-tag').textContent===SCENES[k].tag&&SCENES[k].tag!==v;S.mode='build';return a&&b;}),tags));
  await host.evaluate(()=>{S.scene='jungle';changed();});await host.click('[data-act="setup"]');T('Setup: three battle games',await host.evaluate(()=>[...document.querySelectorAll('[data-act="d-mode"]')].map(b=>b.dataset.k).join())==='build,final,fight');
  await host.click('[data-act="d-mode"][data-k="final"]');await host.click('[data-act="d-min"][data-n="10"]');T('Setup explains that the Final needs 15 minutes',await host.evaluate(()=>/needs 15 minutes/.test(document.querySelector('#modal-root').textContent)));await shot(host,'final-setup');
  await host.click('[data-act="d-save"]');await sleep(100);await host.evaluate(()=>startBattle());T('10 minutes: the co-op game is played',await host.evaluate(()=>S.final&&S.battle.fin===null&&S.battle.mode==='build'));
  await host.evaluate(()=>{endBattle();backToGather();S.battleMin=15;S.goalPer=1;changed();startBattle();});T('15 minutes: with the Final, at least 3 blocks per student',await host.evaluate(()=>!!S.battle.fin&&S.battle.per===3&&Math.round((S.battle.endsAt-S.battle.fin.half)/60000*10)===75));
  await host.evaluate(()=>{endBattle();});await sleep(200);T('ended before the Final: buildings are shown, no match winners',await host.evaluate(()=>!S.results.fin&&!/Match/.test(document.querySelector('#ovl').textContent)));
  await host.evaluate(()=>{backToGather();openNewClass();});await host.click('[data-act="nc-go"]');await sleep(300);T('New class keeps the choice',await host.evaluate(()=>S.final===true&&S.mode==='build'));
  await host.evaluate(()=>{S.mode='fight';S.final=false;addPlayer('Tom',0,'lion');addPlayer('Sue',1,'lion');startBattle();endBattle();});await sleep(200);T('Classic Battle keeps its own words',await host.evaluate(()=>/Show the battlefield/.test(document.querySelector('#ovl').textContent)&&S.battle.fin===null));
  T('no page errors (Setup)',w.errors.length===0,w.errors.join(' | ').slice(0,300));await w.close();}
async function uneven(){/* ---------- teams of different sizes: level at Level 3 = level in the ranking, 🤝 and stars count per student ---------- */
  const {w,host}=await setup([['Amy'],['Ben']],{});
  for(const [a,b,per] of [[4,5,8],[4,5,10],[5,4,8],[5,4,10],[4,5,6],[3,7,8],[6,7,10],[2,5,8]]){
    const r=await host.evaluate(([a,b,per])=>{if(S.battle){H.busy=false;S.phase='battle';endBattle();backToGather();}
      S.players={};S.nextId=1;S.teamCount=2;S.final=true;S.mode='build';S.battleMin=20;S.goalPer=per;for(let i=0;i<a;i++)newPlayer('A'+i,'lion',0,true);for(let i=0;i<b;i++)newPlayer('B'+i,'trex',1,true);startBattle();
      const B=S.battle.base,out={goal:B.map(x=>x.goal)};B.forEach(x=>{x.n=capOf(x,S.battle.fin);x.lv=3;});const rank=(h0,h1,s0=0,s1=0)=>{B[0].help=h0;B[1].help=h1;Object.values(S.players).forEach(p=>{p.pts=0;});Object.values(S.players).find(p=>p.team===0).pts=s0;Object.values(S.players).find(p=>p.team===1).pts=s1;return finRank(S.battle).join('');};
      out.pct=teamStats(S).map(t=>t.pct);out.help0=rank(8,0);out.help1=rank(0,10);
      /* the same number of helps or stars: the smaller team did more per student */
      out.same=rank(6,6);out.stars=rank(0,0,9,9);out.crown=leadersOf(teamStats(S),S.battle.fin).length;
      startFinal();out.tie=matchWin(S.battle.fin.m[0],teamStats(S)).length;return out;},[a,b,per]);
    const small=a<b?'01':'10';
    T(`${a} against ${b} students, ${per} blocks each: both at Level 3 = level, helps per student decide, then stars per student`,r.pct[0]===r.pct[1]&&r.help0==='01'&&r.help1==='10'&&r.same===small&&r.stars===small&&r.crown===2&&r.tie===2&&Math.abs(r.goal[0]-a*per)<=1&&Math.abs(r.goal[1]-b*per)<=1,JSON.stringify(r));}
  await host.evaluate(()=>{S.battle&&endBattle();backToGather();S.final=false;S.goalPer=8;startBattle();});T('co-op game: the size stays students × blocks',await host.evaluate(()=>S.battle.base[0].goal===16&&S.battle.base[1].goal===40));
  T('no page errors (different sizes)',w.errors.length===0,w.errors.join(' | ').slice(0,300));await w.close();}
(async()=>{await Promise.all([four(),small(),choice(),uneven()]);
  const bad=res.filter(r=>!r[1]);console.log(`\n${res.length-bad.length}/${res.length} passed`);process.exit(bad.length?1:0);
})().catch(e=>{console.error('SCRIPT FAIL',e);process.exit(1);});
