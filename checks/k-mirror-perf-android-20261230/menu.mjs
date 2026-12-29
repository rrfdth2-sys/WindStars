// CPU-only. No player warp here. Exercise the actual landing picker against live colliders.
const run=async({mod,canvas,game,phys,world,handle:rail,hero,io,waters,zone,book,land,m04tour})=>{
 const {travelBlock,chooseLanding}=await mod("perf-travel")
 const {ground,sites}=land
 const asBlock=s=>travelBlock(s)
 const checks=[]
 for(const rider of [true,false])for(const carrier of [true,false])for(const railClear of [true,false]){
  const blocked=!!asBlock({rider,carrier,railClear});assert.equal(blocked,rider||carrier||!railClear)
  checks.push({rider,carrier,railClear,blocked})
 }
 assert(!book.data.position&&!book.data.quests.length&&Math.hypot(game.p.x,game.p.z-115)<.05)
 const runState=()=>{
  const railClear=rail.perfTravelClear()&&rail.yardTransferSaveTarget()===undefined
  const rider=!!rail.busy()||!!rail.mounted()||!phys.capsule.isEnabled()
  const carrier=!!phys.support||phys.carriers.some(c=>c.aboard(game.p)||c.supported(game.p))
  const sealed=canvas.__p0SealedRead()
  return {steps:sealed.steps,total:sealed.total,active:sealed.active,buffers:sealed.buffers,fallback:sealed.fallback,rider,carrier,railClear,block:travelBlock({rider,carrier,railClear}),p:game.p.toArray()}
 }
 const tick=(n=1)=>{
  for(let i=0;i<n;i++){
    const step=1/60
    io.simulate(step)
    hero.root.position.copy(game.p);hero.root.rotation.y=game.yaw;phys.draw(0)
    rail.restoreHero()
    hero.update(step,game.time,game.anim,Math.hypot(game.v.x,game.v.z),phys,!game.air,game.traversalAnim,game.motion,0)
    rail.draw(0);rail.updateUI();zone.tick(game.time,step)
  }
 }
 rail.updateUI();tick(10)
 const start=runState();console.log("initial",JSON.stringify(start))
// Exact production menu callbacks, run with the existing CPU host's DOM stand-in.
// No GPU, atlas paint, browser hit testing, trusted events, storage callbacks or native UI.
 const main=read("src/main.ts","utf8"),mapSource=read("src/map.ts","utf8")
 const slice=(s,a,b)=>{let i=s.indexOf(a);assert(i>=0);let j=s.indexOf(b,i+a.length);assert(j>i);return s.slice(i,j)}
 const jump=slice(main,"  function travelMessage(","  if(androidPreviewScope){\n    for(const id of")
 const menu=slice(main,"  function showMap(","  select(\"quality\").selectedIndex = quality;")
 const layerDefs=slice(mapSource,"export const siteLayers:","};\n")+"};"
 const body=[jump,menu].join("\n")
  .replace("    wayfinding.select();stopTracking();","    wayfinding.select();stopTracking();\n    m04tour.clear();")
  .replace('    dialog.classList.add("atlas-dialog");','    dialog.classList.add("atlas-dialog");\n    m04tour.pause();')
 assert(body.includes('el("map").onclick = () => showMap()'))
 const binding=[
  "export default function({world,chooseLanding,travelBlock,rail,phys,game,sites,ground,stationById,stations,diveSites,route,open,LAYERS,stopTracking,releaseControls,m04tour,toast,dialog,androidPreviewScope}){",
  layerDefs.replaceAll("export const","const"),
  "const el=(id:string)=>document.getElementById(id),input=el,select=el;",
  "const points=[],p=game.p,wayfinding={select(){}},hypot=Math.hypot,shaftLayer=()=>rail.liveLayer?.()??null;",
  'const atlas=()=>{const c=document.createElement("canvas");c.id="atlas";return c};',
  "const showInstalledBuild=()=>{},hour=9.1,lens=false;let yaw=0,pitch=.115;",
  body,
  "}"
 ].join("\n")
 const transpiled=ts.transpileModule(binding,{reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}})
 assert.equal(transpiled.diagnostics?.length??0,0)
 write(local("menu.mjs"),transpiled.outputText)
 const {default:install}=await import("./menu.mjs")
 UI.prototype.insertBefore=function(b,ref){const i=this.children.indexOf(ref);if(i<0)this.append(b);else this.children.splice(i,0,b)}
 UI.prototype.scrollIntoView=function(){}
 const dialog=new UI(),labels=[]
 Object.assign(dialog,{open:false,showModal(){this.open=true},close(){this.open=false;this.dispatchEvent(new Event("close"))}})
 const {open}=(await mod("core/save")).legacyView(book.data)
 assert.deepEqual(open,[0])
 const route=(await mod("exploration/pilgrimage")).pilgrimage(world,book.data,game.p)
 const {stations,stationById}=await mod("cartography/stations")
 const {androidPreviewScope}=await mod("cartography/m02-android-preview-scope")
 assert(!androidPreviewScope)
 install({world,chooseLanding,travelBlock,rail,phys,game,sites,ground,stationById,stations,route,open,androidPreviewScope,
   diveSites:(await mod("cartography/water/discovery")).diveSites,LAYERS:(await mod("core/protocol")).LAYERS,
   stopTracking:(await mod("cartography/atlas-directory")).stopTracking,releaseControls:io.releaseControls,m04tour,toast:s=>labels.push(s),dialog})
 const el=k=>document.getElementById(k)
 const evidence={scope:"CPU host / real production map and gear handlers, list actions and unmodified actor physics. UI stand-ins, no atlas paint, no save hooks, no browser, Android or hardware claims.",before:start,open,bodySha:sha(body),events:[]}
 const log=(id,extra={})=>{
   const at=runState(),layer=world.layer(game.p)
   assert(at.buffers.length===2&&at.buffers.every(Boolean)&&!at.fallback)
   const record={id,layer,ground:phys.grounded,swim:game.swim,...at,...extra}
   evidence.events.push(record);flush("menu.json",evidence);console.log(id,JSON.stringify([at.steps,at.p,layer,record.ground,record.block,extra]))
 }
 el("settings").click();assert(dialog.open&&el("title").textContent==="世界设置");el("close").click();assert(!dialog.open);log("gear")
 const travel=(layer,id)=>{
   el("map").click()
   assert(dialog.open&&el("title").textContent.startsWith("自由传送"))
   const tabs=el("layerNav").children.filter(b=>!!b.dataset.layer)
   assert(tabs.length===5)
   tabs.find(b=>b.dataset.layer===layer).click()
   const panel=el("journey").children.find(p=>p.id==="mapPanel")
   const dest=panel.children.find(p=>p.id==="destinations")
   const buttons=dest.children.filter(p=>p.id&&p.id!=="ws-land")
   const selected=buttons.find(p=>p.id===id)
   assert(selected&&!selected.disabled,id)
   const was=game.p.clone(),before=runState()
   selected.click()
   assert(!dialog.open,JSON.stringify([id,el("ws-travel-note")?.textContent,labels.at(-1)]))
   tick(32)
   log(id,{buttons:buttons.length,disabled:buttons.filter(p=>p.disabled).length,toast:labels.at(-1),changed:was.distanceTo(game.p)>5,advanced:runState().steps-before.steps})
   assert.equal(world.layer(game.p),layer);assert(was.distanceTo(game.p)>5&&!game.swim&&phys.grounded&&!rail.busy())
 }
 travel("L0","site-5")
 travel("L-1","windstars.base.strata.crystal")
 const from=game.p.clone()
 io.key("KeyW",true);tick(30);io.key("KeyW",false);tick(26)
 const metres=Math.hypot(game.p.x-from.x,game.p.z-from.z)
 log("walk",{metres});assert(metres>.25&&phys.grounded&&!game.swim)
 travel("L-2","windstars.base.strata.vault")
 travel("L+1","site-3")
 travel("L+2","toCourt")
 travel("L0","windstars.base.water.vault-gate")
 log("done")
}
await withHost(null,null,run,'tour')
