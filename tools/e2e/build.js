/* Build Battle checks (new game mode, rules approved by the teacher 2026-12-22, docs/Build-Battle-規則確認稿.md).
   usage: node tools/e2e/build.js   → prints PASS/FAIL per check, exit code 1 on any failure */
const {setup}=require('./join');const {sleep}=require('./lib');
const res=[];const T=(name,ok,info='')=>{res.push([name,ok]);console.log((ok?'PASS ':'FAIL ')+name+(info?'  · '+info:''));};
const send=(pg,m)=>pg.evaluate(m=>sSend(m),m);
const MQ={type:'M',text:'Fish have ___ to breathe.',opts:['gills','wings','fur','legs'],ans:0,model:'gills'},SQ={type:'S',text:'Tell us about fish.',model:''};
/* wait (max 5 s) until the tablet shows it: a fixed pause is too short when several suites run at the same time */
const until=(pg,f,a)=>pg.waitForFunction(f,a,{timeout:5000}).then(()=>true).catch(()=>false);
const says=(pg,re)=>until(pg,([s,f])=>new RegExp(s,f).test(document.querySelector('#s-dock').textContent),[re.source,re.flags]);
const dock=pg=>pg.evaluate(()=>document.querySelector('#s-dock').textContent);
const idle=h=>h.waitForFunction(()=>!H.busy,null,{timeout:30000});
const ask=async(h,q=SQ)=>{await idle(h);await h.evaluate(q=>{nextRound({...q});},q);await idle(h);await sleep(120);};
const base=h=>h.evaluate(()=>S.battle.base.map(x=>({...x})));
const resolve=async h=>{await h.evaluate(()=>{resolveRound();});await idle(h);await sleep(120);};
async function rules(){/* ---------- shop, goal, Build / Give, Team Bonus ---------- */
  const {w,host,studs}=await setup([['Amy'],['Ben','Cal'],['Dan'],['Eve']]);/* Red: Amy p1, Dan p3 · Blue: Ben & Cal p2, Eve p4 */
  T('a new game starts in Build Battle with 15 s Team Talk',await host.evaluate(()=>{const n=newState();return n.mode==='build'&&n.talk===15&&n.goalPer===0;}));
  T('info card: buy blocks, no home or shield',await host.evaluate(()=>{const t=document.querySelector('#infocard').textContent;return /Buy blocks for your team's treehouse/.test(t)&&!/shield|bigger home/i.test(t);}));
  await host.evaluate(()=>{Object.values(S.players).forEach(p=>p.coins=9);changed();});await sleep(200);
  await studs[0].click('[data-sact="shop"]');await sleep(200);
  T('shop sells only the Block',await studs[0].evaluate(()=>[...document.querySelectorAll('[data-sact="buy"]')].map(b=>b.dataset.item).join())==='block');
  for(const item of ['block','block','block','upgrade','shield']){await send(studs[0],{t:'buy',item});await sleep(80);}
  T('at most 2 blocks each, 2 🪙 each; homes and shields are not sold',await host.evaluate(()=>{const p=S.players.p1;return p.blk===2&&p.coins===5&&p.lv===1&&p.armor===0;}));
  await studs[0].evaluate(()=>document.querySelector('[data-sact="shop-close"]').click());
  const auto=await host.evaluate(()=>[10,15,20,25,30].map(m=>{S.battleMin=m;return goalPer();}).join());
  T('base size follows the battle length (10 min = 4, 20 min = 8, 30 min = 12 per student)',/^4,6,8,10,12$/.test(auto),auto);
  await host.evaluate(()=>{S.battleMin=20;changed();});await host.click('[data-act="goal"][aria-label="Bigger building"]');
  T('the teacher can change the base size',await host.evaluate(()=>goalPer())===9);await host.evaluate(()=>{S.goalPer=6;changed();});/* 6 keeps the numbers below small */
  await host.click('[data-act="start-battle"]');await sleep(300);
  let b=await base(host);T('goal = 6 per student (a pair tablet = 1); bought blocks are in the base',b[0].goal===12&&b[1].goal===12&&b[0].n===2&&b[1].n===0,JSON.stringify(b));
  T('rules card: Build and Give, no Attack / Shield / ❤️',await host.evaluate(()=>{const t=document.querySelector('#ovl').textContent;return /Build your team's treehouse together/.test(t)&&/🎁 Give/.test(t)&&/TEAM BONUS \+2/.test(t)&&!/Attack|Shield|❤️/.test(t);}));
  await ask(host);
  T('no Boss and no Defense in this game',await host.evaluate(()=>{summonBoss();startDefense();return !document.querySelector('[data-act="boss"]')&&!document.querySelector('[data-act="defense"]')&&!S.battle.boss&&S.battle.step==='question';}));
  await host.evaluate(()=>{markCorrect('p1',3);markCorrect('p2',2);});for(const s of studs.slice(0,2))await s.waitForSelector('[data-k="give"]',{timeout:5000}).catch(()=>{});
  T('tablet: two buttons with the number of blocks',await studs[0].evaluate(()=>{const a=[...document.querySelectorAll('[data-sact="act"]')];return a.length===2&&/🧱 Build\+3 🧱 for Red Team/.test(a[0].textContent)&&/🎁 Give\+3 🧱 for Blue Team/.test(a[1].textContent);}),await dock(studs[0]));
  await send(studs[2],{t:'act',kind:'build'});await send(studs[0],{t:'act',kind:'attack',target:1});await send(studs[0],{t:'act',kind:'shield'});await sleep(150);
  T('no action without a right answer; old actions are refused',await host.evaluate(()=>Object.keys(S.battle.acts).length)===0);
  await studs[0].click('[data-k="build"]');await studs[1].click('[data-k="give"]');await sleep(200);await host.click('[data-act="resolve"]');await idle(host);await sleep(200);
  b=await base(host);T('🌟 Build = 3 blocks, ⭐ Give = 2 blocks for the other team',b[0].n===2+3+2&&b[1].n===0,JSON.stringify(b));
  T('a Give earns one 🤝 helper star for the student and the team',await host.evaluate(()=>S.players.p2.help===1&&S.battle.base[1].help===1&&S.battle.base[0].help===0));
  T('tablets say what happened',await says(studs[0],/You built 3 blocks for Red Team!/)&&await says(studs[1],/You gave 2 blocks to Red Team! 🤝 \+1/));
  T('tablet: the team sees who gave the blocks (name and team), kept after the round',await says(studs[2],/Amy built 3 blocks/)&&await says(studs[2],/Ben & Cal \(Blue Team\) gave your team 2 blocks!/)&&await host.evaluate(()=>S.battle.step)==='done');
  T('tablet: a student who did nothing also sees the round, not only "Watch the big screen"',!/Watch the big screen/.test(await dock(studs[2])));
  T('tablet: every team, the leader, the round and the time are on the screen',await until(studs[2],()=>{const t=document.querySelector('#h-town'),n=t.textContent;return !t.hidden&&t.querySelectorAll('.tw').length===2&&/7\/12/.test(n)&&/0\/12/.test(n)&&/Round 1/.test(n)&&/min left/.test(n)&&/👑/.test(t.querySelector('.tw.mine').textContent)&&/\+5/.test(t.querySelector('.tw.mine em').textContent);}),await studs[2].evaluate(()=>document.querySelector('#h-town').textContent));
  const pic=await studs[2].evaluate(()=>{const c=document.querySelector('.tw.mine canvas');if(!c)return 0;const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>200)n++;return n/(c.width*c.height);});T("tablet: the picture of the team's own building is drawn",pic>.05,pic.toFixed(2));
  T('tablet: my own character works at the building (hammer), the teammates stand on the island',await until(studs[0],()=>{const e=document.querySelector('.tw-me');return !!e&&e.querySelector('b').textContent==='Amy'&&ST.workK&&/\|1$/.test(ST.workK)&&ST.town.ts[0].crew.map(c=>c.name).join()==='Dan'&&ST.town.ts[1].crew.length===2;}));
  T('every character of the picker has its own building-site model',await host.evaluate(()=>CHARS.every(c=>BUILD_MODEL.chars.includes(c.id))&&new Set(CHARS.map(c=>BUILD_MODEL.crew(c.id,'#e03131').body.pos.length+'|'+BUILD_MODEL.crew(c.id,'#e03131').body.col.slice(0,3000).reduce((a,v)=>(a*31+v)%1e9,7))).size===16));
  T('crew on the big screen: the characters the students chose, one per student',await host.evaluate(()=>houseList().every(t=>{const ps=Object.values(S.players).filter(p=>p.team===t.id);return t.crew.length===ps.length&&t.crew.every(c=>S.players[c.id].char===c.char);})));
  await host.evaluate(()=>{S.tabView='row';changed();});T('tablet: the other layout shows a building for every team',await until(studs[2],()=>document.querySelectorAll('#h-town.row canvas').length===2));await host.evaluate(()=>{S.tabView='own';changed();});
  T('no Team Bonus when a teammate was not right',await host.evaluate(()=>S.battle.bonus.length)===0);
  T('big screen: name chips instead of small homes, a progress bar with marks for every team',await host.evaluate(()=>{const c=[...document.querySelectorAll('#terrs .hab')];return c.length===Object.keys(S.players).length&&c.every(e=>e.classList.contains('chip')&&!e.querySelector('.he'))&&[...document.querySelectorAll('#terrs .terr-h .bar.marks')].filter(e=>e.offsetHeight>0).length===S.teamCount;}));
  {const r=await host.evaluate(()=>{const keep=JSON.stringify(S.battle.base),b=S.battle.base,f=()=>document.querySelectorAll('.base .crown').length;b.forEach(x=>{x.goal=12;x.n=5;x.done=0;});changed();const tie=f();window.__keep=keep;return tie;});
    T('same score: both teams have the crown, on the board and on the tablets',r===2&&await until(studs[0],()=>[...document.querySelectorAll('.tw-n i')].filter(e=>/👑/.test(e.textContent)).length===2));
    await host.evaluate(()=>{S.battle.base=JSON.parse(window.__keep);changed();});}
  T('teacher list: no character name next to the student name',await host.evaluate(()=>[...document.querySelectorAll('.prow .nm small')].every(e=>!CHARS.some(c=>e.textContent.includes(c.n)))));
  T('camera: looks down from higher up and hardly swings (teacher, 2026-12-23)',await host.evaluate(()=>BUILD_CAM.up/BUILD_CAM.out>.65&&BUILD_CAM.sway<=.15));
  T('homes grow with the base (7/12 → level 2 for the whole team only)',await host.evaluate(()=>S.players.p1.lv===2&&S.players.p3.lv===2&&S.players.p2.lv===1));
  T("big screen: 🧱 score and crown, no ❤️",await host.evaluate(()=>{const t=document.querySelector("#terrs").textContent;return /🧱 7\/12/.test(t)&&document.querySelectorAll(".base .crown").length===1&&!!document.querySelector("#base-0 .crown")&&!/❤️/.test(t);}));
  await ask(host,MQ);await host.evaluate(()=>['p1','p2','p3','p4'].forEach(p=>markCorrect(p,1)));await sleep(150);
  for(const s of studs)await send(s,{t:'act',kind:'build'});await sleep(150);await resolve(host);
  b=await base(host);T('Team Bonus: everyone right → +2 for each such team',b[0].n===7+2+2&&b[1].n===0+2+2,JSON.stringify(b));
  T('Team Bonus is on the tablet',await says(studs[2],/TEAM BONUS! Everyone was right: \+2/));
  await ask(host,{type:'Z',text:'Name a fish.'});await host.evaluate(()=>['p2','p4'].forEach(p=>markCorrect(p,1)));await resolve(host);
  T('no Team Bonus on a buzzer question',(await base(host))[1].n===4);
  // block bought during the battle
  await send(studs[1],{t:'buy',item:'block'});await sleep(200);T('a block bought in the battle goes to the base at once',(await base(host))[1].n===5);
  // Red finishes: 11/12 → two Builds, the second one is passed on
  await ask(host);await host.evaluate(()=>['p1','p3'].forEach(p=>markCorrect(p,1)));await sleep(100);await send(studs[0],{t:'act',kind:'build'});await send(studs[2],{t:'act',kind:'build'});await sleep(150);await resolve(host);
  b=await base(host);T('base finished: it stops at the goal and the extra block goes to a team that needs it',b[0].n===12&&b[0].done===1&&b[1].n===6,JSON.stringify(b));
  await ask(host);await host.evaluate(()=>markCorrect('p1',1));await sleep(200);
  T('finished base: Build is closed on the tablet, Give is open',await until(studs[0],()=>{const a=document.querySelector('[data-k="build"]'),b=document.querySelector('[data-k="give"]');return !!a&&a.disabled&&!!b&&!b.disabled;}));
  await send(studs[0],{t:'act',kind:'build'});await sleep(120);T('finished base: the host refuses Build',await host.evaluate(()=>!S.battle.acts.p1));
  await send(studs[0],{t:'buy',item:'block'});await sleep(100);
  await send(studs[0],{t:'act',kind:'give'});await sleep(120);await resolve(host);T('finished base: Give works',(await base(host))[1].n===7);
  // everyone finishes in the middle of a question: the battle waits for Resolve
  await ask(host);await host.evaluate(()=>{markCorrect('p2',1);S.battle.base[1].n=12;changed();});await sleep(2000);
  T('all bases finished during a question: the battle does not end yet',await host.evaluate(()=>S.phase==='battle'&&!!S.battle.mission)&&await says(studs[1],/All the treehouses are finished/));
  await host.evaluate(()=>{resolveRound();});const ended=await host.waitForFunction(()=>S.phase==='end',null,{timeout:12000}).then(()=>true).catch(()=>false);await sleep(300);
  T('all bases finished → MISSION COMPLETE! by itself',ended&&await host.evaluate(()=>/MISSION COMPLETE!/.test(document.querySelector('#ovl').textContent)));
  const o=await host.evaluate(()=>document.querySelector('#ovl').textContent);
  T('end screen: first base, best helpers, top answerer',/Red Team finished first!/.test(o)&&/Best helpers: Red Team · 2/.test(o)&&/Top answerer: .*Amy/.test(o)&&!/❤️|wins/.test(o),o.slice(0,220));
  T('end screen on the tablet',await says(studs[1],/MISSION COMPLETE!/)&&await says(studs[1],/12\/12/));
  await host.click('[data-act="back-gather"]');await sleep(200);
  T('back to Learning Time: blocks and helper stars start again, homes are small again',await host.evaluate(()=>Object.values(S.players).every(p=>p.blk===0&&p.help===0&&p.lv===1&&p.lv0===undefined)));
  T('no page errors (rules)',w.errors.length===0,w.errors.join(' | ').slice(0,300));await w.close();}
async function talk(){/* ---------- Team Talk, connections, late joiners ---------- */
  const {w,host,studs}=await setup([['Amy'],['Ben'],['Dan'],['Eve']],{talk:15});await host.evaluate(()=>{S.goalPer=6;changed();});
  await host.click('[data-act="start-battle"]');await sleep(300);await host.evaluate(q=>{nextRound({...q});},MQ);await sleep(700);
  T('Team Talk: countdown on the big screen and the tablet, no answer buttons',await says(studs[0],/Talk with your team/)&&await studs[0].evaluate(()=>!document.querySelector('[data-sact="choose"]')&&/0:1\d/.test(document.querySelector('#s-talk').textContent))&&await host.evaluate(()=>/0:1\d/.test(document.querySelector('#talk-t').textContent)));
  await send(studs[0],{t:'choose',i:0});await sleep(150);T('Team Talk: the host refuses an early answer',await host.evaluate(()=>S.battle.choice.p1===undefined));
  await host.click('[data-act="talk-skip"]');await sleep(250);
  T('Team Talk: the teacher can end it early',await studs[0].evaluate(()=>!!document.querySelector('[data-sact="choose"]'))&&await host.evaluate(()=>!document.querySelector('#talk-t')));
  await studs[0].click('[data-sact="choose"][data-i="0"]');await sleep(150);T('Team Talk: answers count afterwards',await host.evaluate(()=>S.battle.ok.p1===1));
  await idle(host);await host.evaluate(q=>{S.talk=3;nextRound({...q});},SQ);await sleep(1500);const locked=await says(studs[1],/Talk with your team/);await sleep(3000);
  T('Team Talk: the tablet opens by itself when the time is up',locked&&await says(studs[1],/Raise your hand/));
  await idle(host);await host.evaluate(q=>{S.talk=15;nextRound({...q});},SQ);await sleep(600);await host.evaluate(()=>markCorrect('p1',1));
  T('Team Talk: a student the teacher grades early can act at once',await studs[0].waitForFunction(()=>!!document.querySelector('[data-k="build"]'),null,{timeout:4000}).then(()=>host.evaluate(()=>talkLeft(S.battle)>0)).catch(()=>false));
  await host.click('[data-act="talk"][data-n="0"]');await sleep(150);T('Team Talk off opens the running question too',await until(studs[1],([s])=>!new RegExp(s).test(document.querySelector('#s-dock').textContent),[/Talk with your team/.source]));
  // offline teammate does not cost the bonus; Board play counts students without a tablet
  await ask(host);await host.evaluate(()=>{const t=addPlayer('Max',0,'lion');markCorrect('p1',1);markCorrect('p3',1);});await sleep(100);
  T('Team Bonus: a player without a tablet does not count',await host.evaluate(()=>bonusTeams(S.battle).join())==='0');
  T('Team Bonus: with Board play on, players without a tablet count',await host.evaluate(()=>{H.bp={on:true,pid:null};const a=bonusTeams(S.battle).join();markCorrect('p5',1);const c=bonusTeams(S.battle).join();H.bp.on=false;return a+'|'+c;})==='|0');
  await host.evaluate(()=>{for(const[,i]of H.conns)if(i.pid==='p3')i.stale=true;markCorrect('p3',0);});
  T('Team Bonus: an offline teammate does not count, but one right answer is not enough',await host.evaluate(()=>bonusTeams(S.battle).join())==='');
  await host.evaluate(()=>{for(const[,i]of H.conns)i.stale=false;});
  // goals follow the team
  T('a late player makes the base bigger (3 × 6 = 18)',(await base(host))[0].goal===18);
  await host.evaluate(()=>{S.battle.base[0].n=12;delete S.players.p5;changed();});await sleep(100);
  T('removing a player makes the base smaller and can finish it',await host.evaluate(()=>S.battle.base[0].goal===12&&S.battle.base[0].done===1));
  await host.evaluate(()=>{addPlayer('Zoe',0,'lion');});T('a finished base stays finished when someone joins',await host.evaluate(()=>S.battle.base[0].goal===12&&S.battle.base[0].done===1&&S.players.p6.lv===3));
  // names from the class list that never got a tablet do not make the base bigger
  T('names still waiting for a tablet do not count for the base size',await host.evaluate(()=>{const g=S.battle.base[1].goal;const pid=newPlayer('Ghost','lion',1);S.players[pid].pre=true;syncBases();const r=S.battle.base[1].goal===g;delete S.players[pid];return r;}));
  // removing a player while the blocks go up
  await ask(host);await host.evaluate(()=>{['p1','p2','p4'].forEach(p=>markCorrect(p,1));});await sleep(100);for(const s of [studs[0],studs[1],studs[3]])await send(s,{t:'act',kind:'give'});await send(studs[1],{t:'act',kind:'build'});await send(studs[3],{t:'act',kind:'build'});await sleep(150);
  await host.evaluate(()=>{resolveRound();setTimeout(()=>{delete S.players.p4;changed();},1100);});await idle(host);
  T('removing a player during Resolve does not freeze the battle',await host.evaluate(()=>S.battle.step==='done'&&S.phase==='battle'));
  // reload in the battle
  const before=JSON.stringify(await base(host));await host.reload();await host.waitForFunction(()=>typeof S!=='undefined'&&S&&S.battle&&H.status==='on');await sleep(300);
  T('reloading the teacher page keeps the bases',JSON.stringify(await base(host))===before&&await host.evaluate(()=>/🧱 \d+\/\d+/.test(document.querySelector('#terrs').textContent)));
  // end without finishing
  await host.evaluate(()=>{const b=S.battle;b.base[0]={...b.base[0],n:5,goal:12,done:0,help:0};b.base[1]={...b.base[1],n:4,done:0,help:3};S.players.p1.pts=1;changed();});
  const exp=await host.evaluate(()=>{const t=teamStats(S).filter(x=>x.count).sort((a,b)=>b.pct-a.pct)[0];return `${t.name} built the most: ${t.n}/${t.goal}`;});
  await host.click('[data-act="end-battle"]');await sleep(150);await host.click('[data-act="eb-go"]');await sleep(300);
  const o=await host.evaluate(()=>document.querySelector('#ovl').textContent);T('End Battle early: the base with the highest % is first, no MISSION COMPLETE',o.includes(exp)&&/Best helpers: Blue Team · 3/.test(o)&&!/MISSION/.test(o),exp+' / '+o.slice(0,160));
  T('no page errors (talk)',w.errors.length===0,w.errors.join(' | ').slice(0,300));await w.close();}
async function modes(){/* ---------- Setup, old saves, 4 teams, 3D ---------- */
  const {w,host,studs}=await setup([['Amy'],['Ben']],{});
  T('Give goes to the lowest base in %, ties to the next team; finished and empty teams are skipped',await host.evaluate(()=>{const keep=[S.battle,S.teamCount,S.phase];S.teamCount=4;S.phase='battle';const X=(n,goal,done)=>({n,goal,done:done||0,help:0,lv:1});const f=(...a)=>{S.battle={mode:'build',base:a};return [0,1,2,3].map(giveTarget).join();};
    const r=[f(X(0,6),X(0,6),X(0,6),X(0,6)),f(X(5,6),X(2,6),X(3,12),X(4,6)),f(X(6,6,1),X(2,6),X(6,6,2),X(0,0)),f(X(6,6,1),X(6,6,2),X(6,6,3),X(6,6,4))];[S.battle,S.teamCount,S.phase]=keep;return r.join(' ');})==='1,2,3,0 2,2,1,2 1,-1,1,1 -1,-1,-1,-1');
  T('3D: Build Battle uses the 2D stage, Learning Time keeps 3D',await host.evaluate(()=>{const k=[S.ui3d,S.phase,S.battle];S.ui3d=true;const a=want3d();S.phase='battle';S.battle={mode:'build'};const b=want3d();S.battle={mode:'fight'};const c=want3d();[S.ui3d,S.phase,S.battle]=k;return a&&!b&&c;}));
  T('one state message with 32 students stays under 16 KB',await host.evaluate(()=>{const s=JSON.parse(JSON.stringify(S));for(let i=0;i<30;i++)newPlayer('Student Name'+i,'lion',i%2);startBattle();nextRound({type:'M',text:'x'.repeat(120),opts:['aaaaaaaaaaaa','bbbbbbbbbbbb','cccccccccccc','dddddddddddd'],ans:0,model:'a'});const n=new TextEncoder().encode(JSON.stringify({t:'state',s:pub(),me:'p1',my:myView('p1')})).length;window.__n=n;S=s;return n<16000;}),String(await host.evaluate(()=>window.__n))+' bytes');
  await idle(host);await host.evaluate(()=>changed());
  await host.click('[data-act="setup"]');await host.click('[data-act="d-mode"][data-k="fight"]');await host.click('[data-act="d-save"]');await sleep(250);
  T('Setup → Classic Battle: the shop sells a bigger home and a shield again',await studs[0].evaluate(()=>{document.querySelector('[data-sact="shop"]').click();const r=[...document.querySelectorAll('[data-sact="buy"]')].map(b=>b.dataset.item).join();document.querySelector('[data-sact="shop-close"]').click();return r;})==='upgrade,shield');
  await host.click('[data-act="start-battle"]');await sleep(300);
  T('Classic Battle keeps its rules, Boss and Defense',await host.evaluate(()=>S.battle.mode==='fight'&&/most ❤️ at the end wins/.test(document.querySelector('#ovl').textContent)&&!!document.querySelector('[data-act="boss"]')&&!!document.querySelector('[data-act="defense"]')));
  await host.evaluate(()=>{S.mode='build';S.talk=15;nextRound({type:'S',text:'Hi?',model:''});});await idle(host);await sleep(200);
  T('a running Classic Battle is not changed by Setup, and has no Team Talk',await host.evaluate(()=>!buildOn()&&!talkLeft(S.battle))&&await until(studs[0],([s])=>!new RegExp(s).test(document.querySelector('#s-dock').textContent),[/Talk with/.source]));
  // a battle saved by the version before Build Battle
  await host.evaluate(()=>{delete S.mode;delete S.talk;delete S.battle.mode;delete S.battle.base;save();});await host.reload();await host.waitForFunction(()=>typeof S!=='undefined'&&S&&S.battle&&H.status==='on');await sleep(300);
  T('a battle saved before the update goes on with the old rules',await host.evaluate(()=>S.battle.mode==='fight'&&/❤️ \d+%/.test(document.querySelector('#terrs').textContent)));
  await host.evaluate(()=>{endBattle();backToGather();});await sleep(100);T('… and the next battle is a Build Battle',await host.evaluate(()=>buildOn()));
  await host.evaluate(()=>{S.mode='fight';S.goalPer=4;S.talk=30;changed();openNewClass();});await host.click('[data-act="nc-go"]');await sleep(300);
  T('New class keeps the battle game, base size and Team Talk',await host.evaluate(()=>S.mode==='fight'&&S.goalPer===4&&S.talk===30&&!Object.keys(S.players).length));
  // a class without tablets: the teacher chooses the action
  await host.evaluate(()=>{S.mode='build';S.talk=0;addPlayer('Tom',0,'lion');addPlayer('Sue',1,'lion');startBattle();nextRound({type:'S',text:'Hi?',model:''});});await idle(host);
  await host.evaluate(()=>document.querySelector('.prow [data-act="tier"][data-t="2"]').click());await sleep(150);
  T('player without a tablet: the teacher chooses Build or Give',await host.evaluate(()=>[...document.querySelectorAll('#modal-root [data-act="m-act"]')].map(b=>b.textContent).join('|'))==='🧱 Build for Red Team|🎁 Give to Blue Team');
  await host.click('#modal-root [data-k="give"]');await resolve(host);T('… and it counts',await host.evaluate(()=>S.battle.base[1].n===2&&S.battle.base[0].help===1));
  await host.evaluate(()=>openEndGame());await host.click('[data-act="eg-go"]');await sleep(200);
  T('End game: everything back to zero',await host.evaluate(()=>S.phase==='gather'&&!S.battle&&Object.values(S.players).every(p=>!p.blk&&!p.help&&p.lv===1&&!p.pts)));
  T('no page errors (modes)',w.errors.length===0,w.errors.join(' | ').slice(0,300));await w.close();}
async function buildings(){/* ---------- what the teams build: every scene has its own building (THREE_JS=/path/three.min.js runs the WebGL painter too) ---------- */
  const {w,host,studs}=await setup([['Amy'],['Ben']],{});const D3=!!process.env.THREE_JS;
  T('buildings: more blocks = more pieces, the last block finishes every part',await host.evaluate(()=>Object.keys(BUILDS).every(sc=>{const m=BUILD_MODEL(sc,'#e03131');let last=-1;for(let i=0;i<=32;i++){const n=buildCounts(m,i/32).reduce((a,b)=>a+b,0);if(n<=last)return false;last=n;}return buildCounts(m,0).every(n=>n===0)&&last===m.pieces;})),await host.evaluate(()=>Object.keys(BUILDS).map(k=>k+' '+BUILD_MODEL(k,'#e03131').pieces).join(', ')));
  T('buildings: hidden during Learning Time',await host.evaluate(()=>document.querySelector('#houses').hidden&&!document.querySelector('.plot')));
  const names={jungle:'treehouse',space:'space shuttle',dino:'dino habitat',town:'skyscraper'};const bad=[];
  /* share of painted dots in the first team's box */
  const ink=()=>host.evaluate(()=>{const c=document.querySelector('#plot-0 canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0,sum=0;for(let i=3;i<d.length;i+=4)if(d[i]>250){n++;sum+=d[i-1]*3+d[i-2]*5+d[i-3]*7;}return [n,sum];});
  for(const [sc,name] of Object.entries(names)){await host.evaluate(sc=>{if(S.phase!=='gather'){endBattle();backToGather();}S.scene=sc;changed();startBattle();},sc);await sleep(250);
    const txt=await host.evaluate(()=>document.querySelector('#ovl').textContent);if(!txt.includes(`Build your team's ${name} together`))bad.push(sc+' rules');
    await studs[0].evaluate(()=>document.querySelector('[data-sact="shop"]').click());if(!await studs[0].waitForFunction(n=>document.body.textContent.includes(`your team's ${n}`),name,{timeout:5000}).then(()=>true).catch(()=>false))bad.push(sc+' tablet');await studs[0].evaluate(()=>document.querySelector('[data-sact="shop-close"]').click());
    if(D3)continue;
    const pics=[];for(const f of [0,.5,1]){await host.evaluate(f=>{const x=S.battle.base[0];x.done=0;x.n=Math.round(x.goal*f);renderStage();drawHouses2D();},f);pics.push(await ink());}
    if(!(pics[0][0]>500&&pics[1][0]>pics[0][0]*1.03&&pics[2][1]!==pics[1][1]))bad.push(sc+' picture '+JSON.stringify(pics));}
  T('buildings: each scene builds its own thing (names on both screens, picture grows)',!bad.length,bad.join('; '));
  if(!D3){const n=await host.evaluate(()=>{syncHouses();const a=HS.painted;changed();changed();changed();return HS.painted-a;});T('buildings: a new drawing of the stage does not paint the same building again',n===0,String(n));
    const ms=await host.evaluate(()=>{const c=document.createElement('canvas');c.width=600;c.height=500;const t=performance.now();for(let i=0;i<4;i++)BUILD2D(c.getContext('2d'),600,500,{p:.5,color:'#e03131',scene:Object.keys(BUILDS)[i]});return Math.round((performance.now()-t)/4);});console.log('     (one 2D picture: '+ms+' ms)');}
  if(D3){await host.waitForFunction(()=>HS.api,null,{timeout:8000}).catch(()=>{});T('buildings 3D: WebGL layer runs',await host.evaluate(()=>!!HS.api&&document.querySelector('#stage').classList.contains('h3d')));
    T('crew 3D: one character per student',await host.evaluate(()=>{const ps=Object.values(S.players).filter(p=>p.team===0);return HS.api.crew(0).length===ps.length;}));
    T('crew 3D: Build makes the character work',await host.evaluate(async()=>{HS.still=false;HS.api.setStill(false);const m=HS.api.crew(0)[0];crewAct(0,m.id,'work');const a=HS.api.crew(0)[0].act;for(let i=0;i<200&&HS.api.crew(0)[0].act;i++)await new Promise(r=>setTimeout(r,50));return a==='work'&&HS.api.crew(0)[0].act==='';}));
    const c0=await host.evaluate(()=>{HS.api.setStill(true);const b=S.battle.base[0];b.done=0;b.n=2;changed();return HS.api.count(0);});const c1=await host.evaluate(()=>{S.battle.base[0].n=5;changed();return HS.api.count(0);});T('buildings 3D: a block adds pieces',c1>c0&&c0>0,c0+' → '+c1);
    await host.evaluate(()=>{const g=document.querySelector('#houses').getContext('webgl2')||document.querySelector('#houses').getContext('webgl');g.getExtension('WEBGL_lose_context').loseContext();});await sleep(700);
    T('buildings 3D: the graphics card gives up → the 2D picture takes over',await host.evaluate(()=>!HS.api&&!document.querySelector('#stage').classList.contains('h3d'))&&(await ink())[0]>500);
    await sleep(4800);T('buildings 3D: … and 3D comes back',await host.evaluate(()=>!!HS.api));}
  await host.evaluate(()=>{endBattle();backToGather();});await sleep(200);T('buildings: gone after the battle',await host.evaluate(()=>document.querySelector('#houses').hidden));
  T('no page errors (buildings)',w.errors.length===0,w.errors.join(' | ').slice(0,300));await w.close();}
(async()=>{await Promise.all([rules(),talk(),modes(),buildings()]);
  const bad=res.filter(r=>!r[1]);console.log(`\n${res.length-bad.length}/${res.length} passed`);process.exit(bad.length?1:0);
})().catch(e=>{console.error('SCRIPT FAIL',e);process.exit(1);});
