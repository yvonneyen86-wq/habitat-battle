/* Regression tests for bugs fixed in the 2026-11 audit (battle, Learning Time, joining/connection, bank parser).
   usage: node tools/e2e/tests.js   → prints PASS/FAIL per check, exit code 1 on any failure */
const {setup}=require('./join');const {sleep,world}=require('./lib');
const res=[];const T=(name,ok,info='')=>{res.push([name,ok]);console.log((ok?'PASS ':'FAIL ')+name+(info?'  · '+info:''));};
const send=(pg,m)=>pg.evaluate(m=>sSend(m),m);
const useUnit=async(host,lv,n)=>{await host.click('[data-act="bank"]');await host.click(`[data-act="bk-level"][data-k="${lv}"]`);await host.evaluate(()=>document.querySelector('[data-act="bk-none"]').click());await host.click(`[data-act="bk-unit"][data-n="${n}"]`);await host.click('[data-act="bk-use"]');await sleep(250);};
/* wait (max 5 s) until the tablet shows it: a fixed pause is too short when several suites run at the same time */
const sees=(pg,f)=>pg.waitForFunction(f,null,{timeout:5000}).then(()=>true).catch(()=>false);
/* battle animations have no fixed length on a busy machine: wait for the game itself (H.busy, the step, the actions that arrived), never for a number of ms */
const until=(pg,f,a=null,ms=30000)=>pg.waitForFunction(f,a,{timeout:ms}).then(()=>true).catch(()=>false);
const asked=h=>h.waitForFunction(()=>!H.busy&&S.battle&&S.battle.step==='question',null,{timeout:30000});
const resolved=h=>h.waitForFunction(()=>!H.busy&&S.battle&&S.battle.step==='done',null,{timeout:60000});
const acted=(h,n)=>h.waitForFunction(n=>Object.keys(S.battle.acts).length>=n,n,{timeout:15000});
(async()=>{
  // ---------- battle ----------
  {const {w,host,studs}=await setup([['Amy'],['Ben'],['Dan'],['Eve']],{fight:true});/* Classic Battle */
    await host.click('[data-act="start-battle"]');await sleep(300);
    await host.click('[data-act="next-round"]');
    T('next question: buttons come back without a student message',await until(host,()=>!H.busy&&!document.querySelector('[data-act="resolve"]').disabled&&!document.querySelector('[data-act="next-round"]').disabled));
    // own question survives a re-render
    await host.fill('#cq','What do birds have');await send(studs[0],{t:'buy',item:'shield'});await sleep(200);
    T('own question text survives a tablet message',await host.evaluate(()=>document.querySelector('#cq').value)==='What do birds have');
    // everyone correct → all attack; end battle while resolving
    await host.evaluate(()=>{Object.keys(S.players).forEach(pid=>markCorrect(pid,1));});
    for(const [i,s] of studs.entries())await send(s,{t:'act',kind:'attack',target:(i+1)%2});
    await acted(host,4);await host.click('[data-act="resolve"]');
    /* the click runs in the same page call that sees H.busy, so the round cannot end in between */
    const eb=await host.waitForFunction(()=>{if(!H.busy)return S.battle.step==='done'?{late:true}:null;document.querySelector('[data-act="end-battle"]').click();return {busy:H.busy,phase:S.phase,modal:!!document.querySelector('.modal [data-act="eb-go"]'),toast:document.querySelector('#toast').textContent};},null,{timeout:30000}).then(h=>h.jsonValue());
    T('End Battle waits for the running round',eb.busy===true&&eb.phase==='battle'&&!eb.modal&&/Wait for this round/.test(eb.toast),JSON.stringify(eb));
    // remove a player mid-resolve (support action queued)
    await resolved(host);
    T('round resolved, damage applied in battle',await host.evaluate(()=>S.phase==='battle'&&S.battle.step==='done'&&Object.values(S.players).some(p=>p.hp<10)));
    await host.click('[data-act="next-round"]');await asked(host);
    await host.evaluate(()=>{Object.keys(S.players).forEach(pid=>markCorrect(pid,1));});
    for(const s of studs)await send(s,{t:'act',kind:'shield'});await acted(host,4);
    await host.click('[data-act="resolve"]');
    /* while the round runs and before this player's own shield is played */
    const mid=await until(host,()=>{const pid=Object.keys(S.players)[3];if(!H.busy||S.battle.res[pid]||S.battle.step!=='resolving')return false;delete S.players[pid];changed();return true;},null,10000);
    const freed=await until(host,()=>!H.busy&&S.battle.step==='done');
    T('removing a player during a round does not freeze the battle',mid&&freed,'removed mid-round '+mid);
    // empty team cannot be attacked
    await host.evaluate(()=>{S.teamCount=3;changed();});await host.click('[data-act="next-round"]');await asked(host);
    await host.evaluate(()=>{Object.keys(S.players).forEach(pid=>markCorrect(pid,1));});
    T('tablet does not offer an empty team as a target',await sees(studs[0],()=>![...document.querySelectorAll('[data-sact="act"][data-k="attack"]')].some(b=>b.dataset.t==='2')&&document.querySelectorAll('[data-sact="act"][data-k="attack"]').length===1));
    await send(studs[0],{t:'act',kind:'attack',target:2});await sleep(150);
    T('host refuses an attack on an empty team',await host.evaluate(()=>!S.battle.acts[Object.keys(S.players)[0]]));
    // attacks after the boss falls do nothing
    await host.evaluate(()=>{S.teamCount=2;summonBoss();S.battle.boss.hp=1;changed();});
    for(const s of studs.slice(0,3))await send(s,{t:'act',kind:'attack',target:'boss'});await acted(host,3);
    await host.click('[data-act="resolve"]');await resolved(host);
    T('only one attack lands on a boss with 1 ❤️',await host.evaluate(()=>S.battle.boss.defeated&&Object.values(S.battle.res).filter(r=>r.k==='boss').length===1),JSON.stringify(await host.evaluate(()=>S.battle.res)));
    // approved pool + vote
    await host.evaluate(()=>{nextRound({type:'T',text:'Write a sentence.',model:''});});await asked(host);
    await send(studs[0],{t:'answer',text:'I like cats because they are soft.'});await send(studs[1],{t:'answer',text:'Dogs can run fast and they are fun.'});await until(host,()=>Object.keys(S.battle.subs).length>=2,null,15000);
    await host.evaluate(()=>{const ids=Object.keys(S.players);markCorrect(ids[0],1);markCorrect(ids[1],1);markCorrect(ids[0],0);markCorrect(ids[0],2);markCorrect(ids[1],0);});
    T('rejected sentence leaves the vote pool, re-approval adds one copy',await host.evaluate(()=>S.battle.approved.length)===1);
    await host.evaluate(()=>{markCorrect(Object.keys(S.players)[1],1);openVote();});await sleep(200);
    await host.evaluate(()=>revealVote());await sleep(150);
    T('no votes → nobody wins yet',await host.evaluate(()=>S.battle.vote&&!S.battle.vote.revealed));
    // upgrade in battle
    await host.evaluate(()=>{const p=Object.values(S.players)[0];p.coins=10;p.hp=2;p.lv=1;changed();});await send(studs[0],{t:'buy',item:'upgrade'});await sleep(200);
    T('upgrade in battle adds 5 hearts, not a full heal',await host.evaluate(()=>Object.values(S.players)[0].hp)===7);
    T('no page errors (battle)',w.errors.length===0,w.errors.join(' | ').slice(0,300));await w.close();}
  // ---------- battle rules (2026-12-21): one score = team ❤️ %, Attack / Shield / Repair ----------
  {const {w,host,studs}=await setup([['Amy'],['Ben'],['Dan'],['Eve']],{fight:true});/* Classic Battle */
    const ids=await host.evaluate(()=>Object.fromEntries(Object.values(S.players).map(p=>[p.name,p.pid])));const {Amy:amy,Ben:ben,Dan:dan}=ids;
    const done=()=>resolved(host);
    const c0=await host.evaluate(a=>S.players[a].coins,amy);await host.click(`[data-act="great"][data-pid="${amy}"]`);await sleep(150);
    T('⭐ Great job gives +3 coins',await host.evaluate(a=>S.players[a].coins,amy)===c0+3);
    await host.evaluate(()=>{Object.values(S.players).forEach(p=>p.coins=20);changed();});await sleep(250);
    await studs[0].click('[data-sact="shop"]');await sleep(250);
    T('shop sells only a bigger home and a shield',await studs[0].evaluate(()=>[...document.querySelectorAll('[data-sact="buy"]')].map(b=>b.dataset.item).join(','))==='upgrade,shield');
    for(let i=0;i<4;i++){await send(studs[0],{t:'buy',item:'shield'});await sleep(120);}
    await send(studs[0],{t:'buy',item:'atk'});await sleep(150);
    T('shields stop at 2 and old gear is not sold',await host.evaluate(a=>S.players[a].armor===2&&S.players[a].coins===16&&S.players[a].inv.atk===0,amy),JSON.stringify(await host.evaluate(a=>S.players[a],amy)).slice(0,200));
    await studs[0].evaluate(()=>{const b=document.querySelector('[data-sact="shop-close"]');if(b)b.click();});
    await host.click('[data-act="start-battle"]');await sleep(400);
    T('the rules card shows when the battle starts',await host.evaluate(()=>!document.querySelector('#ovl').hidden&&/most ❤️ at the end wins/.test(document.querySelector('#ovl').textContent)));
    await host.click('[data-act="next-round"]');await asked(host);
    T('First Question closes the rules card',await host.evaluate(()=>!H.rules&&(document.querySelector('#ovl').hidden||!/How to win/i.test(document.querySelector('#ovl').textContent))));
    await host.click('[data-act="rules"]');await sleep(150);
    const reopened=await host.evaluate(()=>!document.querySelector('#ovl').hidden&&/How to win/i.test(document.querySelector('#ovl').textContent));
    await host.click('[data-act="rules-close"]');await sleep(150);
    T('📜 Rules shows the card again and it closes',reopened&&await host.evaluate(()=>!H.rules&&document.querySelector('#ovl').hidden));
    await host.evaluate(a=>{markCorrect(a,2);markCorrect(a,3);},dan);const st1=await host.evaluate(a=>S.players[a].pts,dan);await host.evaluate(a=>markCorrect(a,0),dan);
    T('answer stars follow the grade (⭐ 2 → 🌟 3 → undo 0)',st1===3&&await host.evaluate(a=>S.players[a].pts,dan)===0);
    // one shield blocks one whole attack; damage = attack level × grade
    await host.evaluate(({Amy,Ben,Dan,Eve})=>{const Q=S.players;Q[Amy].armor=1;Q[Dan].armor=0;Q[Ben].lv=2;Q[Ben].hp=15;markCorrect(Ben,2);markCorrect(Eve,1);changed();},ids);await sleep(250);
    T('the tablet shows the damage on the Attack button',await studs[1].waitForFunction(()=>/−6 ❤️/.test((document.querySelector('[data-sact="act"][data-k="attack"]')||{}).textContent||''),null,{timeout:5000}).then(()=>true).catch(()=>false));
    await send(studs[1],{t:'act',kind:'attack',target:0});await send(studs[3],{t:'act',kind:'attack',target:0});await acted(host,2);
    await host.click('[data-act="resolve"]');await done();
    const r1=await host.evaluate(({Ben,Eve})=>({b:S.battle.res[Ben],e:S.battle.res[Eve]}),ids);
    const hit=[r1.b,r1.e].find(x=>x&&x.k==='hit'),blk=[r1.b,r1.e].filter(x=>x&&x.k==='blocked');
    const lost=await host.evaluate(({Amy,Dan})=>20-S.players[Amy].hp-S.players[Dan].hp,ids);
    T('one shield blocks one whole attack, the other attack hits',blk.length===1&&!!hit&&await host.evaluate(a=>S.players[a].armor,amy)===0,JSON.stringify(r1));
    T('damage = attack level × grade (Ben lv2 ⭐ = 6, Eve lv1 ✓ = 2)',!!hit&&(hit===r1.b?hit.n===6:hit.n===2)&&lost===hit.n,`hit ${JSON.stringify(hit)} lost ${lost}`);
    T("the attacker's tablet says what happened",await sees(studs[r1.b&&r1.b.k==='hit'?1:3],()=>/You hit/.test(document.querySelector('#s-dock').textContent))&&await sees(studs[r1.b&&r1.b.k==='hit'?3:1],()=>/blocked your attack/.test(document.querySelector('#s-dock').textContent)));
    T('the big screen shows the team ❤️ % and no 🏆',await host.evaluate(()=>/❤️ \d+%/.test(document.querySelector('#terr-0 .terr-h').textContent)&&!/🏆/.test(document.querySelector('#terrs').textContent)));
    // a home at 0 ❤️ sleeps until its owner repairs it
    await host.click('[data-act="next-round"]');await asked(host);
    await host.evaluate(({Amy,Dan,Ben})=>{const Q=S.players;Q[Amy].hp=1;Q[Dan].hp=1;Q[Amy].armor=0;Q[Dan].armor=0;markCorrect(Ben,1);changed();},ids);
    await send(studs[1],{t:'act',kind:'attack',target:0});await acted(host,1);
    await host.click('[data-act="resolve"]');await done();
    const sleeper=await host.evaluate(({Amy,Dan})=>[Amy,Dan].find(x=>S.players[x].down)||null,ids);
    await host.click('[data-act="next-round"]');await asked(host);
    T('a KO home stays asleep at the next question',!!sleeper&&await host.evaluate(x=>S.players[x].down&&S.players[x].hp===0,sleeper));
    const si=sleeper===amy?0:2;await host.evaluate(x=>markCorrect(x,1),sleeper);await sleep(250);
    T('a sleeping home can only Wake up (no Shield)',await sees(studs[si],()=>{const a=document.querySelector('[data-sact="act"][data-k="shield"]'),b=document.querySelector('[data-sact="act"][data-k="repair"]');return !!a&&!!b&&a.disabled&&/Wake up/.test(b.textContent);}));
    await send(studs[si],{t:'act',kind:'repair'});await acted(host,1);
    await host.click('[data-act="resolve"]');await done();
    T('Repair wakes the home up with +3 ❤️',await host.evaluate(x=>!S.players[x].down&&S.players[x].hp===3,sleeper));
    // the team with the most ❤️ wins, not the most answer stars
    await host.evaluate(({Amy,Ben,Dan,Eve})=>{const Q=S.players;Q[Amy].hp=10;Q[Dan].hp=10;Q[Ben].hp=1;Q[Eve].hp=1;Q[Ben].pts=30;Q[Eve].pts=30;changed();},ids);
    await host.evaluate(()=>endBattle());await sleep(300);
    T('the team with the most ❤️ wins; the top answerer is the MVP',await host.evaluate(()=>S.results.teams[0].name===S.teams[0].name&&S.results.mvp.pts===30&&/wins with ❤️ 100% left/.test(document.querySelector('#ovl').textContent)),await host.evaluate(()=>JSON.stringify(S.results.teams)));
    T('no page errors (battle rules)',w.errors.length===0,w.errors.join(' | ').slice(0,300));await w.close();}
  // ---------- learning time ----------
  {const {w,host,studs}=await setup([['Amy'],['Ben','Cal'],['Dan']]);
    await useUnit(host,'OPW1',8);await host.click('[data-act="lt-cat"][data-k="words"]');await sleep(300);
    // alphabet level: finish all pictures by always tapping the right letter
    const done=await studs[0].evaluate(async()=>{const sl=ms=>new Promise(r=>setTimeout(r,ms));for(let n=0;n<80;n++){const lt=ST.s.lt,L=ST.lt;const w=lt.words[L.i];if(!w||(ST.my.lt.ok>=lt.words.length))break;const want=alphaL(w,lt.letters);const b=[...document.querySelectorAll('[data-sact="lt-letter"]')].find(x=>String(x.dataset.b).toLowerCase()===want);if(b)b.click();await sl(60);}return ST.my.lt.ok+'/'+ST.s.lt.words.length;});
    T('Phonics 1 U8 letters: every picture can be answered',done==='15/15',done);
    T('board letter cards: Xx shows its pictures',await host.evaluate(()=>{H.ltHideText=false;render();const c=[...document.querySelectorAll('#ovl .ltwords.alpha .wc')].find(x=>/Xx/.test(x.textContent));return c?c.querySelectorAll('.pics > *').length:0;})>=3);
    await host.click('[data-act="lt-stop"]');
    await host.click('[data-act="lt-cat"][data-k="sw"]');await sleep(200);await host.evaluate(()=>{H.ltHideText=false;render();});
    T('phonics Say & Build can be shown on the board',await host.evaluate(()=>!document.querySelector('#ovl').hidden&&/Say/.test(document.querySelector('#ovl').textContent)));
    await host.click('[data-act="lt-stop"]');
    // reading: board options shuffled, late answers ignored, speak marks done
    await useUnit(host,'OD1',1);await host.click('[data-act="lt-cat"][data-k="reading"]');await sleep(200);await host.click('[data-act="lt-next"]');await sleep(200);
    const firsts=await host.evaluate(()=>{const u=ltUnit();return u.reading.qs.filter(q=>q.type==='C').map((q,i)=>seedShuffle(q.opts,'board|'+u.n+'|'+i).indexOf(q.opts[0]));});
    T('board options are shuffled (answer not always first)',firsts.some(x=>x!==0),firsts.join(','));
    T('board options carry no letters',await host.evaluate(()=>!/A\.\s/.test(document.querySelector('#ovl .opts')?.textContent||'A. ')));
    await host.click('[data-act="lt-next"]');await sleep(150);
    await send(studs[0],{t:'lt',k:'choice',i:0,c:0});await sleep(150);
    T('late answer for the previous question is ignored',await host.evaluate(()=>!S.lt.prog.p1||S.lt.prog.p1.done[1]==null));
    await host.evaluate(()=>{S.lt.i=6;changed();});await send(studs[0],{t:'lt',k:'hand',i:6});await sleep(150);
    await host.evaluate(()=>document.querySelector('[data-act="coin"][data-pid="p1"]').click());await sleep(150);
    T('speak question: teacher ✓ marks it done and lowers the hand',await host.evaluate(()=>S.lt.prog.p1.done[6]===1&&S.lt.prog.p1.hand===undefined));
    T('speak question: tablet shows it is done',await sees(studs[0],()=>/Well said/.test(document.querySelector('#s-dock').textContent)));
    // stop, then a late message
    await host.click('[data-act="lt-stop"]');await send(studs[0],{t:'lt',k:'word',i:0,ok:true});await sleep(200);
    T('late Learning Time message after Stop is harmless',w.errors.length===0,w.errors.join(' | ').slice(0,200));
    // Speak & Write: late joiner gets a partner
    await host.click('[data-act="lt-cat"][data-k="sw"]');await sleep(200);
    const code=await host.evaluate(()=>S.code);const late=await w.mk('stu-Zed',w.BASE+'?join='+code,{width:1024,height:768});
    await late.waitForSelector('#j-name');await late.fill('#j-name','Zed');await late.click('[data-jnav="1"]');await late.click('[data-team="0"]');await late.waitForSelector('[data-char]');
    const jh=await late.evaluate(()=>document.querySelector('.hint').textContent+' || '+[...document.querySelectorAll('.class-block .cl span')].map(x=>x.textContent.trim()+(x.querySelector('img')?' img':'')).join(' | '));
    T('join screen: the character step shows each group\'s three homes and no old gear',/^Tap one\. Each group has its own home\. \|\| /.test(jh)&&!/gear|img/.test(jh)&&jh.split(' || ')[1].split(' | ').every(x=>x.split(' → ').length===3&&!/·/.test(x)),jh);
    await late.click('[data-char="robot"]');await late.waitForSelector('#j-go');await late.click('#j-go');await late.waitForFunction(()=>ST.me&&ST.view!=='join');await sleep(200);
    T('late joiner gets a Speak & Write partner',await late.evaluate(()=>!!(ST.my&&ST.my.lt&&ST.my.lt.partner)),await late.evaluate(()=>JSON.stringify(ST.my.lt)));
    T('no page errors (learning time)',w.errors.length===0,w.errors.join(' | ').slice(0,300));await w.close();}
  // ---------- joining / connection ----------
  {const {w,host,studs}=await setup([['Amy']]);const code=await host.evaluate(()=>S.code);
    const p=await w.mk('stu-typing',w.BASE+'?join='+code,{width:1024,height:768});await p.waitForSelector('#j-name');
    await p.type('#j-name','Am');await host.evaluate(()=>{giveCoins('p1',1);});await sleep(200);await p.keyboard.type('y');
    await p.fill('#j-pair','Be');await p.focus('#j-pair');await p.keyboard.press('End');await host.evaluate(()=>{giveCoins('p1',1);});await sleep(200);await p.keyboard.type('n');
    T('typing a name is not disturbed by other tablets',await p.evaluate(()=>document.querySelector('#j-name').value+'|'+document.querySelector('#j-pair').value)==='Amy|Ben',await p.evaluate(()=>document.querySelector('#j-name').value+'|'+document.querySelector('#j-pair').value));
    // student reload keeps identity and coins
    await host.evaluate(()=>{giveCoins('p1',3);});await sleep(100);await studs[0].reload();await studs[0].waitForFunction(()=>typeof ST!=='undefined'&&ST.me&&ST.view!=='join',null,{timeout:15000});
    T('tablet reload keeps the same player and coins',await studs[0].evaluate(()=>ST.me+':'+ST.s.players[ST.me].coins)==='p1:5');
    // same child on another tablet takes the old player back
    await studs[0].close();await sleep(300);await host.evaluate(()=>{[...H.conns.keys()].forEach(c=>{if(H.conns.get(c).pid==='p1')dropConn(c);});});
    const again=await w.mk('stu-Amy2',w.BASE+'?join='+code,{width:1024,height:768});await again.waitForSelector('#j-name');await again.fill('#j-name','amy');await again.click('[data-jnav="1"]');await again.click('[data-team="0"]');await again.waitForSelector('[data-char]');await again.click('[data-char="panda"]');await again.waitForSelector('#j-go');await again.click('#j-go');await again.waitForFunction(()=>ST.me&&ST.view!=='join');
    T('same name on a new tablet returns to the old player',await again.evaluate(()=>ST.me+':'+ST.s.players[ST.me].coins)==='p1:5',await again.evaluate(()=>ST.me));
    // a tablet that wakes up asks the teacher for a fresh state
    const t0=await again.evaluate(()=>{const t=ST.lastState;document.dispatchEvent(new Event('visibilitychange'));return t;});await sleep(400);
    T('tablet wake-up refreshes its state',await again.evaluate(t0=>ST.lastState>t0&&ST.conn&&ST.conn.open,t0));
    // host reload: state restored, tablets reconnect
    await host.reload();await host.waitForFunction(()=>typeof S!=='undefined'&&S&&H.status==='on');
    T('teacher reload keeps the class',await host.evaluate(()=>S.code+':'+Object.keys(S.players).length)===code+':1');
    {let on=0;for(let i=0;i<30&&!on;i++){await sleep(500);on=await host.evaluate(()=>Object.values(S.players).filter(p=>p.online).length);}
      T('after a teacher reload the tablet reconnects by itself',on===1,'online '+on);}
    T('no page errors (join)',w.errors.length===0,w.errors.join(' | ').slice(0,300));await w.close();}
  // ---------- voice answers + lesson summary ----------
  {const {w,host,studs}=await setup([['Amy'],['Ben','Cal'],['Dan']]);
    await useUnit(host,'OD1',1);
    // Learning Time: one word built, one reading choice, one speak question recorded
    await host.click('[data-act="lt-cat"][data-k="words"]');await sleep(250);
    await studs[0].evaluate(async()=>{const sl=ms=>new Promise(r=>setTimeout(r,ms));const bs=[...document.querySelectorAll('[data-sact="lt-place"]')].sort((a,b)=>a.dataset.k-b.dataset.k);for(const b of bs){document.querySelector(`[data-sact="lt-place"][data-k="${b.dataset.k}"]`).click();await sl(30);}document.querySelector('[data-sact="lt-check"]').click();});await sleep(250);
    await host.click('[data-act="lt-stop"]');await host.click('[data-act="lt-cat"][data-k="reading"]');await sleep(200);
    await host.evaluate(()=>{S.lt.i=6;changed();});await sleep(250);
    T('speak question: tablet offers 🎙️ Record',await studs[0].evaluate(()=>!!document.querySelector('[data-sact="vox-rec"]')));
    await studs[0].click('[data-sact="vox-rec"]');await studs[0].waitForSelector('[data-sact="vox-stop"]',{timeout:8000});await sleep(1300);await studs[0].click('[data-sact="vox-stop"]');
    const got=await host.waitForFunction(()=>H.vox&&H.vox.items.p1&&H.vox.items.p1.url,null,{timeout:10000}).then(()=>true).catch(()=>false);
    T('recording reaches the teacher',got,await host.evaluate(()=>JSON.stringify(H.vox&&{key:H.vox.key,n:Object.keys(H.vox.items).length})));
    T('tablet shows the recording was received',await studs[0].waitForFunction(()=>/has your recording/.test(document.querySelector('#s-dock').textContent),null,{timeout:5000}).then(()=>true).catch(()=>false));
    const size=await host.evaluate(async()=>(await (await fetch(H.vox.items.p1.url)).blob()).size);
    T('recording is real audio data',size>500,size+' bytes');
    await host.click('[data-act="vox-play"][data-pid="p1"]');await sleep(300);
    T('teacher can play it',await host.evaluate(()=>H.voxPlaying==='p1'||H.vox.items.p1.played===true));
    await host.evaluate(()=>document.querySelector('.subs [data-act="coin"][data-pid="p1"]').click());await sleep(200);
    await host.click('[data-act="lt-next"]');await sleep(250);
    T('recordings are dropped at the next question',await host.evaluate(()=>H.vox.key!==''&&Object.keys(H.vox.items).length===0||H.vox.key===''));
    await host.click('[data-act="lt-stop"]');
    // battle: speak question, recording, grade, summary
    await host.click('[data-act="start-battle"]');await sleep(300);await host.evaluate(()=>{nextRound({type:'S',text:'Tell us about your family.',model:''});});await asked(host);
    await studs[2].click('[data-sact="vox-rec"]');await studs[2].waitForSelector('[data-sact="vox-stop"]',{timeout:8000});await sleep(1000);await studs[2].click('[data-sact="vox-stop"]');
    await host.waitForFunction(()=>H.vox&&H.vox.items.p3,null,{timeout:10000}).catch(()=>{});
    T('battle speak question: recording listed with grade buttons',await host.evaluate(()=>!!document.querySelector('[data-act="vox-play"][data-pid="p3"]')&&!!document.querySelector('.subs [data-act="tier"][data-pid="p3"]')));
    await host.evaluate(()=>document.querySelector('.subs [data-act="tier"][data-t="2"][data-pid="p3"]').click());await sleep(200);
    await host.evaluate(()=>{markCorrect('p3',0);markCorrect('p3',2);});
    await host.evaluate(()=>{S.vox=false;changed();});
    T('voice answers can be switched off',await sees(studs[0],()=>!document.querySelector('[data-sact="vox-rec"]')));
    await host.click('[data-act="resolve"]');await resolved(host);await host.click('[data-act="end-battle"]');
    T('End Battle asks for confirmation first',await sees(host,()=>S.phase==='battle'&&!!document.querySelector('.modal [data-act="eb-go"]')));
    await host.click('.modal [data-act="m-close"]');await sleep(100);T('Keep playing closes the dialog and the battle goes on',await host.evaluate(()=>S.phase==='battle'&&!document.querySelector('.modal')));
    await host.click('[data-act="end-battle"]');await host.click('[data-act="eb-go"]');await sleep(400);T('Yes, end the battle shows the results',await host.evaluate(()=>S.phase==='end'&&!!S.results));
    await host.evaluate(()=>document.querySelector('#topbar [data-act="sum-open"]').click());await sleep(200);
    const rec=await host.evaluate(()=>({p1:S.rec.p1,p3:S.rec.p3}));
    T('record: Amy built 1 word, spoke once, 1 recording',rec.p1.w===1&&rec.p1.w1===1&&rec.p1.sp===1&&rec.p1.vo===1,JSON.stringify(rec.p1));
    T('record: Dan 1 of 1 battle rounds, 1 ⭐, counted once after a re-grade',rec.p3.bOk===1&&rec.p3.bN===1&&rec.p3.bGreat===1&&rec.p3.sp===1&&rec.p3.vo===1,JSON.stringify(rec.p3));
    T('summary table lists every student, English only',await host.evaluate(()=>document.querySelectorAll('.sumtab tbody tr').length===3&&!/[\u3400-\u9fff]/.test(document.body.innerText)));
    await host.click('[data-act="sum-copy"][data-pid="p1"]:not([data-zh])');await sleep(200);const en=await host.evaluate(()=>navigator.clipboard.readText());
    T('copy: English summary for one student',/^Amy · Lesson summary/.test(en)&&/Words: built 1/.test(en)&&/1 recording/.test(en),en.replace(/\n/g,' / ').slice(0,160));
    await host.click('[data-act="sum-copy"][data-pid="p3"][data-zh="1"]');await sleep(200);const zh=await host.evaluate(()=>navigator.clipboard.readText());
    T('copy: Chinese summary for parents',/Dan/.test(zh)&&/口說/.test(zh)&&/對戰問答：1 回合答對 1 回合/.test(zh),zh.replace(/\n/g,' / ').slice(0,160));
    await host.click('.modal [data-act="m-close"]');await host.evaluate(()=>document.querySelector('#topbar [data-act="end-game"]').click());await sleep(150);await host.click('[data-act="eg-go"]');await sleep(300);
    T('End game clears the lesson record',await host.evaluate(()=>Object.keys(S.rec).length===0));
    T('no page errors (voice + summary)',w.errors.length===0,w.errors.join(' | ').slice(0,300));await w.close();}
  // ---------- typing questions made easier for young classes ----------
  {const {w,host,studs}=await setup([['Amy'],['Ben']]);
    await useUnit(host,'OD1',1);
    const ez=await host.evaluate(()=>{const qs=battleQs();const pick=t=>qs.find(q=>q.type===t&&(t!=='T'||q.model));return {T:easeQ(pick('T')),F:easeQ(pick('F')),W:easeQ(pick('W')),B:easeQ(pick('B'))};});
    T('OD1 auto: a type-a-sentence question becomes word tiles of the model answer',ez.T.type==='B'&&ez.T.eased==='T'&&ez.T.tiles.join(' ')!==''&&ez.T.text!=='Put the words in order.',JSON.stringify(ez.T).slice(0,140));
    T('OD1 auto: fix-the-mistake shows the wrong sentence and builds the right one',ez.F.type==='B'&&!!ez.F.fix&&ez.F.model.length>0,JSON.stringify(ez.F).slice(0,140));
    T('OD1 auto: word bomb becomes a spoken sentence with the word',ez.W.type==='S'&&!!ez.W.word,JSON.stringify(ez.W).slice(0,120));
    T('questions that need no typing are unchanged',ez.B.type==='B'&&!ez.B.eased);
    const st=await host.evaluate(()=>{const P=t=>easeQ(parseQ('PT | 🎨 | '+t)).text;return [P('What colors do you mix? Type a sentence.'),P('Make an addition problem with school things. Type it.'),P('Type two sentences about our solar system.'),P('Write a question about this ancient civilization.'),P('Write one line of a poem about this picture.'),easeQ(parseQ('PT | 🎨 | What colors do you mix? Type a sentence.')).type];});
    T('picture talk out loud: no "type" or "write" left in the question',st[0]==='What colors do you mix?'&&st[1]==='Make an addition problem with school things.'&&st[2]==='Say two sentences about our solar system.'&&st[3]==='Ask a question about this ancient civilization.'&&st[4]==='Say one line of a poem about this picture.'&&st[5]==='P'&&!st.slice(0,5).some(x=>/\b(type|write)\b/i.test(x)),st.join(' | '));
    const left=await host.evaluate(()=>{const o=S.typeMode;S.typeMode='easy';const r=['OD1','OD2','OD3','OD4','OD5'].flatMap(L=>OD_BANK[L].units.flatMap(u=>u.battle)).map(parseQ).filter(q=>q&&['PT','W','T'].includes(q.type)).map(easeQ).filter(e=>e.type!=='B'&&/\b(type|write)\b/i.test(e.text)).map(e=>e.text);S.typeMode=o;return r;});
    T('easier mode: no spoken question in OD1-OD5 tells students to type or write',left.length===0,left.slice(0,3).join(' | '));
    await host.click('[data-act="start-battle"]');await sleep(300);
    await host.evaluate(()=>{const q=battleQs().find(q=>q.type==='T'&&q.model);nextRound(easeQ(q));});await asked(host);
    T('tablet shows the question and word tiles, no keyboard',await sees(studs[0],()=>!!document.querySelector('[data-sact="tile-add"]')&&!document.querySelector('#ans')&&/Build your answer/.test(document.querySelector('#s-pop').textContent)));
    const ok=await studs[0].evaluate(async()=>{const sl=ms=>new Promise(r=>setTimeout(r,ms));const model=null;const tiles=ST.s.battle.q.tiles;return tiles.length;});
    await host.evaluate(()=>{const q=S.battle.q;const order=[];const used=new Set();q.model.split(' ').forEach(w=>{const i=q.tiles.findIndex((t,k)=>t===w&&!used.has(k));used.add(i);order.push(i);});window.__order=order;});
    const order=await host.evaluate(()=>window.__order);
    await studs[0].evaluate(async o=>{const sl=ms=>new Promise(r=>setTimeout(r,ms));for(const i of o){document.querySelector(`[data-sact="tile-add"][data-i="${i}"]`).click();await sl(30);}document.querySelector('[data-sact="tile-check"]').click();},order);
    T('building the model answer counts as correct',await sees(host,()=>!!S.battle.ok.p1),ok+' tiles');
    await host.click('[data-act="type-mode"][data-k="type"]');await sleep(100);
    T('teacher can switch back to typing',await host.evaluate(()=>{const q=battleQs().find(q=>q.type==='T');return easeQ(q).type==='T'&&S.typeMode==='type';}));
    await host.click('[data-act="type-mode"][data-k="auto"]');await useUnit(host,'OD3',1);
    T('auto leaves typing on for older levels (OD3)',await host.evaluate(()=>{const q=battleQs().find(q=>q.type==='T');return easeQ(q).type==='T';}));
    // Learning Time reading: type-a-sentence questions become word tiles too
    await host.click('[data-act="end-battle"]');await host.click('[data-act="eb-go"]');await until(host,()=>S.phase==='end');
    await host.evaluate(()=>document.querySelector('[data-act="back-gather"]').click());await until(host,()=>S.phase==='gather');
    await useUnit(host,'OD1',1);await host.click('[data-act="lt-cat"][data-k="reading"]');await sleep(200);
    const ti=await host.evaluate(()=>{const u=ltUnit();const i=u.reading.qs.findIndex(q=>q.type==='T');S.lt.i=i;changed();return i;});await sleep(300);
    T('reading (OD1): a type-a-sentence question shows word tiles, no keyboard',await studs[0].evaluate(()=>!!document.querySelector('[data-sact="lt-place"]')&&!document.querySelector('#lt-ans')));
    await studs[1].evaluate(qi=>sSend({t:'lt',k:'rtb',i:qi,ok:true,text:'wrong words here'}),ti);await sleep(200);
    T('reading tiles: the host checks the answer itself (a false ok is not paid)',await host.evaluate(qi=>{const pr=S.lt.prog.p2;return !pr||pr.done[qi]==null;},ti));
    const c0=await host.evaluate(()=>S.players.p1.coins);
    await studs[0].evaluate(async()=>{const sl=ms=>new Promise(r=>setTimeout(r,ms));const q=ST.s.lt.reading.qs[ST.s.lt.i];const words=q.model.split(' ');const used=new Set();for(const w of words){const t=ST.lt.tiles.find(t=>t.c===w&&!used.has(t.k));used.add(t.k);document.querySelector(`[data-sact="lt-place"][data-k="${t.k}"]`).click();await sl(30);}document.querySelector('[data-sact="lt-check"]').click();});await sleep(400);
    T('reading tiles: building the model answer on the first try pays +2',await host.evaluate(([qi,c0])=>S.lt.prog.p1.done[qi]===2&&S.players.p1.coins===c0+2,[ti,c0]));
    T('reading tiles: the tablet shows it is done',await sees(studs[0],()=>/Perfect/.test(document.querySelector('#s-dock').textContent)));
    await host.click('[data-act="lt-stop"]');await useUnit(host,'OD3',1);await host.click('[data-act="lt-cat"][data-k="reading"]');await sleep(200);
    await host.evaluate(()=>{const u=ltUnit();S.lt.i=u.reading.qs.findIndex(q=>q.type==='T');changed();});await sleep(300);
    T('reading (OD3, Auto): students still type',await studs[0].evaluate(()=>!!document.querySelector('#lt-ans')&&!document.querySelector('[data-sact="lt-place"]')));
    T('no page errors (typing modes)',w.errors.length===0,w.errors.join(' | ').slice(0,300));await w.close();}
  // ---------- bank parser ----------
  {const {w,host}=await setup([]);
    const r=await host.evaluate(()=>{const us=parseBankText('## U1 | Test |\n# Learn\nC | What is it? | It is a cat.\n#battle:\nS | Say hello.\n# Words\ncat | cat | c/at | x');return us[0].learn.length+','+us[0].battle.length+','+us[0].words.length;});
    T('bank: "# Learn", "#battle:", "# Words" headers are understood',r==='1,1,1',r);
    const ph=await host.evaluate(()=>{const u=OD_BANK.OPW2.units[0];return phonLearn(u).concat(phonBattle(u)).filter(l=>/the picture|^P \|\s*\|/.test(l)).length;});
    T('phonics: no card asks about a picture that is not shown',ph===0,String(ph));
    const gr=await host.evaluate(()=>{const g=crGroups({teams:[{id:'group:red',name:'Red Team',color:'#F06988',members:[{id:'a',name:'Amy'}]},{id:'group:blue',name:'Blue Team',members:[{id:'b',name:'Ben'}]}]},[{id:'group:blue',name:'Blue Team'},{id:'group:red',name:'Red Team'}]);return g?g.of['group:red']+','+g.of['group:blue']+','+g.groups[0].label+','+g.groups[0].color:'null';});
    T('runner: a group listed as a student lands in its own team',gr==='0,1,Red Team,#F06988',gr);
    const mc=await host.evaluate(()=>{const c=[0,0,0,0],f=Array(12).fill(0),N=8000;for(let i=0;i<N;i++){const q=parseQ('M | She ___ a cat. | has | have | haves | having');c[q.ans]++;f[shuf([...Array(12).keys()])[0]]++;}return {c:c.map(x=>Math.round(x/N*100)),f:f.map(x=>Math.round(x/N*100))};});
    T('battle multiple choice: the answer is in each place about 25% of the time',mc.c.every(x=>x>=22&&x<=28),mc.c.join('/')+'%');
    T('question order: each of 12 questions is asked first about 8% of the time',mc.f.every(x=>x>=6&&x<=11),mc.f.join(' '));
    T('no biased sort-shuffle left in the game code',await host.evaluate(()=>!/sort\(\(\)=>Math\.random\(\)-\.5\)/.test([...document.scripts].map(x=>x.textContent).join('').split('/*3D-BUNDLE-BEGIN*/')[0])));
    T('word voice reads at 0.75 speed',await host.evaluate(()=>/u\.rate=\.75;/.test(String(sayWord))));
    const sh=await host.evaluate(()=>{const c=[0,0,0];for(let p=1;p<=24;p++)for(let q=0;q<8;q++)c[seedShuffle([0,1,2],'p'+p+q).indexOf(0)]++;return c.join('/');});
    const parts=sh.split('/').map(Number);T('option shuffle is even across students',Math.min(...parts)>40,sh);
    await w.close();}
  // ---------- buzzer question: judged on the big screen (2026-11-30: games looked frozen when nobody pressed ✓ in the small Buzzer panel) ----------
  {const {w,host,studs}=await setup([['Amy'],['Ben'],['Dan']]);
    const buzzN=n=>until(host,n=>S.battle.buzz.length>=n,n,15000),allBuzz=()=>Promise.all(studs.map(s=>until(s,()=>{const b=document.querySelector('[data-sact="buzz"]');return !!b&&!b.disabled;},null,15000)));
    await host.click('[data-act="start-battle"]');await sleep(300);
    await host.evaluate(()=>{nextRound({type:'Z',text:'Name four times of the day.'});});await asked(host);await allBuzz();
    T('buzzer: the big screen tells students to tap I KNOW',await host.evaluate(()=>/Tap 🔔 I KNOW/.test(document.querySelector('#qbar').textContent)));
    const pidOf=async pg=>pg.evaluate(()=>ST.me);const p0=await pidOf(studs[0]),p1=await pidOf(studs[1]);
    await studs[0].evaluate(()=>document.querySelector(`[data-sact="buzz"]`).click());await buzzN(1);await studs[1].evaluate(()=>document.querySelector(`[data-sact="buzz"]`).click());await buzzN(2);
    T('buzzer: ✓ Correct / ✗ Not quite for the first team are on the big screen',await until(host,p=>!!document.querySelector(`#qbar [data-act="tier"][data-t="1"][data-pid="${p}"]`)&&!!document.querySelector(`#qbar [data-act="bz-no"][data-pid="${p}"]`),p0));
    T('buzzer: the first team tablet says it is their turn',await sees(studs[0],()=>/Your turn/.test(document.body.innerText)));
    await host.click('#qbar [data-act="bz-no"]');
    T('buzzer: ✗ Not quite passes the turn to the second team',await until(host,p=>!!document.querySelector(`#qbar [data-act="tier"][data-pid="${p}"]`)&&!!document.querySelector('.console .row.bzcur'),p1));
    T('buzzer: tablets show "not this time" / "your turn"',await sees(studs[0],()=>/Not this time/.test(document.body.innerText))&&await sees(studs[1],()=>/Your turn/.test(document.body.innerText)));
    await host.click('#qbar [data-act="tier"][data-t="1"]');
    T('buzzer: ✓ Correct on the big screen grades the team and shows Resolve',await until(host,p=>S.battle.ok[p]===1&&!!document.querySelector('#qbar [data-act="resolve"]'),p1));
    T('buzzer: the graded tablet goes on to choose an action',await sees(studs[1],()=>!/Your turn/.test(document.body.innerText)));
    await host.evaluate(()=>{nextRound({type:'Z',text:'Name four times of the day.'});});await asked(host);await allBuzz();
    T('buzzer: ✗ marks are cleared for the next question',await host.evaluate(()=>Object.keys(S.battle.bzNo||{}).length===0));
    await studs[2].evaluate(()=>document.querySelector(`[data-sact="buzz"]`).click());await buzzN(1);await host.click('#qbar [data-act="bz-no"]');
    T('buzzer: everyone wrong → ⏭ Next question on the big screen',await until(host,()=>!!document.querySelector('#qbar [data-act="next-round"]')));
    await host.click('#qbar [data-act="next-round"]');await asked(host);
    T('buzzer: ⏭ Next question moves on',await host.evaluate(()=>S.battle.round===3));
    T('buzzer: no page errors',w.errors.length===0,w.errors.join(' | ').slice(0,300));
    await w.close();}
  // ---------- animations on a slow board (2026-12-01: a classroom panel froze in a runner battle with full animations) ----------
  {const {w,host}=await setup([['Amy'],['Ben']]);
    const fx=()=>host.evaluate(()=>({on:FX.on,lite:FX.lite,nofx:document.body.classList.contains('nofx'),litec:document.body.classList.contains('lite'),label:(document.querySelector('[data-act="fx"]')||{}).textContent||'',saved:store('habitat-fx')}));
    await host.evaluate(()=>{localStorage.removeItem('habitat-fx');FX.on=true;FX.lite=false;document.body.classList.remove('lite','nofx');CR.init={session:{id:'fx-test'},students:[]};crHostSetup();renderHeader();});
    let f=await fx();T('runner board: lite animations when the teacher has not chosen',f.on&&f.lite&&f.litec&&/lite/.test(f.label),JSON.stringify(f));
    await host.click('[data-act="fx"]');await sleep(150);f=await fx();
    T('runner board: one ✨ tap turns animations off and remembers it',!f.on&&f.nofx&&f.saved===false&&/off/.test(f.label),JSON.stringify(f));
    await host.evaluate(()=>{store('habitat-fx',true);FX.on=true;FX.lite=false;document.body.classList.remove('lite','nofx');crHostSetup();renderHeader();});f=await fx();
    T('runner board: a teacher who chose full animations keeps them',f.on&&!f.lite&&!f.litec,JSON.stringify(f));
    await host.waitForFunction(()=>performance.now()>8500,null,{timeout:20000});
    const block=()=>host.evaluate(async()=>{for(let i=0;i<3;i++){await new Promise(r=>requestAnimationFrame(r));const t=performance.now();while(performance.now()-t<450){}}await new Promise(r=>setTimeout(r,120));});
    await host.evaluate(()=>{for(let i=0;i<3;i++){const t=performance.now();while(performance.now()-t<5){}}});await sleep(300);f=await fx();
    T('fast board: animations stay full',f.on&&!f.lite,JSON.stringify(f));
    await block();f=await fx();T('slow board: 3 very slow frames → lite animations',f.on&&f.lite&&f.litec,JSON.stringify(f));
    await block();f=await fx();T('still slow → animations off (lite look kept)',!f.on&&f.nofx&&f.litec&&/off/.test(f.label),JSON.stringify(f));
    T('automatic change is not saved (the ✨ choice stays)',f.saved===true,JSON.stringify(f));
    T('toast is English',await host.evaluate(()=>/^[ -~✨]+$/.test(document.querySelector('#toast').textContent)));
    await host.click('[data-act="fx"]');await sleep(150);f=await fx();T('✨ after auto-off brings full animations back',f.on&&!f.lite&&!f.nofx&&!f.litec,JSON.stringify(f));
    T('animations: no page errors',w.errors.length===0,w.errors.join(' | ').slice(0,300));
    await w.close();}
  // ---------- Practice Rush on a slow network + Setup dialog (audit 2026-12-07) ----------
  {const {w,host,studs}=await setup([['Amy'],['Ben']]);const A=studs[0];
    await host.evaluate(()=>{S.bankSel={level:'OD1',units:[1,2]};changed();rushStart(10);});await sleep(1500);
    await A.evaluate(()=>{const o=window.__recv;window.__lagOn=true;window.__recv=m=>window.__lagOn?setTimeout(()=>o(m),700):o(m);});
    const cur=()=>A.evaluate(()=>ST.rush.cur);
    const answerRight=()=>A.evaluate(()=>{const L=ST.rush,it=ST.rushItems.find(x=>x.id===L.cur);
      if(it.k==='V'){[...document.querySelectorAll('[data-sact="rush-pick"]')].find(b=>b.dataset.w===it.a).click();return;}
      if(it.k==='F'){document.querySelector('#rans').value=it.a[0];document.querySelector('[data-sact="rush-check"]').click();return;}
      {const r=document.querySelector('[data-sact="rush-reset"]');if(r)r.click();}const used=new Set();for(const wd of it.a.split(/\s+/)){const t=L.tiles.find(t=>t.c===wd&&!used.has(t.k));used.add(t.k);document.querySelector(`[data-sact="rush-place"][data-k="${t.k}"]`).click();}document.querySelector('[data-sact="rush-check"]').click();});
    const first=await cur();await answerRight();await sleep(450);const nowId=await cur();
    T('rush, slow network: a correct answer moves on at once (the same question does not come back)',nowId&&nowId!==first,first+' → '+nowId);
    await sleep(1200);
    T('rush, slow network: the teacher counted it once and the score line caught up',await host.evaluate(()=>Object.values(S.rush.res)[0].a+':'+Object.values(S.rush.res)[0].ok)==='1:1'&&/1 answered/.test(await A.evaluate(()=>document.querySelector('#s-pop .rprog').textContent)));
    T('rush, slow network: the late state did not redraw the next question',await cur()===nowId);
    await A.evaluate(()=>{window.__lagOn=false;});await sleep(4500);
    await A.evaluate(()=>{const b=document.querySelector('[data-sact="rush-place"]')||document.querySelector('[data-sact="rush-reset"]');if(b)b.click();});await sleep(60);
    {const [h,t]=[await host.evaluate(()=>Math.ceil((S.rush.endsAt-Date.now())/1000)),await A.evaluate(()=>{const [m,s]=document.getElementById('rtm').textContent.split(':');return +m*60+ +s;})];
      T('rush: the tablet clock does not jump back when the student taps',Math.abs(h-t)<=2,'teacher '+h+'s · tablet '+t+'s');}
    // second chance: every item answered wrong once → the tablet offers a retry and the teacher records it
    await host.evaluate(()=>{const r=Object.values(S.rush.res)[0];S.rush.items.forEach(it=>{if(r.done[it.id]==null){r.done[it.id]=0;r.a++;}});changed();});await sleep(500);
    await A.evaluate(()=>{const n=document.querySelector('[data-sact="rush-next"]');if(n)n.click();});await sleep(200);
    T('rush: wrong answers come back once as "Try again"',await A.evaluate(()=>ST.rush.retry===true&&/Try again/.test(document.querySelector('#s-pop').textContent)));
    const rid=await cur();await answerRight();await sleep(500);
    T('rush: the retry is recorded and pays no coin',await host.evaluate(rid=>{const r=Object.values(S.rush.res)[0];return r.retry[rid]===1;},rid));
    await host.evaluate(()=>rushEnd());await sleep(300);
    {const t=await host.evaluate(()=>rushReportText(S.rushHist[0]).split('\n')[0]);
      const ctx=await w.browser.newContext({locale:'zh-TW',timezoneId:'Asia/Taipei'});const pg=await ctx.newPage();await pg.route(/cdn|fonts|drive/,r=>r.abort());await pg.goto(w.BASE);await pg.waitForFunction(()=>typeof rushReportText==='function');
      const tz=await pg.evaluate(()=>rushReportText({at:Date.UTC(2026,11,7,0,5),level:'OD1',min:10,units:[],students:[],missed:[],pct:0,answered:0}).split('\n')[0]);await ctx.close();
      T('rush report: date and time are fixed numbers (YYYY-MM-DD HH:MM), also in a Chinese browser',/ · \d{4}-\d\d-\d\d \d\d:\d\d · /.test(t)&&/ · 2026-12-07 08:05 · /.test(tz)&&!/[\u4e00-\u9fff]/.test(tz),t+' | '+tz);}
    await host.evaluate(()=>{H.rushView=null;S.rush=null;changed();});
    // Setup: 4 → 2 teams keeps the teams even
    await host.evaluate(()=>{S.teamCount=4;const base=Object.values(S.players)[0];Object.values(S.players).forEach((p,i)=>p.team=i%4);for(let i=0;i<6;i++){const pid='x'+i;S.players[pid]={...base,pid,name:'Kid'+i,team:(i+2)%4,online:false};}changed();});
    await host.evaluate(()=>openSetup());await host.click('[data-act="d-teams"][data-n="2"]');await host.click('[data-act="d-save"]');
    {const t=await host.evaluate(()=>Object.values(S.players).map(p=>p.team));const a=t.filter(x=>x===0).length,b=t.filter(x=>x===1).length;
      T('Setup 4 → 2 teams: the players of the removed teams are shared out evenly',Math.abs(a-b)<=1&&a+b===t.length,a+':'+b);}
    // Setup Save keeps the question order unless the questions changed
    await host.evaluate(()=>{S.bOrder=[];S.bPtr=0;for(let i=0;i<5;i++)pick(battleQs,'bOrder','bPtr');});const ord=await host.evaluate(()=>JSON.stringify([S.bOrder,S.bPtr]));
    await host.evaluate(()=>openSetup());await host.click('[data-act="d-save"]');
    T('Setup Save with no question changes keeps the question order (no repeats)',await host.evaluate(()=>JSON.stringify([S.bOrder,S.bPtr]))===ord);
    await host.evaluate(()=>openSetup());await host.evaluate(()=>{document.querySelector('#btext').value+='\nS | Tell me about your weekend.';});await host.click('[data-act="d-save"]');
    T('Setup Save with new battle questions starts a fresh order',await host.evaluate(()=>S.bOrder.length===0));
    // Setup → Choose units → Cancel / Use comes back to Setup with the unsaved changes
    await host.evaluate(()=>openSetup());await host.fill('#tn0','Tigers');await host.click('[data-act="d-min"][data-n="30"]');await host.click('#modal-root [data-act="bank"]');await sleep(150);await host.click('.modal.bank [data-act="m-close"]');await sleep(150);
    T('Setup → Choose units → Cancel returns to Setup with the unsaved changes',await host.evaluate(()=>!!document.querySelector('[aria-label="Game setup"]')&&document.querySelector('#tn0').value==='Tigers'&&H.setupDraft.battleMin===30));
    await host.click('#modal-root [data-act="bank"]');await sleep(150);await host.click(`[data-act="bk-level"][data-k="OD2"]`);await host.evaluate(()=>document.querySelector('[data-act="bk-none"]').click());await host.click('[data-act="bk-unit"][data-n="3"]');await host.click('[data-act="bk-use"]');await sleep(250);
    T('Setup → Choose units → Use returns to Setup with the new questions in the boxes',await host.evaluate(()=>!!document.querySelector('[aria-label="Game setup"]')&&document.querySelector('#tn0').value==='Tigers'&&document.querySelector('#btext').value===S.bText&&S.bankSel.level==='OD2'));
    await host.click('[data-act="d-save"]');
    T('… and Save keeps both the Setup changes and the new units',await host.evaluate(()=>S.teams[0].name==='Tigers'&&S.battleMin===30&&S.bankSel.level==='OD2'&&S.bText===S.bText&&/U3/.test(S.qText)));
    // Setup → End game → Cancel / confirm
    await host.evaluate(()=>{openSetup();giveCoins('p1',4);});await host.fill('#tn0','Lions');await host.click('#modal-root [data-act="end-game"]');await sleep(100);await host.click('.modal [data-act="m-close"]');await sleep(100);
    T('Setup → End game → Cancel returns to Setup with the unsaved changes',await host.evaluate(()=>!!document.querySelector('[aria-label="Game setup"]')&&document.querySelector('#tn0').value==='Lions'));
    await host.click('#modal-root [data-act="end-game"]');await sleep(100);await host.click('[data-act="eg-go"]');await sleep(150);
    T('Setup → End game → confirm resets the coins and comes back to Setup',await host.evaluate(()=>!!document.querySelector('[aria-label="Game setup"]')&&document.querySelector('#tn0').value==='Lions'&&S.players.p1.coins===0));
    // New class from Setup takes the unsaved Voice answers choice too
    await host.click('[data-act="d-vox"][data-v="0"]');await host.click('[data-act="d-tab3d"][data-v="1"]');await host.click('#modal-root [data-act="new-game"]');await host.click('[data-act="nc-go"]');await sleep(400);
    T('Setup → New class keeps the unsaved Voice answers and Mini 3D choices',await host.evaluate(()=>S.vox===false&&S.tab3d===true&&S.teams[0].name==='Lions'));
    T('rush + Setup: no page errors',w.errors.length===0,w.errors.join(' | ').slice(0,300));await w.close();}
  // ---------- classroom runner: the same tablet changes student (2026-12-14: the reloaded tablet kept the first student and her coins) ----------
  {const w=await world();const bank=require('fs').readFileSync(require('path').join(__dirname,'..','..','bank','OD1.txt'),'utf8');const u1=bank.slice(bank.indexOf('## U1'),bank.indexOf('## U2')).split('\n').filter(l=>l.trim()&&!l.startsWith('//'));
    const origin=w.BASE.replace(/\/index\.html$/,'');const parent=await w.mk('runner',origin+'/__runner.html').catch(()=>null);
    const kids=[{id:'k1',name:'Amy'},{id:'k2',name:'Ben'},{id:'k3',name:'Cal'}];
    const boardInit={type:'cr:init',screen:'board',session:{id:'s1',className:'OD1A'},card:{id:'c1',title:'Words',minutes:10},teacher:{id:'t1',name:'T'},students:kids,questions:{level:1,series:'OD',lines:u1},points:{}};
    const tabInit=me=>({type:'cr:init',screen:'tablet',session:{id:'s1'},card:{id:'c1'},me,students:[],questions:null,points:{}});
    /* the parent page plays the classroom runner: answers cr:hello with the init stored for that iframe */
    await parent.evaluate(()=>{document.body.innerHTML='';window.__inits={};window.__join=null;window.onmessage=e=>{const m=e.data||{};const f=[...document.querySelectorAll('iframe')].find(f=>f.contentWindow===e.source);if(!f)return;if(m.type==='cr:hello'){const init=window.__inits[f.id];if(init)e.source.postMessage(init,'*');}if(m.type==='cr:ready'&&m.join)window.__join=m.join;};});
    const open=async(id,init,url)=>{await parent.evaluate(({id,init,url})=>{window.__inits[id]=init;let f=document.getElementById(id);if(f)f.remove();f=document.createElement('iframe');f.id=id;f.style.cssText='width:900px;height:700px';f.src=url;document.body.appendChild(f);},{id,init,url});let fr;for(let i=0;i<40&&!fr;i++){await sleep(250);fr=parent.frames().find(f=>f.url().startsWith(url));}return fr;};
    const board=await open('b',boardInit,origin+'/index.html?screen=board&mode=words');await board.waitForFunction(()=>typeof S!=='undefined'&&CR.inRunner&&S.crSession,null,{timeout:10000});await sleep(500);
    const tablet=async me=>{const init=tabInit(me);init.join=await parent.evaluate(()=>window.__join);const fr=await open('t',init,origin+'/index.html?screen=tablet');await fr.waitForFunction(()=>typeof ST!=='undefined'&&ST.s&&ST.me,null,{timeout:10000}).catch(()=>{});await sleep(800);return fr;};
    const who=fr=>fr.evaluate(()=>ST.s&&ST.s.players[ST.me]&&ST.s.players[ST.me].name);
    let tab=await tablet({id:'k1',name:'Amy'});T('runner: the tablet claims the student the runner gave it',await who(tab)==='Amy',String(await who(tab)));
    await board.evaluate(()=>{const p=Object.values(S.players).find(p=>p.crId==='k1');giveCoins(p.pid,2);});
    tab=await tablet({id:'k2',name:'Ben'});/* the runner reloads the same tablet for the next student */
    T('runner: the same tablet reloaded for another student shows that student',await who(tab)==='Ben',String(await who(tab)));
    T('runner: the new student does not inherit the coins',await tab.evaluate(()=>ST.s.players[ST.me].coins)===0);
    await board.evaluate(()=>{S.lt=null;ltStart('words');});await sleep(800);
    await tab.evaluate(()=>{const bs=[...document.querySelectorAll('[data-sact="lt-place"]')].sort((a,b)=>a.dataset.k-b.dataset.k);bs.forEach(x=>document.querySelector(`[data-sact="lt-place"][data-k="${x.dataset.k}"]`).click());const c=document.querySelector('[data-sact="lt-check"]');if(c)c.click();});await sleep(800);
    const coins=await board.evaluate(()=>Object.values(S.players).map(p=>p.crId+':'+p.coins).sort().join(' '));
    T('runner: the new student\'s answer is credited to the new student',coins==='k1:2 k2:1 k3:0',coins);
    tab=await tablet({id:'k2',name:'Ben'});T('runner: a board refresh / the same student again keeps the player',await who(tab)==='Ben'&&await tab.evaluate(()=>ST.s.players[ST.me].coins)===1);
    T('runner change-student: no page errors',w.errors.length===0,w.errors.join(' | ').slice(0,300));await w.close();}
  // ---------- classroom runner: Setup team count without groups, board refresh during the battle (2027-01-01, before the 1/6 trial) ----------
  {const w=await world();const bank=require('fs').readFileSync(require('path').join(__dirname,'..','..','bank','OD1.txt'),'utf8');const u1=bank.slice(bank.indexOf('## U1'),bank.indexOf('## U2')).split('\n').filter(l=>l.trim()&&!l.startsWith('//'));
    const origin=w.BASE.replace(/\/index\.html$/,'');const parent=await w.mk('runner2',origin+'/__runner.html');
    const kids='Amy Ben Cal Dan Eve Fay'.split(' ').map((n,i)=>({id:'r'+(i+1),name:n}));
    const init=(sid,extra={})=>({type:'cr:init',screen:'board',session:{id:sid,className:'OD1B'},card:{id:'c2',title:'Grammar',minutes:15},teacher:{id:'t1',name:'T'},students:kids,questions:{level:1,series:'OD',lines:u1},points:{},...extra});
    await parent.evaluate(()=>{document.body.innerHTML='';window.__inits={};window.onmessage=e=>{const m=e.data||{};const f=[...document.querySelectorAll('iframe')].find(f=>f.contentWindow===e.source);if(f&&m.type==='cr:hello'&&window.__inits[f.id])e.source.postMessage(window.__inits[f.id],'*');};});
    const open=async(id,ini,url)=>{await parent.evaluate(({id,ini,url})=>{window.__inits[id]=ini;let f=document.getElementById(id);if(f)f.remove();f=document.createElement('iframe');f.id=id;f.style.cssText='width:1100px;height:800px';f.src=url;document.body.appendChild(f);},{id,ini,url});let fr;for(let i=0;i<40&&!fr;i++){await sleep(250);fr=parent.frames().find(f=>f.url().startsWith(url));}await fr.waitForFunction(()=>typeof S!=='undefined'&&CR.inRunner&&S.crSession&&!H.busy,null,{timeout:10000});await sleep(400);return fr;};
    const teams=fr=>fr.evaluate(()=>[...Array(S.teamCount).keys()].map(i=>Object.values(S.players).filter(p=>p.team===i).map(p=>p.name).sort().join('+')).join(' | '));
    const save3=async fr=>{await fr.click('[data-act="setup"]');await fr.click('[data-act="d-teams"][data-n="3"]');await fr.click('[data-act="d-save"]');await sleep(300);};
    /* no groups from the runner: the teacher's 3 teams deal the students out */
    let b=await open('b',init('s-nogroups'),origin+'/index.html?screen=board&mode=grammar');
    T('runner, no groups: the game starts with 2 teams',await teams(b)==='Amy+Cal+Eve | Ben+Dan+Fay',await teams(b));
    T('runner: ?mode=grammar opens Grammar on the board',await b.evaluate(()=>S.lt&&S.lt.cat==='grammar'));
    await b.click('[data-act="lt-stop"]');await save3(b);
    T('runner, no groups: Setup → 3 teams → Save spreads the students 2/2/2',await teams(b)==='Amy+Dan | Ben+Eve | Cal+Fay',await teams(b));
    await b.click('[data-act="setup"]');await b.click('[data-act="d-teams"][data-n="4"]');await b.click('[data-act="d-save"]');await sleep(300);
    T('runner, no groups: 4 teams → nobody is left in an empty team',await teams(b)==='Amy+Eve | Ben+Fay | Cal | Dan',await teams(b));
    await b.click('[data-act="setup"]');await b.click('[data-act="d-scene"][data-k="space"]').catch(()=>{});await b.click('[data-act="d-save"]');await sleep(300);
    T('runner, no groups: saving Setup without a new team count keeps everyone where they are',await teams(b)==='Amy+Eve | Ben+Fay | Cal | Dan',await teams(b));
    /* the teacher picks another unit with 📚 Textbook, then a board refresh during the battle: the card's activity stays closed, the teacher's questions and their order stay */
    await useUnit(b,'OD1',2);T('runner: 📚 Textbook OD1 U2 replaces the card\'s questions',await b.evaluate(()=>JSON.stringify(S.bankSel)==='{"level":"OD1","units":[2]}'&&!/## U1 /.test(S.bText)&&/\| 2 · /.test('x')===false));
    await b.evaluate(()=>{S.talk=0;startBattle();});await until(b,()=>S.phase==='battle'&&!H.busy);await b.evaluate(()=>nextRound());await until(b,()=>!!S.battle.q&&!H.busy);
    const before=await b.evaluate(()=>JSON.stringify({q:S.bOrder,p:S.bPtr,n:S.battle.q.text||S.battle.q.model}));
    b=await open('b',init('s-nogroups'),origin+'/index.html?screen=board&mode=grammar');
    const after=await b.evaluate(()=>JSON.stringify({q:S.bOrder,p:S.bPtr,n:S.battle.q.text||S.battle.q.model,ph:S.phase,lt:S.lt}));
    T('runner: a board refresh in the battle does not reopen Learning Time',JSON.parse(after).ph==='battle'&&JSON.parse(after).lt===null,after.slice(0,160));
    T('runner: a board refresh with the same card keeps the question order',JSON.parse(after).q.join()===JSON.parse(before).q.join()&&JSON.parse(after).p===JSON.parse(before).p&&JSON.parse(after).q.length>0,before.slice(0,120));
    T('runner: the team count survives the refresh',await b.evaluate(()=>S.teamCount)===4);
    T('runner: the teacher\'s 📚 OD1 U2 choice survives the refresh (button and questions)',await b.evaluate(()=>JSON.stringify(S.bankSel)==='{"level":"OD1","units":[2]}'&&/OD1 U2/.test(document.querySelector('[data-act="bank"]').innerText)),await b.evaluate(()=>document.querySelector('[data-act="bank"]').innerText));
    await b.evaluate(()=>{endBattle();});await until(b,()=>S.phase==='end');b=await open('b',init('s-nogroups'),origin+'/index.html?screen=board&mode=grammar');
    T('runner: a board refresh on the results screen does not reopen Learning Time',await b.evaluate(()=>S.phase==='end'&&S.lt===null));
    /* a card with other questions still draws a new order */
    const other=init('s-nogroups');other.questions={level:1,series:'OD',lines:bank.slice(bank.indexOf('## U3'),bank.indexOf('## U4')).split('\n').filter(l=>l.trim()&&!l.startsWith('//'))};
    b=await open('b',other,origin+'/index.html?screen=board');T('runner: a card with other questions takes over and starts a new order',await b.evaluate(()=>S.bOrder.length===0&&S.bankSel===null&&/## U3/.test(S.crLines.join('\n'))&&S.bText===crSplitLines(S.crLines).B.join('\n')));
    /* groups from the runner: Setup does not move anyone */
    const grouped=init('s-groups',{groups:[{id:'g1',name:'Group 1',students:['r1','r2','r3']},{id:'g2',name:'Group 2',students:['r4','r5','r6']}]});
    b=await open('b',grouped,origin+'/index.html?screen=board');T('runner, 2 groups: 2 teams as the runner says',await teams(b)==='Amy+Ben+Cal | Dan+Eve+Fay',await teams(b));
    await save3(b);T('runner, 2 groups: Setup → 3 teams keeps the groups (third team empty)',await teams(b)==='Amy+Ben+Cal | Dan+Eve+Fay | ',await teams(b));
    T('runner Setup/refresh: no page errors',w.errors.length===0,w.errors.join(' | ').slice(0,300));await w.close();}
  // ---------- Sentence Builder: a second correct word order is right (2026-12-16 class, OD4 U5: one team was stuck for 10 minutes) ----------
  {const {w,host,studs}=await setup([['Amy'],['Ben']]);
    const fs=require('fs'),path=require('path');const bank=new Set();for(const l of ['OD1','OD2','OD3','OD4','OD5','MOONB','MOONA'])fs.readFileSync(path.join(__dirname,'..','..','bank',l+'.txt'),'utf8').split(/\r?\n/).forEach(x=>{const p=x.split('|').map(y=>y.trim());if((p[0]==='G'||p[0]==='B')&&p[1])bank.add(p[1]);});
    const alts=await host.evaluate(()=>ALT_ORDERS);const key=t=>t.split(/\s+/).sort().join(' ');
    const bad=Object.entries(alts).flatMap(([k,a])=>[...(bank.has(k)?[]:['not in the bank: '+k]),...a.filter(x=>key(x)!==key(k)||x===k)]);
    T('word orders: every other order uses the same tiles as a bank sentence',Object.keys(alts).length>0&&!bad.length,bad.join(' | ').slice(0,200));
    await useUnit(host,'OD4',5);await host.evaluate(()=>{S.lt=null;ltStart('grammar');});await sleep(300);
    const MAIN='My parents are having dinner at a French restaurant tomorrow.';const at=await host.evaluate(m=>ltUnit().grammar.indexOf(m),MAIN);
    const build=async(s,text)=>{await s.evaluate(async({text,at})=>{const sl=ms=>new Promise(r=>setTimeout(r,ms));ST.lt.i=at;ST.lt.placed=[];ST.qKey='';sRender();await sl(60);
        for(const c of text.split(' ')){const b=[...document.querySelectorAll('[data-sact="lt-place"]')].find(x=>x.textContent===c);b.click();await sl(20);}document.querySelector('[data-sact="lt-check"]').click();},{text,at});await sleep(300);};
    const done=i=>host.evaluate(({i,at})=>{const pr=ltProg(Object.keys(S.players)[i]);return pr.done[at]||0;},{i,at});
    await build(studs[0],'My parents are having a French dinner at restaurant tomorrow.');T('word orders: a wrong order is still wrong',await done(0)===0);
    await build(studs[0],'My French parents are having dinner at a restaurant tomorrow.');T('word orders: "My French parents … a restaurant" is wrong (it changes the meaning; teacher 2026-12-21)',await done(0)===0);
    await build(studs[1],MAIN);T('word orders: the sentence in the bank is still right',await done(1)===2,String(await done(1)));
    /* teacher 2026-12-21: only orders that keep the meaning count; the removed ones (adjective on another noun, swapped people / actions / numbers) are wrong */
    const REMOVED=[["They didn't watch the news on TV.", "They didn't watch news on the TV."], ["I was walking to the circus when I met a funny clown.", "I was walking to a circus when I met the funny clown."], ["I was running in the park when I saw a beautiful blue bird.", "I was running in a park when I saw the beautiful blue bird."], ["I was walking in the park when I saw a snake.", "I was walking in a park when I saw the snake."], ["It will be 12:00 at night there.", "It will be night at 12:00 there."], ["People have cleared the forests to grow crops.", "People have cleared forests to grow the crops."], ["High in a tree is a big nest.", "High in a big tree is a nest."], ["Some crabs make their homes in old seashells.", "Some old crabs make their homes in seashells."], ["Alma bought five cookies and her friends ate three.", "Alma ate five cookies and her friends bought three."], ["Is there a bicycle in front of the red bin?", "Is there a red bicycle in front of the bin?"], ["There's a bicycle next to the green bin.", "There's a green bicycle next to the bin."], ["Is the juiciest grass on East Mountain?", "Is the grass juiciest on East Mountain?"], ["Maki folded a red square and made a crane.", "Maki folded a square and made a red crane."], ["Maki folded a red square and made a crane.", "Maki made a red square and folded a crane."], ["Maki folded a red square and made a crane.", "Maki made a square and folded a red crane."], ["Children often get money in red paper envelopes.", "Children often get paper money in red envelopes."], ["When another city has good services, people want to move there.", "When another city has services, good people want to move there."], ["The bus driver was honking his horn.", "The driver was honking his bus horn."], ["I was walking to the circus when I met a funny clown.", "I was walking to the funny circus when I met a clown."], ["I was walking to the circus when I met a funny clown.", "I was walking to a funny circus when I met the clown."], ["I was running in the park when I saw a beautiful blue bird.", "I was running in the beautiful park when I saw a blue bird."], ["I was running in the park when I saw a beautiful blue bird.", "I was running in a beautiful park when I saw the blue bird."], ["In four hours, it will be two o'clock.", "In two hours, it will be four o'clock."], ["We may find other sources of green energy.", "We may find other green sources of energy."], ["The conductor holds a thin white baton.", "The thin conductor holds a white baton."], ["I have a bottle of fresh, cold milk.", "I have a fresh, cold bottle of milk."], ["I think scientists will find new solar systems in our galaxy.", "I think new scientists will find solar systems in our galaxy."], ["No two clay soldiers in the army are alike.", "No two soldiers in the clay army are alike."], ["All the students promised to study hard for the history test.", "All the history students promised to study hard for the test."], ["The museum staff finished cleaning the dinosaur bones.", "The staff finished cleaning the museum dinosaur bones."], ["The museum staff finished cleaning the dinosaur bones.", "The staff finished cleaning the dinosaur museum bones."], ["The museum staff finished cleaning the dinosaur bones.", "The dinosaur museum staff finished cleaning the bones."], ["My parents are having dinner at a French restaurant tomorrow.", "My French parents are having dinner at a restaurant tomorrow."], ["My parents are having dinner at a French restaurant tomorrow.", "My parents are having French dinner at a restaurant tomorrow."], ["The art teacher helps everyone with their drawings.", "The teacher helps everyone with their art drawings."], ["Theo likes the contrast of black lines and pale blue sky.", "Theo likes the contrast of pale blue lines and black sky."], ["Theo likes the contrast of black lines and pale blue sky.", "Theo likes the pale contrast of black lines and blue sky."], ["A poisonous snake can push venom through its fangs.", "A snake can push poisonous venom through its fangs."], ["A poisonous snake can push venom through its fangs.", "A snake can push venom through its poisonous fangs."], ["Last year, a big party was organized in my town.", "Last year, a party was organized in my big town."], ["The stone stairs were carved into the mountain.", "The stairs were carved into the stone mountain."], ["A terrifying man with huge muscles opened the door.", "A huge man with terrifying muscles opened the door."], ["The little boy greedily ate all the grapes.", "The boy greedily ate all the little grapes."]];
    const still=await host.evaluate(R=>R.filter(([k,a])=>orderOk(a,k)||orderOk(a,k,norm)),REMOVED);
    T('word orders: the 43 orders that change the meaning are wrong',!still.length,still.map(x=>x[1]).join(' | ').slice(0,200));
    const KEPT=[["If ice gets warm, it melts.","If it gets warm, ice melts."],["I'm going to buy a new pair of shoes.","I'm going to buy a pair of new shoes."],["Walk down this street and through the park.","Walk down the street and through this park."],["I don't like getting my hands dirty.","I don't like my hands getting dirty."]];
    const notOk=await host.evaluate(K=>K.filter(([k,a])=>!orderOk(a,k)),KEPT);
    T('word orders: the 4 orders the teacher kept on 2026-12-21 are right',!notOk.length,notOk.map(x=>x[1]).join(' | '));
    const camp=await host.evaluate(()=>{const k1='My rover can pick up rocks. Go forward. Stop!',k2='It needs water, sun, soil and air.';
      return {ok:[orderOk('Go forward. Stop! My rover can pick up rocks.',k1),orderOk('It needs sun, water, soil and air.',k2)],
        bad:[orderOk('Stop! Go forward. My rover can pick up rocks.',k1),orderOk('My rover can pick up rocks. Stop! Go forward.',k1),orderOk('It needs water, soil sun, and air.',k2),orderOk('It needs soil and air. water, sun,',k2)]};});
    T('word orders: Moon B 2/1 and 2/2 accept the second order, other orders stay wrong',camp.ok.every(Boolean)&&!camp.bad.some(Boolean),JSON.stringify(camp));
    await useUnit(host,'OD3',13);await host.evaluate(()=>{S.lt=null;ltStart('grammar');});await sleep(300);
    {const H2='Harry likes the seesaw and Jay does, too.';const at2=await host.evaluate(m=>ltUnit().grammar.indexOf(m),H2);
      await studs[0].evaluate(async({text,at})=>{const sl=ms=>new Promise(r=>setTimeout(r,ms));ST.lt.i=at;ST.lt.placed=[];ST.qKey='';sRender();await sl(60);
        for(const c of text.split(' ')){const b=[...document.querySelectorAll('[data-sact="lt-place"]')].find(x=>x.textContent===c);b.click();await sl(20);}document.querySelector('[data-sact="lt-check"]').click();},{text:'Jay likes the seesaw and Harry does, too.',at:at2});await sleep(300);
      T('word orders: a same-meaning order ("Jay likes the seesaw and Harry does, too.") is right',at2>=0&&await host.evaluate(({at})=>{const pr=ltProg(Object.keys(S.players)[0]);return pr.done[at]||0;},{at:at2})>0);}
    T('word orders: no page errors',w.errors.length===0,w.errors.join(' | ').slice(0,300));await w.close();}
  // ---------- winter camp levels (2026-12-17: bank/MOONB.txt beginner, MOONA.txt advanced; one unit = one camp day, only Question Cards + battle) ----------
  {const {w,host,studs}=await setup([['Amy'],['Ben']]);
    await host.waitForFunction(()=>OD_BANK.MOONB&&OD_BANK.MOONA,null,{timeout:10000}).catch(()=>{});
    await host.click('[data-act="bank"]');await sleep(150);
    const row=await host.evaluate(()=>{const r=[...document.querySelectorAll('.lvrow')].find(x=>/Winter Camp/.test(x.textContent));return r?[...r.querySelectorAll('[data-act="bk-level"]')].map(b=>b.dataset.k+'='+b.textContent.trim()).join(' '):'';});
    T('camp: the 📚 picker has a Winter Camp row with Moon B and Moon A',row==='MOONB=Moon B MOONA=Moon A',row);
    await host.click('[data-act="m-close"]');await sleep(100);
    await useUnit(host,'MOONB',3);
    const b=await host.evaluate(()=>({hdr:document.querySelector('[data-act="bank"]').textContent.trim(),lt:document.querySelectorAll('[data-act="lt-cat"]').length,ltH:[...document.querySelectorAll('h2')].some(h=>/Learning Time activities/.test(h.textContent)),
      q:gatherQs().length,cue:gatherQs().filter(x=>x.kind==='G'&&x.hint).length,bt:battleQs().length,easy:typeEasy(),rush:rushItemsFor('MOONB',[3]).items.length,rushBtn:!!document.querySelector('[data-act="rush-start"]'),card:!!document.querySelector('[data-act="card"]')}));
    T('camp: Moon B U3 loads its Question Cards and battle lines',b.q===12&&b.cue===4&&b.bt===8,JSON.stringify(b));
    T('camp: the header names the level "Moon B"',b.hdr==='📚 Moon B U3',b.hdr);
    T('camp: no empty Learning Time buttons (panel hidden, Question Card and Practice Rush stay)',b.lt===0&&!b.ltH&&b.card&&b.rushBtn&&b.rush>0,JSON.stringify(b));
    T('camp: Auto typing is easy for Moon B',b.easy===true);
    // 2026-12-22: the projector card and the join screen still described the old rules ("+1 🪙 + item", "Buy gear", gear icons)
    await host.evaluate(()=>{S.mode='fight';changed();});
    const ic=await host.evaluate(()=>[...document.querySelectorAll('#infocard .rules span')].map(x=>x.textContent).join(' | '));
    T('camp: the projector info card shows the Classic Battle rules (✓ +2, ⭐ +3, bigger home, shield; no item or gear)',ic===`✓ Correct answer +${await host.evaluate(()=>CORRECT_COINS)} 🪙 | ⭐ Great job +${await host.evaluate(()=>GREAT_COINS)} 🪙 | 🏠 Buy a bigger home | 🛡️ Buy a shield for the battle`&&/\+3 🪙/.test(ic)&&!/item|gear|habitat/i.test(ic),ic);
    await host.click('[data-act="rush-start"]');await sleep(1200);
    const tab=await studs[0].evaluate(()=>document.body.innerText.includes('Practice Rush'));
    T('camp: Practice Rush reaches the tablets',tab);
    await host.evaluate(()=>rushEnd());await sleep(300);await host.evaluate(()=>{H.rushView=null;$('#modal-root').innerHTML='';changed();});
    await useUnit(host,'MOONA',3);
    const a=await host.evaluate(()=>({q:gatherQs().length,bt:battleQs().length,easy:typeEasy(),t:easeQ({type:'T',text:'Which flew farther?',model:'Artemis II flew farther than Apollo 13.'}).type,hdr:document.querySelector('[data-act="bank"]').textContent.trim()}));
    T('camp: Moon A U3 loads, students type (no easy mode)',a.q===13&&a.bt===7&&a.easy===false&&a.t==='T'&&a.hdr==='📚 Moon A U3',JSON.stringify(a));
    T('camp: no page errors',w.errors.length===0,w.errors.join(' | ').slice(0,300));await w.close();}
  // ---------- heartbeat: a data channel dies without a 'close' event (2026-12-15: the tablet froze until a reload; the teacher saw it online) ----------
  {const {w,host,studs}=await setup([['Amy'],['Ben'],['Cal']]);const t0=Date.now();
    /* Cal only watches: he never sends anything while the teacher's screen keeps changing (state every 3 s) — he must never be shown offline (GM review 2026-12-15) */
    const cnC=await studs[2].evaluate(()=>ST.conn.cn);
    await host.evaluate(()=>{window.__rec=[];setInterval(()=>changed(),3000);setInterval(()=>__rec.push(S.players.p3.online===true&&hasTablet('p3')),1000);});
    const cnA=await studs[0].evaluate(()=>ST.conn.cn);
    await studs[0].evaluate(cn=>{window.__cutCn={[cn]:true};},cnA);/* Amy: only her channel is dead */
    await studs[1].evaluate(()=>{window.__cutAll=true;});/* Ben: the whole network is gone */
    const okA=await studs[0].waitForFunction(cn=>ST.conn&&ST.conn.open&&ST.conn.cn!==cn&&ST.me==='p1'&&ST.s&&Date.now()-ST.lastState<5000,cnA,{timeout:45000}).then(()=>true).catch(()=>false);
    T('heartbeat: a tablet whose channel died silently reconnects by itself',okA,Math.round((Date.now()-t0)/1000)+'s');
    await host.evaluate(()=>giveCoins('p1',5));await sleep(200);await send(studs[0],{t:'buy',item:'block'});await sleep(400);
    T('heartbeat: the tablet works normally after the reconnect',await host.evaluate(()=>S.players.p1.blk===1&&S.players.p1.online===true));
    const offB=await host.waitForFunction(()=>S.players.p2.online===false,null,{timeout:60000}).then(()=>true).catch(()=>false);
    T('heartbeat: the teacher sees a silent tablet as offline within a minute',offB,Math.round((Date.now()-t0)/1000)+'s');
    T('heartbeat: the live tablet stays online',await host.evaluate(()=>S.players.p1.online===true&&hasTablet('p1')&&!hasTablet('p2')));
    await studs[1].evaluate(()=>{window.__cutAll=false;});
    const backB=await host.waitForFunction(()=>S.players.p2.online===true,null,{timeout:30000}).then(()=>true).catch(()=>false);
    T('heartbeat: when the network returns the tablet comes back without a reload',backB&&await studs[1].evaluate(()=>ST.me==='p2'&&ST.s&&ST.view!=='join'&&ST.view!=='conn'));
    while(Date.now()-t0<72000)await sleep(500);
    const rec=await host.evaluate(()=>__rec);
    T('heartbeat: a quiet tablet that only receives state is never shown offline (70 s)',rec.length>=60&&rec.every(Boolean),rec.filter(x=>!x).length+' offline samples of '+rec.length);
    T('heartbeat: the quiet tablet did not reconnect',await studs[2].evaluate(cn=>ST.conn&&ST.conn.open&&ST.conn.cn===cn&&ST.status!=='Connection lost. Reconnecting…',cnC));
    T('heartbeat: no page errors',w.errors.length===0,w.errors.join(' | ').slice(0,300));await w.close();}
  const bad=res.filter(r=>!r[1]);console.log(`\n${res.length-bad.length}/${res.length} passed`);process.exit(bad.length?1:0);
})().catch(e=>{console.error('SCRIPT FAIL',e);process.exit(2);});
