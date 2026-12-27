// A/B player movement from the actual 286-step synthetic checkpoint.
// Run 108 without call and 108+59 with a call. All subsequent stick commands use identical targets.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {join,resolve,dirname} from 'node:path'
import {pathToFileURL} from 'node:url'
const [old,gameDir,out]=process.argv.slice(2,5).map(x=>resolve(x))
const root=dirname(out),file=join(root,'drivers/cold.mjs')
const sha=b=>createHash('sha256').update(b).digest('hex')
const history=join(root,'full/copy.local.json')
assert.equal(sha(read(history)),'4ba5b1188f3b2ef0d5e13b6ca620c286f044c9719fb5a9f95e9e9c90baf78a30')
assert.equal(sha(read(file)),'a2b5a89978246cb8584e14a135bcb8c518be91a6ef12a921c2edfbcbb76c22ca')
const build=JSON.parse(read(join(gameDir,'result.json')))
const callNow=build.source==='99f6851d1dd8039ec1195d38cc0aa0ee2d74e915ee5400ea1a0ac55aa6d1d78f'
assert(callNow||build.source==='7e69463e4a0c7ab71e27ba3a51b743bebb2dbf6c3589ef5ef1ba20689d10aa3c')
const mod=join(root,'drivers',callNow?'leave59.mjs':'leave108.mjs')
const raw=read(file,'utf8'),site='&&!d.m02DualActive)'
assert.equal(raw.split(site).length,2)
write(mod,raw.replace(site,callNow?'&&d.m02DualActive==="m02.silver-foothills")':site),{flag:'wx'})
process.argv[5]='full'
const {host}=await import(pathToFileURL(mod))
await host(async({canvas,game,phys,r,d,p,tick,T,w,R,waters,world,frame,guard,stats,put})=>{
  const V=T.Vector3,deck=new V(...JSON.parse(read(join(root,'drivers/before.json'))).platform)
  const rails=()=>JSON.parse(d.m02DualTrains),initial=rails(),start=p.clone(),other=initial.slice(1)
  const btn=document.body.children.flatMap(a=>a.children).find(a=>a.dataset.m02==='call')
  const solid=c=>c.isEnabled()&&!c.isSensor()&&c.handle!==phys.capsule.handle
  const below=()=>w.castRayAndGetNormal(new R.Ray(p.clone().add(new V(0,.4,0)),new V(0,-1,0)),.90,true,undefined,undefined,undefined,undefined,solid)
  const support=below().collider
  const reads=()=>canvas.__p0SealedRead(),checkpoints=[],rows=[],train=[]
  let press=0,braking=0,halt=0,haltAt=0,prior=initial[0][1],top=0,maxStep=0,walk=0,far=0
  const snapshot=(id)=>{
    const s=reads(),u=rails()[0]
    checkpoints.push({id,n:stats.ticks,s:u[1],v:u[2],active:s.active,index:s.fullIndexes,distance:p.distanceTo(deck),
      center:phys.center,count:phys.chunks.size,offered:!!btn&&!btn.hidden&&!btn.disabled})
    console.log(id,stats.ticks,u.slice(1,3),s.active,s.fullIndexes,phys.center)
  }
  assert(p.distanceTo(deck)<.1&&initial[0][1]===3.6&&!initial[0][2]&&!!btn===callNow)
  snapshot('ready')
  if(callNow){assert(!btn.hidden&&!btn.disabled);btn.click();assert(r.calling());press=stats.ticks}
  snapshot('dispatched')
  let hiddenAtStop=null,confirmed=null
  const sample=(move=new V())=>{
    const old=p.clone();tick(1,move)
    const n=stats.ticks,hit=below(),s=reads(),tr=rails(),[owner,m,v]=tr[0]
    const driving=!!r.calling?.()
    assert.equal(owner,initial[0][0]);assert.deepEqual(tr.slice(1),other)
    assert(!game.air&&phys.grounded&&!phys.wall&&!game.climb&&!game.swim&&!game.fly&&phys.capsule.isEnabled()&&!r.busy()&&!r.mounted())
    assert(hit&&hit.collider===support&&hit.normal.y>.99&&Math.abs(hit.timeOfImpact-.4)<.025)
    assert(!world.inside(p)&&world.layer(p)==='L0'&&!waters.sample(p,game.time)&&!waters.surface(p.x,p.z,game.time))
    assert(!r.board()&&game.health===100)
    const delta=m-prior
    assert(delta>=0&&delta<=3.1/60+1e-8&&v>=0&&v<=3.1)
    if(!callNow)assert.deepEqual(tr,initial)
    if(!driving)assert(!phys.railWindow&&phys.chunks.size===9)
    if(callNow){
      const [id,travel,arm]=JSON.parse(btn.dataset.motion)
      assert(Math.abs(travel-(m-3.6))<1e-7)
      if(arm==='emergency'&&!braking){assert(p.distanceTo(deck)>1.36);braking=n;snapshot('withdrawn')}
      // On losing the panel, the old button retains its previous observation.
      // The dispatcher's three trains still update every step. Check the brake on reacquisition.
      if(!driving&&!halt){
        assert(braking&&v===0&&tr[0][3]===0&&m===prior&&d.m02DualActive!==owner)
        hiddenAtStop={n,vehicleTick:n-press,lastHudTick:id,lastHudArm:arm,v,legs:tr[0][3]}
        assert(id===n-press-1&&arm==='emergency')
        halt=n;haltAt=m;snapshot('braked')
      }
      if(halt){
        assert(m===haltAt&&v===0&&!driving&&tr[0][3]===0)
        if(d.m02DualActive===owner){
          assert(arm==='brake'&&id===halt-press&&!btn.hidden&&!btn.disabled)
          if(!confirmed)confirmed={n,vehicleTick:id,arm,v,s:m}
        }
      }
      if(driving)assert(id===n-press&&btn.disabled)
    }
    const distance=old.distanceTo(p);assert(distance<.07);walk+=distance;far=Math.max(far,p.distanceTo(deck))
    maxStep=Math.max(maxStep,delta);top=Math.max(top,v);prior=m
    rows.push([n,move.x,move.z,...p.toArray(),...game.v.toArray(),hit.normal.y,hit.timeOfImpact,phys.center,+phys.grounded])
    train.push([n,m,v,+driving,s.active,s.fullIndexes,phys.chunks.size])
  }
  const idle=k=>{for(let j=0;j<k;j++)sample()}
  idle(192);snapshot('moving')
  const direction=new V(.785,0,.619).normalize()
  const go=along=>{
    const goal=deck.clone().addScaledVector(direction,along)
    let i=0
    for(;;){
      const u=goal.clone().sub(p).setY(0),l=u.length()
      if(l<.055)break
      assert(i++<250);sample(u.normalize().multiplyScalar(Math.min(.62,l*1.9)))
    }
    idle(12);snapshot('deck '+along)
  }
  go(-2.65);idle(72)
  assert(phys.center==='1,-3'&&(!callNow||halt))
  snapshot('return-start')
  go(0);go(1.90);go(0)
  assert(phys.center==='1,-2'&&p.distanceTo(deck)<.1)
  if(callNow)assert(btn&&!btn.hidden&&!btn.disabled&&top>3.05&&halt>braking&&confirmed)
  snapshot('settle-start');idle(240);snapshot('finish')
  const path=JSON.stringify(rows),safety=JSON.stringify(train)
  put('poses.local.json',path);put('train.local.json',safety)
  return {callNow,checkpoints,press,braking,halt,haltAt,hiddenAtStop,confirmed,maxStep,top,walk,far,poses:sha(path),train:sha(safety),
    driver:sha(read(mod)),samples:rows.length,grounded:rows.filter(x=>x.at(-1)).length}
})

