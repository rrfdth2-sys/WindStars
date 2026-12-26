// Use the real guide's map buttons in the existing in-memory UI adapter.
// The input path is controlled by the test. No synthetic movement enters the preview.
import assert from "node:assert/strict"
export function choose(guide,p,badge){
  const list=document.createElement("div")
  let closed=0
  guide.menu(list,p,()=>{closed++})
  const panel=list.children[0]
  assert.equal(panel.dataset.m04Tour,"m04-six-walks")
  const b=panel.children.find(q=>q.children[0]?.textContent===badge)
  assert(b,"missing nearby entrance "+badge)
  b.click();assert.equal(closed,1)
  return guide.snapshot()
}

export async function bindTour(s,note){
  const {mod,world,game,canvas,r,phys,d}=s
  const {makeTour}=await mod("preview/m04-tour/guide"),p=game.p
  const controls=canvas.dataset
  const g=makeTour(()=>world.layer(p),controls,
    {ridge:()=>d.visit.snapshot().phase,star:()=>!!d.base.session.snapshot().collected.length},
    message=>note({tick:s.pos().tick,message}))
  const step=s.step
  let yaw=0,last="",leg,aiming=false
  // Synthetic default walking camera for the native input harness only.
  // Web acceptance observes the actual, post-render camera in the game.
  const {T,lod}=s,cam=new T.PerspectiveCamera(53,16/9,.07,950)
  const target=new T.Vector3(),back=new T.Vector3()
  function sample(){
    target.copy(p);target.y+=1.46
    cam.rotation.set(-.115,-yaw,0,"YXZ")
    cam.getWorldDirection(back).negate()
    const boom=(world.inside(p)?2.82:6.25)+.22
    const range=Math.max(.09,lod.clearance(target,back,phys.ray(target,back,boom))-.22)
    cam.position.copy(target).addScaledVector(back,range)
    cam.lookAt(target);cam.updateMatrixWorld(true)
    g.observe(cam,1/60,true)
  }
  function emit(force=false){
    const now=g.snapshot()
    const cue=g.hint(p,yaw)
    if(force||leg!==now.leg||cue!==last&&(now.leg==="up"||now.leg==="down")){
      note({tick:s.pos().tick,xyz:s.pos().p,cue,...now})
      last=cue;leg=now.leg
    }
  }
  s.step=(dir,fast)=>{
    if(dir?.lengthSq()){yaw=Math.atan2(dir.x,-dir.z);aiming=false}
    const result=step(dir,fast)
    const foot=!r.busy()&&phys.grounded&&!game.air&&!game.climb&&!game.glide&&!game.fly&&!game.swim
    g.step(p,foot,yaw,r.busy())
    if(aiming&&foot)sample()
    if(s.pos().tick%6===0)emit()
    return result
  }
  s.guide=g
  return {g,emit,look:(a)=>{yaw=a;aiming=true},select:(badge)=>{const state=choose(g,p,badge);emit(true);return state}}
}
