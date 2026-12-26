// Accept an existing export only through the game's own decoder. Keep data in RAM.
import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
export async function legacyRestore({mod,phys,world,game},file,at=game.p){
  const {SLOT,OLD,ORIGINAL,RESTORE,decodeSave,migrate,legacyView}=await mod("core/save");
  const {prepareV2Copy,copyPrefix}=await mod("core/u01-v2-copy");
  const raw=file?read(file,"utf8"):null;
  const state=raw?await decodeSave(raw):migrate({open:[0,1],found:[0,2]});
  if(!raw)state.position=world.locate(at,0);
  assert.equal(state.worldId,"windstars");
  assert.equal(state.saveSchemaVersion,2);assert(!state.enabled.length);
  const payload=raw?JSON.parse(raw).payload:JSON.stringify(state);
  assert.equal(typeof payload,"string");assert(JSON.stringify(state).length>0);
  const entries=new Map([[SLOT,payload],[OLD,JSON.stringify(legacyView(state))],
    [ORIGINAL,"preserve-pre2"],[RESTORE,"preserve-import"],
    ["windstars.u01-g-copy-v2."+SLOT,"preserve-u01"],["windstars.m02-through."+SLOT,"preserve-rail"]]);
  const before=[...entries],writes=[];
  const store={get length(){return entries.size},key:i=>[...entries.keys()][i]??null,getItem:k=>entries.get(k)??null,
    setItem(k,v){assert(k.startsWith(copyPrefix));writes.push(k);entries.set(k,v)},
    removeItem(){throw Error("unexpected delete")},clear(){throw Error("unexpected clear")}};
  assert.equal(copyPrefix,"windstars.u01-g-m02-unified-copy-v2.");
  const originalPosition=game.p.clone();
  function load(){
    const copy=prepareV2Copy(store,location.href);
    const saved=copy.book.data.position;assert(saved);
    const landing=world.restore(saved);assert(landing,"original location rejected");
    const loaded=world.locate(landing,saved.yaw);
    assert.equal(loaded.layer,saved.layer);assert.equal(loaded.region,saved.region);
    const error=Math.hypot(...loaded.xyz.map((v,i)=>v-saved.xyz[i]));
    assert(error<=.25&&phys.canStand(landing),"standing position rejected");
    copy.confirm(true,[],loaded);
    return {book:copy.book,error,landing};
  }
  const first=load();
  assert.deepEqual(first.book.data,state);
  const target=world.locate(at,0);
  first.book.data.position=target;assert(first.book.persist());
  const checkpoint=writes.length,reload=load();
  assert.deepEqual(reload.book.data.position,target);
  assert.deepEqual(reload.book.data,{...state,position:target});
  assert.equal(writes.length,checkpoint);
  const exported=await reload.book.export();
  assert.deepEqual(await decodeSave(exported),reload.book.data);
  for(const [key,v] of before)assert.equal(entries.get(key),v);
  assert(game.p.equals(originalPosition));
  if(raw)assert.equal(read(file,"utf8"),raw);
  phys.stream(game.p);
  return {status:"PASS",input:raw?"existing v2 export (read only)":"synthetic v2",scope:"decodeSave, prepareV2Copy, WorldCore.restore/locate and temporary Storage only. Actor not relocated.",
    v2Layer:state.position.layer,originalPoseErrorM:first.error,roundTripErrorM:reload.error,
    preservedKeys:before.length,candidateWrites:writes.length,reloadWrites:writes.length-checkpoint,
    checkedExport:true,sourceBytesUnchanged:raw?true:null};
}
