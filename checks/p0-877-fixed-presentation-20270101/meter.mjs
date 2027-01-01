// Observation-only boundaries. The real fixed-step and all calls retain their original order.
import assert from 'node:assert/strict'
const cpu=()=>{const {user,system}=process.threadCpuUsage();return user+system}
const clock=()=>performance.now()*1e3
const compact=x=>Math.round(x*10)/10
function patch(s,x,v){assert.equal(s.split(x).length,2,x);return s.replace(x,()=>v)}
function enclose(s,label,a,b=a){
 const start=s.indexOf(a),stop=s.indexOf(b,start)+b.length
 assert(start>=0&&stop>start,label)
 const old=s.slice(start,stop)
 return patch(s,old,'globalThis.__fp.call("'+label+'",()=>('+old+'))')
}
export function main(src){
 let s=patch(src,'b.fixed(),Ma(a1),t0-=a1','b.fixed(),globalThis.__fp.fixed(()=>Ma(a1)),t0-=a1')
 for(const args of [
  ['pad','J1.sample(!!E?.busy(),Al)'],['rail','E?.tick(O)'],['play','P.tick(U8','Ql:void 0)'],
  ['movement','this.phys.move(s,a,this.time,M?.displacement)'],['wakeTick','this.wake.tick(s,a,this.time,this.swim,E,T)'],
  ['worldTick','A.tick(T)'],['journal','Y.step(T,','&&!P.swim)'],['tour','J.active()&&J.step(T,','Nl,!!E?.busy())'],
  ['fishTick','N.tick(O,T,h)'],['visit','H.visit(T)'],
  ['physicsDraw','x.draw(t0/a1)'],['camera','La(nl)'],['rigPose','V.update(yl?','P.motion,t0/a1)'],
  ['railDraw','E?.draw(t0/a1)'],['railUI','E?.updateUI()'],['fxDraw','P.fx.draw(yl?0:nl,T,P.anim==="frost")'],
  ['wakeDraw','P.wake.draw(P.time)'],['fishDraw','N.draw(i.position,h)']
 ])s=enclose(s,...args)
 return s
}
export function yard(src){
 let s=patch(src,'const s=()=>{if(c.busy()','const s=()=>globalThis.__fp.call("floor",()=>{if(c.busy()')
 s=patch(s,'&&!Wt.sample(x,c.game.time??0)},f={valid:','&&!Wt.sample(x,c.game.time??0)}),f={valid:')
 s=patch(s,'Z=x=>{const D=J(x);','Z=x=>globalThis.__fp.call("witness",()=>{const D=J(x);')
 s=patch(s,'dry:!Wt.sample(x,0)}:null};function de()','dry:!Wt.sample(x,0)}:null});function de()')
 for(const args of [
  ['yardPrepare','S.prepareFixed(x)'],['desk','M.step(S.tick)'],['coachPrepare','u.prepareFixed(I)'],
  ['coachRider','ue.tick(I)'],['coachPresent'],['pinReport','u.feedback("east").pin'],
  ['seatRider','me.tick(x)'],['mineFoot']
 ]){
  if(args[0]==='coachPresent')s=patch(s,'&&Ce(),Xt(),ne}','&&Ce(),globalThis.__fp.call("coachPresent",()=>Xt()),ne}')
  else if(args[0]==='mineFoot')s=patch(s,'&&S.mineCabinFooting(c.game.p,c.phys.capsule)}})','&&globalThis.__fp.call("mineFoot",()=>S.mineCabinFooting(c.game.p,c.phys.capsule))}})')
  else s=enclose(s,...args)
 }
 s=patch(s,'Q();const te=m?"踏板已放下','Q();globalThis.__fp.open("yardControls");const te=m?"踏板已放下')
 s=patch(s,'const fe=V.cart.view();c.canvas.dataset.m02UnifiedYard=JSON.stringify(','globalThis.__fp.close("yardControls");globalThis.__fp.open("yardReport");const fe=V.cart.view();c.canvas.dataset.m02UnifiedYard=globalThis.__fp.encode("yardJSON",')
 s=patch(s,'}})}const K=En(c,S,me,()=>m,B);','}});globalThis.__fp.close("yardReport")}const K=En(c,S,me,()=>m,B);')
 s=patch(s,'f.classList.toggle("m02-coach-occupied"','globalThis.__fp.open("coachControls");f.classList.toggle("m02-coach-occupied"')
 s=patch(s,';const j=(w.evidence.totalM-A).toFixed(1)',';globalThis.__fp.close("coachControls");globalThis.__fp.open("coachText");const j=(w.evidence.totalM-A).toFixed(1)')
 s=patch(s,'(B.textContent=_),G.dataset.m02Coach=JSON.stringify(','(B.textContent=_);globalThis.__fp.close("coachText");globalThis.__fp.open("coachReport");G.dataset.m02Coach=globalThis.__fp.encode("coachJSON",')
 s=patch(s,'east").pin))})}function en(I){','east").pin))});globalThis.__fp.close("coachReport")}function en(I){')
 return s
}
export function measure(env){
 const stack=[],calibrate=[],windows=[],map=new Map(),nameSet=[],out={windows,names:nameSet,calibrate}
 let current=null,frame=null
 function index(key){if(!map.has(key)){map.set(key,nameSet.length);nameSet.push(key)}return map.get(key)}
 function open(label){
   if(!current)return
   const name=index(label),parent=stack.at(-1)
   const mark={name,label,parent,wall:0,cpu:0,subWall:0,subCPU:0}
   stack.push(mark);mark.cpu=cpu();mark.wall=clock()
 }
 function close(label){
   if(!current)return
   const stop=clock(),end=cpu(),q=stack.pop()
   assert.equal(q.label,label)
   const wall=stop-q.wall,c=end-q.cpu
   if(q.parent){q.parent.subWall+=wall;q.parent.subCPU+=c}
   current.events.push([q.name,q.parent?.name??-1,compact(wall),c,compact(wall-q.subWall),c-q.subCPU])
 }
 function call(name,f){
  if(!current)return f()
  open(name)
  try{return f()}finally{close(name)}
 }
 function fixed(f){
   if(!frame)return f()
   current={events:[],writes:{},encoded:{}};frame.steps.push(current)
   try{return call('step',f)}finally{current=frame.outside}
 }
 function encode(name,data){
  const s=call(name,()=>JSON.stringify(data))
  if(current)current.encoded[name]=s.length
  return s
 }
 function wrap(label,fn){
   const outside={events:[],writes:{},encoded:{}}
   assert.equal(stack.length,0);frame={label,steps:[],outside};current=outside
   const a=cpu(),b=clock()
   try{return fn()}finally{
    frame.wall=compact(clock()-b);frame.cpu=cpu()-a
    assert.equal(stack.length,0);windows.push(frame);frame=current=null
   }
 }
 env.monitor((_el,k,v,prev)=>{
   if(!current||current===frame.outside)return
   const id=(stack.at(-1)?.label??'none')+'/'+k
   const row=current.writes[id]??=[0,0]
   row[0]++;if(v!==prev)row[1]++
 })
 for(let k=0;k<4;k++){
   current={events:[]}
   const a=cpu(),b=clock()
   for(let i=0;i<1024;i++)call('cost',()=>0)
   calibrate.push([1024,compact(clock()-b),cpu()-a])
   current=null
 }
 globalThis.__fp={open,close,call,encode,fixed}
 return {wrap,out}
}

export function coachDetail(s){
 for(const [label,code] of [
   ['cabinFloor','u.coachCabinFooting(L.p,H)'],
   ['bench','u.coachBenchReadback(H)'],
   ['seatLock','u.sealedCoachRider(H,I)'],
 ]) s=enclose(s,label,code)
 return s
}
export function sealDetail(s){
 // Enter the existing update function at the same call site. Preserve arguments, this and finally.
 const stem='try{R(!0);const i=v.apply(this,e);return h.fullIndexes++,Y=!0,i}finally{R(!1)}'
 return patch(s,stem, 'try{globalThis.__fp.call("openIndex",()=>R(!0));const i=globalThis.__fp.call("nativeTree",()=>v.apply(this,e));return h.fullIndexes++,Y=!0,i}finally{globalThis.__fp.call("closeIndex",()=>R(!1))}')
}
