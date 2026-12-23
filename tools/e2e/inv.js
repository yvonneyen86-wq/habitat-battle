// invariant checks on host + students
const badTxt=()=>{const t=document.body.innerText;const out=[];const m=t.match(/.{0,40}(\bundefined\b|\bNaN\b|\[object Object\]|[㐀-鿿]).{0,40}/g);if(m)out.push(...m.slice(0,4));return out;};
const hostInv=()=>{const out=[];const walk=(o,p)=>{if(typeof o==='number'){if(!isFinite(o))out.push('non-finite '+p);return;}if(o&&typeof o==='object'){if(p.split('.').length>7)return;for(const k in o){if(k==='qText'||k==='bText'||k==='ltUnits')continue;walk(o[k],p+'.'+k);}}};walk(S,'S');
  Object.values(S.players).forEach(p=>{const mx=[0,10,15,20][p.lv]||0;if(!(p.coins>=0)||p.coins%1)out.push(p.name+' coins '+p.coins);if(!(p.hp>=0&&p.hp<=mx))out.push(p.name+' hp '+p.hp+'/'+mx+' lv '+p.lv);if(!(p.armor>=0&&p.armor<=SHIELD_MAX))out.push(p.name+' armor '+p.armor);['atk','def','heal'].forEach(k=>{if(!(p.inv[k]>=0&&p.inv[k]<=5))out.push(p.name+' inv.'+k+' '+p.inv[k]);});if(p.down&&p.hp>0&&S.phase==='battle')out.push(p.name+' down with hp '+p.hp);});
  if(S.battle&&S.battle.mode==='build')S.battle.base.forEach((x,i)=>{if(!(x.n>=0&&x.n<=x.goal)&&x.goal)out.push('base '+i+' '+x.n+'/'+x.goal);if(x.goal&&x.n>=x.goal&&!x.done)out.push('base '+i+' full but not done');if(x.done&&x.n<x.goal)out.push('base '+i+' done but not full');
    /* three stages: never above Level 3 before the Final, never below a level that was reached (the size changes only when a player joins or leaves) */
    if(S.battle.fin&&x.goal){if(S.battle.fin.st==='pre'&&x.n>capOf(x,S.battle.fin))out.push('base '+i+' above Level 3 before the Final');if(x.n<floorOf(x)&&!x.done&&S.phase==='battle')out.push('base '+i+' below its locked level '+x.n+'/'+floorOf(x));}});
  Object.values(S.players).forEach(p=>{if(!((p.blk||0)>=0&&(p.blk||0)<=BLOCK_MAX))out.push(p.name+' blk '+p.blk);});
  return out;};
async function check(label,host,studs,errs,seen){
  const push=(x)=>{if(!seen.has(x)){seen.add(x);console.log('!! '+label+' :: '+x);}};
  for(const pg of [host,...studs]){if(pg.isClosed())continue;try{(await pg.evaluate(badTxt)).forEach(x=>push(`[${pg._name}] TEXT ${JSON.stringify(x)}`));}catch(e){push(`[${pg._name}] eval fail ${e.message.slice(0,80)}`);}}
  try{(await host.evaluate(hostInv)).forEach(x=>push('INV '+x));}catch(e){push('hostInv fail '+e.message.slice(0,200));}
  while(errs.length){push(errs.shift());}
}
module.exports={check};
