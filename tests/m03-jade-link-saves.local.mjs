// Only generated v1/v2 records held in a Map. No browser storage, fixtures
// from a real player, timing overrides or changes to the .25 m gate.
import assert from 'node:assert/strict';
import {m,url,sha,V} from './m03-jade-link-host.local.mjs';
const {SLOT,OLD,ORIGINAL,RESTORE,copyPrefix:prefix}=m;
const target=prefix+SLOT;
const seed=position=>({...m.migrate({open:[0,1,6],found:[2,10]}),position});
const encoded=position=>JSON.stringify(seed(position));
function box(position,mutate=()=>{}){
  const db=new Map([[SLOT,encoded(position)],[OLD,JSON.stringify({open:[0,1,6],found:[2,10]})],
    [ORIGINAL,'synthetic-v1'],[RESTORE,'synthetic-preimport'],
    ['windstars.u01-g-copy-v2.'+SLOT,'other-copy'],['windstars.m02-dual.'+SLOT,'other-rail'],
    ['windstars.studio.trial.2','synthetic-editor']]);
  mutate(db);
  const audit=()=>sha(JSON.stringify([...db].filter(([k])=>!k.startsWith(prefix))));
  const before=audit(),writes=[];
  const store={get length(){return db.size},key:i=>[...db.keys()][i]??null,getItem:k=>db.get(k)??null,
    setItem(k,v){assert([target,prefix+OLD].includes(k));writes.push(k);db.set(k,v)},
    clear(){throw Error('unexpected clear')}, removeItem(){throw Error('unexpected remove')}};
  return {db,store,audit,before,writes};
}
const unchanged=b=>assert.equal(b.audit(),b.before);
const err=(fn,why)=>{
  let error;try{fn()}catch(e){error=e}
  assert(error instanceof Error&&error.message.includes('存档保护')&&error.message.includes(why),String(error));
  return error.message;
};
export function start(world,game,position){
  const b=box(position),copy=m.prepareV2Copy(b.store,url);
  assert.equal(b.db.has(target),false);
  const p=world.restore(copy.book.data.position);
  assert(p&&!m.pool(p));game.warp(p.x,p.y,p.z,-position.yaw);
  const live=world.locate(game.p,position.yaw);
  copy.confirm(true,[],live);unchanged(b);
  assert.equal(b.db.get(target),b.db.get(SLOT));
  return {position,live,restored:p.toArray(),protectedSHA256:b.before,writes:b.writes};
}
export function regress(world,locations){
  assert.equal(prefix,'windstars.u01-g-m02-unified-copy-v2.');
  const restored=[],refused=[];
  for(const {name,location} of locations){
    const b=box(location),copy=m.prepareV2Copy(b.store,url);
    const p=world.restore(copy.book.data.position);assert(p,name);
    const actual=world.locate(p,location.yaw);
    assert.equal(actual.layer,location.layer);assert.equal(actual.region,location.region);
    const drift=new V(...actual.xyz).distanceTo(new V(...location.xyz));
    assert(drift<=.25);assert.equal(b.writes.length,0);
    copy.confirm(true,[],actual);
    assert.equal(b.db.get(target),encoded(location));assert.equal(copy.book.persist(),true);
    unchanged(b);
    restored.push({name,location,restoredXYZ:p.toArray(),surfaceDeltaM:drift,protectedSHA256:b.before,writes:b.writes});
  }
  const home=locations[0].location,cave=locations.at(-1).location;
  assert.equal(home.layer,'L0');assert.equal(cave.layer,'L-1');
  const wrong={...cave,layer:'L0'},unknown={...cave,region:'windstars.base.network.nonexistent'};
  const missing={...cave,xyz:[cave.xyz[0],cave.xyz[1]+2,cave.xyz[2]]};
  for(const q of [wrong,unknown,missing])assert.equal(world.restore(q),null);
  function reject(name,reason,opt={}){
    const b=box(opt.at??cave,opt.edit),all=new Map(b.db);
    const error=err(()=>{
      const c=m.prepareV2Copy(b.store,opt.href??url);
      if(opt.race){opt.race(b.db);all.clear();for(const [k,v] of b.db)all.set(k,v)}
      c.confirm(opt.writable??true,opt.packs??[],'live' in opt?opt.live:cave);
    },reason);
    assert.deepEqual(b.db,all);assert.equal(b.writes.length,0);
    if(!opt.race)unchanged(b);
    refused.push({name,error,writes:0});
  }
  reject('wrong-origin','仅允许离线候选入口',{href:url+'?unexpected'});
  reject('only-legacy','只有旧版',{edit:d=>d.delete(SLOT)});
  reject('partial-copy','候选槽记录不完整',{edit:d=>d.set(prefix+OLD,'partial')});
  reject('unknown-field','不能无损读取',{edit:d=>d.set(SLOT,JSON.stringify({...seed(cave),unknown:1}))});
  reject('invalid-seed','格式或内容无效',{edit:d=>{const q=seed(cave);q.clock.seed=-1;d.set(SLOT,JSON.stringify(q))}});
  reject('pack-required','依赖尚未迁移',{edit:d=>d.set(SLOT,JSON.stringify({...seed(cave),enabled:['synthetic@1.0.0']}))});
  reject('wrong-layer','落脚点与旧进度不一致',{at:wrong,live:null});
  reject('wrong-region','落脚点与旧进度不一致',{at:unknown,live:null});
  reject('midair','落脚点与旧进度不一致',{at:missing,live:null});
  reject('fallback-at-bank','落脚点与旧进度不一致',{live:home});
  reject('over-25cm','落脚点与旧进度不一致',{live:{...cave,xyz:cave.xyz.map((v,i)=>i?v:v+.25001)}});
  reject('read-only','存储不可写',{writable:false});
  reject('changed-live-packs','扩展包与存档不匹配',{packs:['synthetic@1.0.0']});
  reject('changed-original','加载期间进度已变更',{race:d=>d.set(SLOT,encoded(home))});
  reject('changed-candidate','加载期间进度已变更',{edit:d=>d.set(target,encoded(cave)),race:d=>d.set(target,encoded(home))});
  const winner=box(home,d=>d.set(target,encoded(cave)));
  const existing=m.prepareV2Copy(winner.store,url);assert.deepEqual(existing.book.data.position,cave);
  existing.confirm(true,[],cave);unchanged(winner);assert.equal(winner.writes.length,0);
  winner.db.set(target,encoded(home));assert(!existing.book.persist());
  assert(!existing.book.writable);assert.equal(winner.db.get(target),encoded(home));
  assert.equal(winner.writes.length,0);unchanged(winner);
  return {scope:'synthetic, memory only; exact WorldCore restore and prepareV2Copy guard',protectedKeys:7,restored,refused,
    existingWins:true,latePersistRefused:true,liveWrites:0,automaticSaveAndBrowserLifecycle:'NOT RUN'};
}
