// Local observer for the pinned 876-source tree. Never mounted in Play-High.
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const original={
 'main.ts':'e703aadceaf4cae5f5b46180b0dfe7c5c79038eeea714f23bbcb111ded304289',
 'world/p0-trace55.ts':'e3bda003b34bc2b8ded75e3198609bd3105a63b0c25d939a5a2ad96d29cd19c9',
 'world/sealed-cells.ts':'95dcb6f92f88a86e00f3708e7f5439bb0253c1d11c46de6f819c2f8cb73987c5',
 'cartography/m02-full-world-perf.local.ts':'2dac4a856a44f67cb4cdaa7e7e5064cc85ff709351bd11e50a961fb112f0122e'
}
const seen=new Set(),stock=process.argv[5]==='stock',native=stock||process.argv[5]==='native'
let engine=read(new URL('./frame-core.mjs',import.meta.url),'utf8').replace('export function attachFrameRecorder','function attachFrameRecorder')
if(native)engine=engine.replace('return {begin,end,stamp,','return {start,finish,begin,end,stamp,')
export const probe={name:'cloudbrook-frame-876',enforce:'pre',transform(s,id){
 const file=Object.keys(original).find(x=>id===resolve('src',x))
 if(!file)return null
 assert.equal(createHash('sha256').update(read(id)).digest('hex'),original[file])
 assert(!seen.has(file));seen.add(file)
 function once(k,v){assert.equal(s.split(k).length,2,k);s=s.replace(k,()=>v)}
 function before(k,v){once(k,v+k)}
 function after(k,v){once(k,k+v)}
 function span(a,b,v){const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>0&&j>i);once(s.slice(i,j),v)}
 if(stock&&file!=='main.ts')return null
 if(file==='main.ts'){
  if(!stock){
  after('function render(now: number) {','\n   const diag876=(globalThis as any).__wsF, scale876=resolution;\n   diag876?.begin(now,last,acc,step,!starting&&!resizing&&dialog.open&&dialog.classList.contains("atlas-dialog")?"atlas":dialog.open?"menu":"game");')
  before('      requestAnimationFrame(animate);\n      return;', '      diag876?.end(acc,0,scale876);\n')
  before('    requestAnimationFrame(animate);\n  }\n  if(import.meta.env','    diag876?.end(acc,dt,scale876);\n')
  const tick='const transported=rail?.tick(dt);'
  once(tick,'const f876=(globalThis as any).__wsF?.row,tRail876=f876?performance.now():0;'+tick+
   'if(f876){f876.railMs+=performance.now()-tRail876;f876.railCalls++;f876.gamepad||=!!(pad.x||pad.z||pad.look||pad.tilt||pad.run||pad.up);f876.transported||=!!transported;}')
  after('function jump(spot:Spot,look=0,tilt=.115){','const jumpStart876=performance.now();')
  const warp='game.warp(dest.x,dest.y,dest.z,-yaw);'
  once(warp,'const chosen876=performance.now();'+warp+'(globalThis as any).__wsF?.land(jumpStart876,chosen876,performance.now());')
  }
  if(native){
   once('new T.WebGLRenderer({','new (globalThis as any).CPUOnly({')
   once('boot().catch(fail);','(globalThis as any).__boot=boot();')
   after('async function fail(err: unknown) {','(globalThis as any).failBoot=err;')
   before('  function animate(now: number) {','(globalThis as any).__snap=()=>({canvas,camera,game,phys,scene,rail,quality,last,step,resolution,hero,t,acc});\n')
  }
 }else if(file==='world/p0-trace55.ts'){
  before('rows.push({...sample,serial:', 'if((globalThis as any).__wsF?.row)(globalThis as any).__wsF.owner(s,reads,readMs);\n      ')
 }else if(file==='world/sealed-cells.ts'){
  before('w.forEachRigidBody(b => {\n      if (state.fallback','const f876=(globalThis as any).__wsF?.row,sweep876=f876?performance.now():0;\n    ')
  before('if(retirement&&phys.body!==originalPlayer)','if(f876){f876.sweepMs+=performance.now()-sweep876;f876.sweepCalls++;}\n    ')
  const close='const plan=guard.close();'
  once(close,'const started876=f876?performance.now():0;'+close+'if(f876){f876.planMs+=performance.now()-started876;f876.planCalls++;}')
 }else{
  span(' download.onclick=async e=>{',' let active=false,start=','')
  span(' run.addEventListener("click",()=>{',' const oldStep=world.step',
    ' const diag=attachFrameRecorder({panel,run,copy,download,collapse,summary,raw,hint,renderer,world,locate}); (globalThis as any).__wsF=diag;\n')
  once('if(!Number.isFinite(raf)||raf<=0)return;','if((!Number.isFinite(raf)||raf<=0)&&!diag.running)return;')
  after('renderBegin(){','if(diag.running)diag.gpuBegin();')
  after('s.render=performance.now()-renderStart;','if(diag.running)diag.gpuEnd();')
  after('trace?.end(s);','if(diag.running)diag.stamp(s);')
  s+='\n'+engine+'\n'
 }
 return s
}}
export function verify(){assert.equal(seen.size,4)}
