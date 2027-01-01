// Reuse the real straight-run planner from the checked candidate. This file
// never writes to game sources. All additional obstacles live in test worlds.
import {createRequire} from 'node:module'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const [H,out]=process.argv.slice(2).map(x=>resolve(x)),src=join(H,'candidate/source')
const req=createRequire(join(src,'package.json')),ts=req('typescript'),T=req('three')
const sha=x=>createHash('sha256').update(x).digest('hex')
const lib=join(src,'node_modules/@dimforge/rapier3d-compat/rapier.es.js')
assert.equal(sha(read(lib)),'e0f7783dae9d3d175ec62c0cafdad84261d8c64c5f7da6ae5b24e858cf9ab759')
const R=(await import(pathToFileURL(lib))).default
await R.init();assert.equal(R.version(),'0.17.3')
const file=join(src,'src/cartography/m02-transfer-native-fixture.ts'),text=read(file,'utf8')
assert.equal(sha(text),'21853668f297232871b86e99320fbbcba962d2677b62dacd195295b5d607d2ac')
const config=ts.readConfigFile(join(src,'tsconfig.json'),ts.sys.readFile)
const {options}=ts.parseJsonConfigFileContent(config.config,ts.sys,src)
const p=ts.createProgram([file,join(src,'src/vite-env.d.ts')],{...options,noEmit:true})
const module=p.getSourceFile(file)
const codes=[...p.getSyntacticDiagnostics(module),...p.getSemanticDiagnostics(module)].map(x=>[x.code,ts.flattenDiagnosticMessageText(x.messageText,' ').slice(0,100)])
const V=T.Vector3,Q=T.Quaternion
const c=text.slice(text.indexOf('function straightBedPlan'),text.indexOf('function check('))
const plan=new Function('V',ts.transpileModule(c,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText+'\nreturn straightBedPlan')(V)
const make=()=>[0,.35,.70].map(x=>({kind:'bed',id:'edge',color:0x556470,size:[.356,.31,1.83],position:new V(x,0,0),rotation:new Q()}))
const cases={}
for(const [name,edit]of Object.entries({
 gap:p=>p[1].position.x+=.03,tilt:p=>p[0].rotation.setFromAxisAngle(new V(1,0,0),.02),bend:p=>p[1].rotation.setFromAxisAngle(new V(0,1,0),.002),
 raised:p=>p[1].position.y+=.02,shoulder:p=>p[1].position.z+=.01,mixed:p=>p[1].kind='steel',width:p=>p[1].size[2]+=.02,
 height:p=>p[1].size[1]+=.02,otherId:p=>p[1].id='other',otherMaterial:p=>p[1].color=1,reversed:p=>p.reverse(),broken:p=>p[1].size[0]=NaN,
 unknown:p=>p[1].position.x=NaN,tooLong:p=>{while(p.length<31){const a=make()[0];a.position.x=p.length*.35;p.push(a)}}
})){
 const v=make();edit(v);cases[name]=plan(v).size;assert.equal(cases[name],0,name)
}
const straight=make(),yes=plan(straight);assert.equal(yes.size,3)
assert(Math.abs(yes.get(straight[0]).size[0]-1.056)<1e-9&&yes.get(straight[1])===null&&yes.get(straight[2])===null)
const open=n=>JSON.parse(read(join(H,n)))
const members=open('route1/items.json').filter(x=>x.loc.endsWith('m02-transfer-native-fixture.ts:44')&&x.motion==='fixed')
assert.equal(members.length,1175)
const orig=open('A1/proof.json').parts,proxy=open('B/proof.json').parts
assert.equal(orig.length,276);assert.equal(proxy.length,14)
const flat=v=>JSON.stringify(v)
const replacement=new Map(orig.map(x=>[flat(x.p),x.k]))
function assemble(change){
 const w=new R.World({x:0,y:-9.81,z:0}),labels=new Map(),used=new Set()
 w.timestep=1/60
 for(const item of members){
  assert.equal(item.shape,'Cuboid');assert.deepEqual(item.tags,[4294967295,4294967295,15,0,0,0,0,.5,0,0,0])
  const k=change&&item.meta[0]==='bed'?replacement.get(flat(item.p)):undefined
  if(k!==undefined&&used.has(k))continue
  let {p,Q:q,half}=item
  if(k!==undefined){const next=proxy.find(x=>x.k===k);p=next.p;q=next.q;half=next.half;used.add(k)}
  const c=w.createCollider(R.ColliderDesc.cuboid(...half).setTranslation(...p).setRotation(new Q(...q)))
  labels.set(c.handle,item.meta.slice(0,2))
 }
 w.updateSceneQueries();assert.equal(w.colliders.len(),change?913:1175)
 return {w,labels}
}
const worlds=[assemble(false),assemble(true)],report={},evidence=[],roleChanges=[],sideCases=[]
let currentSide
const atHit=(v,h,shape)=>h&&[...v.labels.get(h.collider.handle),shape?h.time_of_impact:h.timeOfImpact]
function compare(name,f,shape=false){
 const results=worlds.map(x=>atHit(x,f(x),shape)),[a,b]=results
 const row=report[name]??={n:0,a:0,b:0,gained:0,lost:0,role:0,edge:0,maxDeltaM:0}
 row.n++;if(a)row.a++;if(b)row.b++
 if(a&&!b)row.lost++
 if(b&&!a)row.gained++
 if(a&&b){
  if(a[0]!==b[0]||a[1]!==b[1]){roleChanges.push([name,a[0],b[0],a[1]===b[1],a[2],b[2]]);if(name==="capsuleSide")sideCases.push({...currentSide,stop:a[2]})}
  row.role+=+(a[0]!==b[0]);row.edge+=+(a[1]!==b[1])
  row.maxDeltaM=Math.max(row.maxDeltaM,Math.abs(a[2]-b[2]))
 }
 evidence.push([name,a,b]);return results
}
const down={x:0,y:-1,z:0},rot={x:0,y:0,z:0,w:1},cap=new R.Capsule(.56,.30)
const vertical=(v,pt)=>v.w.castRayAndGetNormal(new R.Ray(pt,down),2,true)
const trial=[]
for(let k=0;k<14;k+=2){
 const row=orig.filter(x=>x.k===k),v=row[0],e=row.at(-1)
 assert(Math.abs(v.half[2]-.915)<.001)
 const dx=e.p[0]-v.p[0],dz=e.p[2]-v.p[2],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L
 const at=(s,d,h)=>({x:v.p[0]+s*ux-d*uz,y:v.p[1]+v.half[1]+h,z:v.p[2]+s*uz+d*ux})
 for(let j=1;j<row.length;j++){
  const s=(j-.5)*L/(row.length-1)
  for(const d of [0,-.53,.53,-.89,.89,-.985,.985]){
   compare('firstTop',v=>vertical(v,at(s,d,.75)))
   compare('capsuleDown',v=>v.w.castShape(at(s,d,1.48),rot,down,cap,.012,1.45,true),true)
  }
  for(const f of [-1,1]){
   const dir={x:uz*f,y:0,z:-ux*f}
   currentSide={pos:at(s,f*1.75,.12),dir}
   compare('cameraRoom',v=>v.w.castShape(at(s,f*1.75,-.11),rot,dir,new R.Ball(.14),.014,1.75,true),true)
   compare('sideSight',v=>v.w.castRayAndGetNormal(new R.Ray(at(s,f*1.75,-.11),dir),1.75,true))
   compare('capsuleSide',v=>v.w.castShape(at(s,f*1.75,.12),rot,dir,cap,.012,1.75,true),true)
  }
 }
 for(const v of worlds){
  const start=at(L*.5-1,0,1.38),dir={x:ux,y:0,z:uz}
  const cast=()=>v.w.castShape(start,rot,dir,cap,.012,2.65,true)
  const open=cast()
  const create=s=>v.w.createCollider(R.ColliderDesc.cuboid(.13,1.1,.13).setTranslation(...Object.values(at(L*.5+s,0,1.1))))
  const obs=create(.75);v.w.updateSceneQueries()
  const far=cast()
  obs.setTranslation(at(L*.5-.15,0,1.1));v.w.updateSceneQueries()
  const near=cast(),id=obs.handle
  v.w.removeCollider(obs,false);v.w.updateSceneQueries()
  const after=cast()
  trial.push([k,open?.time_of_impact??null,far?.time_of_impact??null,near?.time_of_impact??null,after?.time_of_impact??null,
    far?.collider.handle===id,near?.collider.handle===id])
 }
}
for(const item of members.filter(x=>x.meta[0]==='steel')){
 const [x,y,z]=item.p
 compare('runningHead',v=>v.w.castRayAndGetNormal(new R.Ray({x,y:y+.34,z},down),.5,true,undefined,undefined,undefined,undefined,c=>v.labels.get(c.handle)?.[0]==='steel'))
}
const preserved=trial.every(([,a,b,c,d,h,g])=>h&&g&&a===null&&d===null&&c>0&&b>c)
// At the distinct side labels test the controller's actual contact offset,
// step and slope decisions. No player teleports or game state in this test.
const bodyResponse=[],validity=[],sweep=[]
for(const {w} of worlds){
 const b=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased())
 const a=w.createCollider(R.ColliderDesc.capsule(.56,.30),b),k=w.createCharacterController(.012)
 k.enableSnapToGround(.31);k.enableAutostep(.32,.22,false);k.setMaxSlopeClimbAngle(.88)
 k.setMinSlopeSlideAngle(.92);k.setCharacterMass(49);k.setApplyImpulsesToDynamicBodies(true)
 const outcomes=[],starts=[]
 const walk=(pp,dir,n,kind)=>{
   b.setTranslation(pp,true);b.setNextKinematicTranslation(pp);w.propagateModifiedBodyPositionsToColliders();w.updateSceneQueries()
   const occupied=!!w.intersectionWithShape(pp,rot,cap,undefined,undefined,a)
   const feet=pp.y-.86
   const floor=w.castRay(new R.Ray(new V(pp.x,feet+.62,pp.z),down),1.3,true,undefined,undefined,a)
   const floorGap=Math.abs(.62-(floor?.timeOfImpact??1.3))
   const footProbe=new R.Capsule(.545,.289)
   const room=!w.intersectionWithShape(new V(pp.x,feet+.92,pp.z),rot,footProbe,undefined,undefined,a)
   const standingGate=floorGap<=.42&&room
   k.computeColliderMovement(a,{x:0,y:-.03,z:0})
   const stood=k.computedGrounded()
   const moves=[]
   let intersects=0
   for(let j=0;j<n;j++){
    b.setTranslation(pp,true);b.setNextKinematicTranslation(pp);w.propagateModifiedBodyPositionsToColliders();w.updateSceneQueries()
    k.computeColliderMovement(a,{x:.04*dir.x,y:-.012,z:.04*dir.z})
    const d=k.computedMovement()
    let wall=false
    for(let q=0;q<k.numComputedCollisions();q++){
      const hit=k.computedCollision(q)
      if(hit&&Math.abs(hit.normal1.y)<.56&&hit.witness1.y>pp.y-.86+.32)wall=true
    }
    pp.add(d)
    if(w.intersectionWithShape(pp,rot,cap,undefined,undefined,a))intersects++
    moves.push([...pp.toArray(),k.computedGrounded(),wall])
   }
   starts.push({kind,occupied,stood,intersects,standingGate,floorGap})
   outcomes.push(moves)
 }
 for(const {pos,dir,stop}of sideCases)for(const lift of [0,.752]){
   walk(new V(pos.x,pos.y+lift,pos.z).addScaledVector(dir,Math.max(0,stop-.045)),dir,4,lift?'raised':'low')
 }
 // Both directions along every straight path, with an actual top hit for the
 // capsule at every start. The geometry fixture has only the exchange statics.
 for(let j=0;j<14;j+=2){
  const row=orig.filter(v=>v.k===j),u=row[0],e=row.at(-1),v=new V(...u.p),q=new V(...e.p).sub(v),len=q.length()
  q.normalize()
  const side=new V(-q.z,0,q.x)
  for(const d of [-.8,0,.8])for(const sign of [1,-1]){
   const pp=v.clone().addScaledVector(q,sign===1?.2:len-.2).addScaledVector(side,d)
   const hit=w.castRayAndGetNormal(new R.Ray({...pp,y:pp.y+2},down),3,true,undefined,undefined,a)
   assert(hit)
   pp.y+=2-hit.timeOfImpact+.86+.014
   const dir=q.clone().multiplyScalar(sign),n=Math.floor((len-.4)/.04)
   if(!bodyResponse.length&&w.intersectionWithShape(pp,rot,cap,undefined,undefined,a)){
    const from=pp.clone();from.y+=2.5
    const clear=w.castShape(from,rot,down,cap,.014,3.35,true,undefined,undefined,a)
    assert(clear)
    from.y-=clear.time_of_impact
    sweep.push([from,dir,n])
   }
   walk(pp,dir,n,'along')
  }
 }
 // Repeat ONLY blocked initial casts at a common origin derived from
 // the stock full-size capsule sweep. All raw blocked starts are retained.
 for(const [at,dir,n]of sweep)walk(at.clone(),dir,n,'sweep')
 bodyResponse.push(outcomes)
 validity.push(starts)
}
const ctrl={locations:sideCases.length,paths:sideCases.length*2,steps:0,changedGround:0,changedWall:0,maxPosDeltaM:0,finalDeltaM:0}
for(let i=0;i<ctrl.paths;i++)for(let j=0;j<4;j++){
 const [x,y,z,g,b]=bodyResponse[0][i][j],[X,Y,Z,G,B]=bodyResponse[1][i][j],gap=Math.hypot(x-X,y-Y,z-Z)
 ctrl.maxPosDeltaM=Math.max(ctrl.maxPosDeltaM,gap)
 if(j===3)ctrl.finalDeltaM=Math.max(ctrl.finalDeltaM,gap)
 ctrl.changedGround+=+(g!==G);ctrl.changedWall+=+(b!==B);ctrl.steps++
}
console.log('side-controls',ctrl,roleChanges.map(r=>r.slice(1,3).join('/')))
for(const v of worlds)v.w.free()
const audit=bodyResponse[0].map((left,i)=>{
 const right=bodyResponse[1][i],a=validity[0][i],b=validity[1][i]
 let max=0,ground=0,wall=0
 for(let j=0;j<left.length;j++){
  const [x,y,z,g,w]=left[j],[X,Y,Z,G,W]=right[j]
  max=Math.max(max,Math.hypot(x-X,y-Y,z-Z))
  ground+=+(g!==G);wall+=+(w!==W)
 }
 const advance=path=>Math.hypot(path.at(-1)[0]-path[0][0],path.at(-1)[2]-path[0][2])
 const final=left.at(-1).slice(0,3).map((x,k)=>x-right.at(-1)[k])
 return [i,a.kind,left.length,+a.occupied,+b.occupied,+a.stood,+b.stood,a.intersects,b.intersects,ground,wall,max,Math.hypot(...final),advance(left),advance(right),+a.standingGate,+b.standingGate,a.floorGap,b.floorGap]
})
const header='index kind steps startsInsideA startsInsideB groundedStartA groundedStartB intersectsA intersectsB changedGround changedWall peakDeltaM finalDeltaM advanceA advanceB standGateA standGateB floorDeltaA floorDeltaB'
const rawCtrl={...ctrl,response:sha(JSON.stringify(bodyResponse.map(v=>v.slice(0,ctrl.paths))))}
const summary={audit,header,rawCtrl,moduleOnly:ts.version,diagnostics:codes,planGuard:cases,accepted:yes.size,geometry:[1175,913],report,trial,preserved,roleChanges,ctrl,response:sha(JSON.stringify(bodyResponse)),digest:sha(JSON.stringify(evidence))}
write(out,JSON.stringify(summary,null,1)+'\n',{flag:'wx'})
console.log(codes,report,trial[0],preserved)
