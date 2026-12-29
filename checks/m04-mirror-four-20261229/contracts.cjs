// Unit contracts only. No player, physics, Web, live atlas or saved state.
// DOM nodes, actor samples and camera are isolated inputs to the real tour exports.
// This suite does not assign a successful game visit or substitute for the walk.
const assert=require("node:assert/strict")
class Element{
 constructor(tag){this.tag=tag;this.dataset={};this.children=[];this.textContent=""}
 append(...xs){this.children.push(...xs)}
 prepend(...xs){this.children.unshift(...xs)}
 text(){return [this.textContent,...this.children.map(c=>typeof c==="string"?c:c.text())].join("")}
}
module.exports=({T,makeTour,installTrail,plan,height,terrainSurface},blank)=>{
 const doc=global.document
 global.document={createElement:tag=>new Element(tag)}
 const result=[]
 const note=(tag,ok)=>{assert(ok,tag);result.push(tag)}
 const shore=(x,z=75.5)=>({x,y:terrainSurface(height,x,z),z})
 const home=shore(plan.home[0]),watch=shore(plan.watch[0],plan.watch[2])
 const layer=p=>p.y< -5?"L-1":"L0"
 const camera=new T.PerspectiveCamera(53,992/600,.1,100)
 const scene=new T.Scene(),models=new T.Group()
 // Named empty groups are sufficient for UI tests. No plant models are loaded.
 for(const name of ["Flower_3_Group","Fern_1"]){const g=new T.Group();g.name=name;models.add(g)}
 const v=installTrail(scene,models,blank,()=>0)
 const owner=visual=>makeTour(layer,{},{
   ridge:()=>"idle",star:()=>false},()=>{},()=>false,visual,models)
 const g=owner(v)
 const menu=(p,t=g)=>{const n=new Element("list");t.menu(n,p,()=>{});return n}
 const panel=p=>menu(p).children.find(e=>e.dataset.m04Lake==="koi")
 const find=(p,word)=>panel(p)?.children.find(c=>c.tag==="button"&&c.text().includes(word))
 camera.position.set(watch.x,4.89,81.7)
 const aim=ok=>{camera.lookAt(watch.x,4.1,ok?75.5:91);camera.updateMatrixWorld()}
 aim(true);v.draw(camera,2,false,0,.016)
 const take=()=>{
   g.clear()
   find(home,"沿花岸").onclick()
 }
 const atWest=()=>{
   take()
   for(let i=0;i<=30;i++)g.step(shore(home.x+(watch.x-home.x)*i/30,home.z+(watch.z-home.z)*i/30),true,0,false)
   g.step(watch,true,0,false);g.step(watch,true,0,false)
 }
 const frames=(n,dt=.08,visible=true)=>{for(let i=0;i<n;i++)g.observe(camera,dt,visible)}
 const noChoice=()=>!find(watch,"放灯 ·")
 try{
  note("tea and meadow list intact",menu({x:0,y:18.3,z:115}).text().includes("紫藤寻星")&&!panel({x:0,y:18.3,z:115}))
  const deep={x:-113.8,y:-9.7,z:-93.2}
  note("prism list intact",menu(deep).text().includes("守灯人的星砂")&&!panel(deep))
  note("no booth without art",!menu(home,owner(undefined)).text().includes("双鲤衔月"))
  note("south lamp and original shore accessible",panel(home)&&panel(shore(-15,72)))
  note("off-bank or high altitude suppressed",!panel(shore(-15,68))&&!panel({...home,y:home.y+2}))
  note("west observation disk outside windmill interaction",Math.hypot(watch.x+24,watch.z-85)-1.08>11)
  note("west cannot release directly",!find(watch,"放灯 ·"))
  take();note("no early release",!find(home,"放灯 ·"))
  g.step(watch,true,0,false);note("position discontinuity clears",!g.active())
  take();g.step(home,true,0,true);note("transport cancels",!g.active())
  take();find(home,"结束双鲤指引").onclick();note("regular cancel clears",!g.active())
  atWest();g.step(watch,false,0,false);frames(7);note("airborne",noChoice())
  atWest();g.step(watch,true,Math.PI,false);frames(7);note("facing away",noChoice())
  atWest();aim(false);frames(7);note("camera away",noChoice());aim(true)
  atWest();v.draw(camera,2,true,0,.02);frames(7);note("hidden tile",noChoice());v.draw(camera,2,false,0,.02)
  atWest();frames(12,0);frames(4,-1);frames(4,NaN);frames(3,Infinity);note("invalid dt",noChoice())
  atWest();frames(1,6);note("one delayed frame capped",noChoice())
  atWest();frames(2);g.pause();g.step(watch,true,0,false);frames(1);note("pause discards partial observation",noChoice())
  atWest();frames(2);frames(1,.08,false);frames(1);note("interrupted view",noChoice())
  atWest();frames(3);note("two choices presented",find(watch,"青鲤逐浪")&&find(watch,"朱鲤追霞"))
  g.step(watch,true,Math.PI,false);note("turning after observation clears",noChoice())
  atWest();frames(4);v.draw(camera,2,true,0,.02);frames(1);note("hide discards confirmed view",noChoice());v.draw(camera,2,false,0,.02)
  atWest();frames(4);find(watch,"青鲤逐浪").onclick()
  const initial=v.items.slice(2,4).map(i=>i.mesh.position.clone())
  frames(12,.1,false);note("paused release does not progress",v.items.slice(2,4).every((i,n)=>i.mesh.position.equals(initial[n])))
  frames(5,.1,true);note("selection animates both fish",v.items.slice(2,4).every((i,n)=>!i.mesh.position.equals(initial[n])))
  g.clear();note("cancelling mid-flight restores both fish",v.items.slice(2,4).every((i,n)=>i.mesh.position.equals(initial[n]))&&!g.active()&&!panel(home).text().includes("已收录"))
  return {scope:"Isolated component contracts. Synthetic UI and camera inputs. No game run.",count:result.length,cases:result}
 }finally{v.dispose();if(doc)global.document=doc;else delete global.document}
}
