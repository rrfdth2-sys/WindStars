// Rapier 0.17.3 alone. No owner adapter, controller or engine data.
import {readFileSync,writeFileSync}from'node:fs'
import{resolve}from'node:path'
import{pathToFileURL}from'node:url'
import{createHash}from'node:crypto'
import assert from'node:assert/strict'
const [modulePath,out]=process.argv.slice(2).map(x=>resolve(x))
const hash=createHash('sha256').update(readFileSync(modulePath)).digest('hex')
assert.equal(hash,'e0f7783dae9d3d175ec62c0cafdad84261d8c64c5f7da6ae5b24e858cf9ab759')
const R=(await import(pathToFileURL(modulePath))).default
await R.init()
assert.equal(R.version(),'0.17.3')
const w=new R.World({x:0,y:0,z:0}),c=w.createCollider(R.ColliderDesc.cuboid(1,.06,1))
const raw=w.colliders.raw,r=new R.Ray({x:0,y:2,z:0},{x:0,y:-1,z:0})
const row=stage=>[stage,c.isEnabled(),w.castRay(r,4,true)?.collider===c,
 w.castRay(r,4,true,undefined,undefined,undefined,undefined,k=>k.isEnabled())?.collider===c,
 w.castShape(r.origin,{x:0,y:0,z:0,w:1},r.dir,new R.Ball(.2),0,4,true)?.collider===c,
 w.intersectionWithShape({x:0,y:0,z:0},{x:0,y:0,z:0,w:1},new R.Ball(.1))===c]
const rows=[]
w.updateSceneQueries();rows.push(row('indexed-live'))
raw.coSetEnabled(c.handle,false);rows.push(row('off-no-rebuild'))
w.updateSceneQueries();rows.push(row('rebuilt-off'))
raw.coSetEnabled(c.handle,true);rows.push(row('on-no-rebuild'))
w.updateSceneQueries();rows.push(row('reindexed-live'))
assert.deepEqual(rows.map(x=>x.slice(1).map(Number)),[[1,1,1,1,1],[0,1,0,1,1],[0,0,0,0,0],[1,0,0,0,0],[1,1,1,1,1]])
w.free()
const result={version:R.version(),hash,columns:['stage','enabled','ray','rayEnabledPredicate','ballSweep','ballIntersection'],rows}
writeFileSync(out,JSON.stringify(result,null,1)+'\n',{flag:'wx'})
console.log(JSON.stringify(result))
