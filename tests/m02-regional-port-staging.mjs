// Stages actual authored route bytes, never mounts scenery or grants movement.
// Historical control: node tests/m02-regional-port-staging.mjs
// Planned donor: provide ordered registration manifests, newest owning the new link.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createServer} from 'vite';
const paths=process.argv.slice(2);
if(!paths.length) paths.push(...['mirror-lake','north-ring'].map(x=>'studio/examples/m02/'+x+'.route.json'));
assert(paths.length>=2);
const inputs=paths.map(path=>{
  const bytes=readFileSync(path),json=JSON.parse(bytes);
  return {spec:json.map??json,sha:createHash('sha256').update(bytes).digest('hex')};
});
const specs=inputs.map(x=>x.spec),snapshot=JSON.stringify(specs),incoming=specs.at(-1);
assert(incoming.links.length===1,'a single measured join is required');
const vite=await createServer({configFile:false,appType:'custom',logLevel:'error',
  server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]}});
try{
  const {emptyRailRegions,railRegistry,railBoundarySuccessors}=await vite.ssrLoadModule('/src/cartography/rail-region.ts');
  const registry=railRegistry(await emptyRailRegions('world'));
  for(const base of specs.slice(0,-1)) await registry.register(base,registry.read().fingerprint);
  const base=registry.read(),wrong=structuredClone(incoming);
  const priorPin=wrong.links[0].from.regionId===incoming.id?wrong.links[0].to:wrong.links[0].from;
  priorPin.fingerprint='0'.repeat(64);
  await assert.rejects(registry.register(wrong,base.fingerprint),/版本不匹配/);
  assert.equal(registry.read(),base);
  await assert.rejects(registry.register(incoming,'0'.repeat(64)),/快照已过期/);
  const stage=await registry.register(incoming,base.fingerprint);
  const conn=stage.links.find(l=>l.id===incoming.links[0].id);
  assert(conn && stage.links.length===base.links.length+1);
  assert(base.regions.every((r,i)=>stage.regions[i]===r));
  assert(base.links.every((l,i)=>stage.links[i]===l));
  const ask=(gate)=>railBoundarySuccessors(stage,conn.from.regionId,conn.from.runId,gate);
  const gate={indexFingerprint:stage.fingerprint,indexGeneration:stage.generation,regionReady:()=>true,
    permitsBoundary:l=>l===conn}; // synthetic readiness only, not a live ticket
  for(const negative of [undefined,{...gate,indexGeneration:base.generation},
    {...gate,indexFingerprint:base.fingerprint},{...gate,regionReady:r=>r!==conn.to.regionId},
    {...gate,permitsBoundary:()=>false},{...gate,permitsBoundary:()=>{throw Error('physical sample lost');}}])
    assert(!ask(negative).includes(conn));
  assert(ask(gate).includes(conn));
  assert(!railBoundarySuccessors(stage,conn.to.regionId,conn.to.runId,gate).includes(conn),'no implicit reverse grant');
  await assert.rejects(registry.register(incoming,stage.fingerprint),/已存在/);
  const rolled=await registry.remove(incoming.id,stage.fingerprint);
  assert.deepEqual(rolled.regions,base.regions);
  assert.deepEqual(rolled.links,base.links);
  assert(rolled.generation>stage.generation);
  assert.equal(JSON.stringify(specs),snapshot);
  console.log(JSON.stringify({status:'PASS_L1_STAGING_ONLY',inputs:inputs.map(x=>[x.spec.id,x.sha]),
    connection:conn.id,gapM:conn.gapM,tangentDot:conn.tangentDot,
    stages:['stale pin and snapshot rejected','no default/reverse/unavailable/fault grant',
      'mock positive','duplicate rejection','rollback preserves old contents and invalidates grants'],
    productionMovement:'NOT RUN',android:'NOT RUN'}));
}finally{await vite.close();}
