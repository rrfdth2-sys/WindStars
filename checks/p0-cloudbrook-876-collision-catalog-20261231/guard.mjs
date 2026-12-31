// Private Float32 boxes only. Distinguish exterior support from overlaps starting inside.
// This tests guard behavior, not vehicle authorization or player progression.
import {geometryDecision} from './inner.mjs'
import {createRequire} from 'node:module'
import {readFileSync as read,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {join,resolve} from 'node:path'
const [input,deps,dest]=process.argv.slice(2)
const req=createRequire(join(resolve(deps),'package.json'))
const ts=req('typescript'),R=(await import(req.resolve('@dimforge/rapier3d-compat/rapier.es.js'))).default,T=req('three')
await R.init();assert.equal(R.version(),'0.17.3')
const js=ts.transpileModule('export '+geometryDecision,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
const {innerFittings876:decide}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
const raw=JSON.parse(read(join(input,'items.json'))).filter(d=>d.loc.endsWith('p0-playable-forge.ts:35')&&d.meta[0]==='solidTrack'&&[0x3e5155,0x948b70].includes(d.meta[1][1])).sort((a,b)=>a.id-b.id)
const parts=()=>raw.map(d=>({id:'test-edge',kind:'tie',color:d.meta[1][1],size:d.meta[1][1]===0x3e5155?[.17,.028,.22]:[.036,.026,.036],
 position:new T.Vector3(...d.p),rotation:new T.Quaternion(...d.Q).normalize()}))
const edge=new Set(['test-edge']),P=parts(),drop=decide(P,edge)
assert.equal(drop.size,755)
const tests={}
for(const [k,fn] of Object.entries({
 incomplete:p=>p.pop(),unpaired:p=>p.splice(0,1),wrongPlate:p=>p[0].kind='bed',wrongSize:p=>p[1].size[1]=.030,
 foreign:p=>p[1].id='unlisted',raised:p=>p[1].position.y+=.02,turn:p=>p[2].rotation.x+=.005,
 invalid:p=>p[1].position.z=Infinity,moved:p=>p[1].position.x+=.3
})){
 const q=parts();fn(q);const n=decide(q,edge).size;assert.equal(n,0,k);tests[k]=n
}
const world=new R.World({x:0,y:0,z:0})
const cs=raw.map(d=>world.createCollider(R.ColliderDesc.cuboid(...d.half).setTranslation(...d.p).setRotation(new T.Quaternion(...d.Q))))
world.updateSceneQueries()
const probe=new R.Ball(.003),q=new T.Quaternion(),down=new T.Vector3(0,-1,0),up=new T.Vector3(0,1,0)
const counts={both:0,plateOnlyAfter:0,downwardPlate:0,continuedPlate:0,changedExterior:0}
for(let j=0;j<P.length;j++){
 if(!drop.has(P[j]))continue
 const c=cs[j],plate=cs[3*Math.floor(j/3)],pos=c.translation()
 const found=new Set()
 world.intersectionsWithShape(pos,q,probe,h=>{found.add(h);return true})
 if(found.has(c)&&found.has(plate))counts.both++
 const after=new Set()
 world.intersectionsWithShape(pos,q,probe,h=>{after.add(h);return true},undefined,undefined,c)
 if(!after.has(c)&&after.has(plate))counts.plateOnlyAfter++
 const ray=new R.Ray(P[j].position.clone().addScaledVector(up,.03),down)
 const a=world.castRayAndGetNormal(ray,.34,true)
 const b=world.castRayAndGetNormal(ray,.34,true,undefined,undefined,c)
 if(a?.collider===plate)counts.downwardPlate++
 if(b?.collider===plate)counts.continuedPlate++
 if(a?.collider!==b?.collider||a?.timeOfImpact!==b?.timeOfImpact)counts.changedExterior++
}
assert.equal(counts.both,755)
assert.equal(counts.plateOnlyAfter,755)
assert.equal(counts.changedExterior,0)
const result={shapes:world.colliders.len(),omitted:drop.size,invalidGroupsRetainedAll:tests,counts,note:'Local fitting array only. Normalized rotation for guard input. Original raw poses in Rapier. Single exclusion on each read. Multi-hit count changes for an interior start.'}
console.log(result);world.free()
writeFileSync(dest,JSON.stringify(result,null,1)+'\n',{flag:'wx'})
