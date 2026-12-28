const mesh=scene.getObjectByName("m04/amber-compass")
assert(mesh?.isMesh&&mesh.frustumCulled&&!mesh.castShadow&&mesh.material===ridge.visual.material)
const box=new T.Box3().setFromObject(mesh)
const all=b=>typeof b==='string'?b:[b.textContent??'',...(b.parts??[]).map(all)].join('')
const proofTrail=report.prism={bounds:[box.min.toArray(),box.max.toArray()],tris:mesh.geometry.attributes.position.count/3,
  menus:[],actions:[],view:[],moves:[],material:mesh.material.name,collisionDelta:report.tour.collisionDelta}
const menu=(s)=>{
 const list=document.createElement('div');let closed=false
 guide.pause();guide.menu(list,game.p,()=>{closed=true})
 const panel=list.parts.find(p=>p.dataset?.m04Prism==='amber-compass')
 assert(panel?.open,JSON.stringify([guideAt(),point75(),list.parts.map(all)]))
 const buttons=panel.parts.filter(b=>typeof b.onclick==='function')
 proofTrail.menus.push([report.ticks,all(panel.parts[0]),...buttons.map(all)])
 if(!s)return
 const matches=buttons.filter(b=>all(b).includes(s))
 assert(matches.length===1&&!matches[0].disabled)
 matches[0].click();assert(closed)
 proofTrail.actions.push([report.ticks,s])
}
const turn=(dx,dy)=>{
 for(const [kind,x,y] of [['pointerdown',80,160],['pointermove',80+dx,160+dy],['pointerup',80+dx,160+dy]])
   io.canvas.dispatch(kind,2,x,y,'touch')
 proofTrail.actions.push([report.ticks,'drag',dx,dy,io.read().yaw,io.read().pitch])
}
const before=guideAt()
menu("找守灯人");assert(guide.active());menu("结束寻瓶")
assert(!guide.active());assert.deepEqual(before,guideAt());menu("找守灯人")
let held=false,asked=0,turned=false
const release=()=>{if(held)stick75(0,0,'pointerup');held=false}
while(guide.active()&&report.ticks<540){
 const cue=guide.hint(game.p,io.read().yaw)
 assert(!stuck75&&!phys.wall)
 if(cue.includes('转身看')||cue.includes('停步仰看')||cue.includes('地图辨色')){
   release();phase75='watch';tick(12)
   if(!turned){turn(524,-52);turned=true}
   for(let j=0;j<18;j++){
      tick(2);io.follow(1/30);io.camera.updateMatrixWorld(true)
      ridge.draw(io.camera,quality,world.layer(game.p)==='L-1',true,1/30)
      guide.observe(io.camera,1/30,true)
   }
   const note=guide.hint(game.p,io.read().yaw)
   const targets=[[-108.69,-6.54,-84.13],[-108.123,-6.885508,-84.133]]
   const pos=io.camera.position.toArray()
   const item={n:report.ticks,note,p:point75(),camera:pos,visible:mesh.visible,
      projected:targets.map(p=>new V(...p).project(io.camera).toArray()),rays:targets.map(t=>see(pos,t))}
   proofTrail.view.push(item)
   flush('view.local.json',proofTrail);console.log('LOOK',JSON.stringify(item))
   assert(item.visible&&note.includes('地图辨色')&&item.rays.every(t=>!t))
   assert(asked<2)
   menu(asked===0?'琥珀金':'湖水青')
   assert(guideAt().index===(asked===0?2:3))
   if(++asked===2){turn(-524,52);tick(4)}
   continue
 }
 if(cue.startsWith("松开移动")){release();phase75='stop';tick(22);continue}
 const q=/^([↑↗→↘↓↙←↖]) (.+) · (\d+) m$/.exec(cue)
 assert(q,cue)
 const angle='↑↗→↘↓↙←↖'.indexOf(q[1])*Math.PI/4
 const amp=Number(q[3])<=1?.55:1
 proofTrail.moves.push([report.ticks,cue,amp])
 phase75="walk"
 stick75(Math.sin(angle)*amp,-Math.cos(angle)*amp,held?'pointermove':'pointerdown')
 held=true;tick(4)
}
release();tick(12)
assert(!guide.active()&&asked===2&&guideAt().prism&&stand75()&&!stuck75)
assert(lastRow75.gap<.48&&world.layer(game.p)==='L-1'&&messages.some(([,s])=>s.includes('已回到折光大矿厅')))
menu()
assert(proofTrail.menus.at(-1)[1].includes("已收录"))
assert.deepEqual(counter.found,[5,20])
assert.deepEqual(guideAt().visited,before.visited)
for(const [key,val] of old)assert.equal(localStorage.getItem(key),val)
Object.assign(proofTrail,{start:originP,end:point75(),residual:lastRow75.gap,total:total75,strict:warnings75,
  solver:canvas.__p0SolverRead(),guard:canvas.__p0Guard53(),messages,snap:guideAt(),keys:old.length,
  ledger:counter.found,counts:counts(),stock:stock[0],saves})
console.log('ROUND',JSON.stringify([proofTrail.total,proofTrail.residual,proofTrail.tris,proofTrail.messages]))
report.state='PRISM'
