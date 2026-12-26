// Walk relative to the live doorway on the original 65 synthetic platform heading.
// No character/vehicle transforms, world clock overrides, controller calls or render changes.
import assert from 'node:assert/strict';
export async function ride(page,press){
 const rows=[],moves=[];
 await page.evaluate(()=>{
  const e=document.querySelector('#world');
  const samples=[];
  const read=()=>{
    const q=JSON.parse(e.dataset.m02Coach),p=e.c03ReadOnly,s=e.__p0SealedRead(),g=e.__p0Guard53(),d=e.__p0Coach67();
    const f=e.__p0Frames55().at(-1);
    const state={step:s.steps,phase:q.phase,seat:q.seat.phase,capsule:q.seat.capsule,deck:q.deck,cabin:q.coachFloor,
     door:q.door,fixed:q.fixed,ground:p.grounded,active:s.active,fallback:s.fallback||g.reason||'',blocked:q.blocked,
     queue:q.queued,parts:p.colliders,bodies:p.bodies,opens:d.opens,closes:d.closes,rebinds:d.rebinds,epoch:d.epoch,coachCount:d.count,refusals:d.refusals,mineEpoch:e.__p0Dock55().epoch,
     tree:f.fullIndexes,steps:f.steps,solves:f.solverCalls,frame:f.serial,draw:f.draw,tri:f.tri,
     pinned:s.buffers.length===2&&s.buffers.every(Boolean)&&s.total===7784&&g.vehicles===5&&g.lifts===2&&
      !e.__p0SolverRead().bypass&&!q.hold&&q.same&&q.receiver&&!q.donor&&q.shaft===null&&q.v===0&&q.brake==='brake'&&q.berth==='platform'};
    return state;
  };
  const log=()=>{samples.push(read());if(samples.length<1500)requestAnimationFrame(log)};
  const key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
  const next=()=>new Promise(done=>requestAnimationFrame(done));
  window.__station69QA={samples,read,next,key};requestAnimationFrame(log);
 });
 const mark=async(label,wait='')=>{
   const state=await page.evaluate(async wait=>{
     const {read,next}=window.__station69QA;
     for(let i=0;i<40;i++){
       await next();const s=read();
       if(!wait||wait==='opened'&&s.door&&s.fixed||wait==='closed'&&!s.door&&!s.fixed||
         wait==='walk'&&s.seat==='walk'&&s.capsule&&s.ground||s.seat===wait)return s;
     }
     throw Error('timeout '+wait+' '+JSON.stringify(read()));
   },wait);
   console.log('milestone',label,JSON.stringify(state));
   assert(state.pinned&&!state.fallback&&state.active===106,label);
   rows.push({label,...state});return state;
 };
 const walk=async target=>{
   const move=await page.evaluate(async target=>{
     const e=document.querySelector('#world'),{key,next,read}=window.__station69QA;
     const q=JSON.parse(e.dataset.m02Coach),anchor=q.foot,edge=q.edge,stand=q.stand;
     const vec=[edge[0]-anchor[0],edge[2]-anchor[2]],m=Math.hypot(...vec);
     const fx=vec[0]/m,fz=vec[1]/m,rx=-fz,rz=fx;
     const proj=p=>[(p[0]-anchor[0])*fx+(p[2]-anchor[2])*fz,(p[0]-anchor[0])*rx+(p[2]-anchor[2])*rz];
     const standAt=proj(stand),edgeAt=proj(edge);
     const goal={aisle:[standAt[0],0],window:standAt,doorway:[standAt[0],0],plate:[edgeAt[0]-.18,0],safe:[edgeAt[0]-.92,0]}[target];
     const feet=()=>proj(e.c03ReadOnly.p),from=feet(),initial=read(),pushes=[];
     for(let n=0;n<7;n++){
       const p=feet(),a=goal[0]-p[0],b=goal[1]-p[1];
       if(Math.hypot(a,b)<.094)break;
       const i=Math.abs(a)>Math.abs(b)?0:1,sign=Math.sign(i?b:a),k=i?(sign>0?'KeyD':'KeyA'):(sign>0?'KeyW':'KeyS');
       key('ControlLeft',true);key(k,true);
       let f=0;
       try{
         do{await next();f++}while((goal[i]-feet()[i])*sign>.09&&f<60);
       }finally{key(k,false);key('ControlLeft',false)}
       pushes.push([k,f]);
       for(let x=0;x<3;x++)await next();
       if(f===60)break;
     }
     const z=feet(),end=read(),mm=d=>Math.round(d*1000);
     return {target,steps:end.step-initial.step,pushes,displacementMm:mm(Math.hypot(z[0]-from[0],z[1]-from[1])),
       residualMm:mm(Math.hypot(z[0]-goal[0],z[1]-goal[1])),ground:end.ground,cabin:end.cabin,deck:end.deck};
   },target);
   console.log('walk',move);moves.push(move);
   assert(move.residualMm<135&&move.ground&&move.displacementMm>150,target);
   return mark(target);
 };
 const base=await mark('arrived');
 await page.evaluate(()=>{
   const e=document.querySelector('#world'),b=document.querySelector('[data-yard="deploy"]');
   const stats=window.__station69QA.timing={};
   const rel=t=>+(t-stats.zero).toFixed(3);
   b.addEventListener('pointerdown',ev=>{
     stats.trusted=ev.isTrusted;stats.zero=ev.timeStamp;stats.dispatch=rel(performance.now());
     stats.initialStep=e.__p0SealedRead().steps;
   },{capture:true,once:true});
   b.addEventListener('click',ev=>{
     stats.clickTrusted=ev.isTrusted;stats.clickEvent=rel(ev.timeStamp);stats.clickStart=rel(performance.now());
     requestAnimationFrame(()=>{
       stats.nextRAF=rel(performance.now());const f=e.__p0Frames55().at(-1);
       const awake=()=>{const q=JSON.parse(e.dataset.m02Coach),button=document.querySelector('[data-yard="retract"]');
         return q.door&&q.fixed&&!button.hidden&&!button.disabled&&!!button.getClientRects().length};
       stats.nextActive=f.active;stats.nextSteps=f.steps;stats.nextSim=f.sim;stats.nextRapier=f.rapier;stats.nextCPU=f.frame;stats.nextRender=f.render;
       stats.nextReady=awake();stats.nextStep=e.__p0SealedRead().steps;
       const ready=()=>{if(awake())stats.enabledAt=rel(performance.now());else if(rel(performance.now())<120000)requestAnimationFrame(ready)};
       ready();requestAnimationFrame(()=>{stats.followingRAF=rel(performance.now())});
     });
   },{capture:true,once:true});
   b.addEventListener('click',()=>{stats.clickEnd=rel(performance.now())},{once:true});
 });
 await press('deploy');const open=await mark('opened','opened');
 console.log('open timing',await page.evaluate(async()=>{const obj=window.__station69QA;await obj.next();const {zero,...out}=obj.timing;return out}));
 assert(open.parts-base.parts===15&&open.bodies===base.bodies&&open.opens===1&&open.rebinds===1&&open.coachCount===15);
 const inside=await walk('aisle');assert(inside.cabin);
 await press('retract');const refused=await mark('inside-refused');assert(refused.door&&refused.blocked===inside.blocked+1);
 const windowSeat=await walk('window');assert(windowSeat.cabin);
 await press('sit');const seated=await mark('seated','seated');assert(!seated.capsule&&seated.door);
 await page.evaluate(async()=>{
   const {key,next}=window.__station69QA;
   for(const k of ['KeyQ','KeyR','Space']){key(k,true);key(k,false)}
   await next();
 });
 const kept=await mark('seated-guard');assert(kept.seat==='seated'&&!kept.queue&&!kept.capsule);
 await press('stand');const stood=await mark('stood','walk');assert(stood.cabin&&stood.ground);
 await walk('doorway');
 const edge=await walk('plate');assert(edge.deck&&!edge.cabin);
 await press('retract');const refused2=await mark('plate-refused');assert(refused2.door&&refused2.blocked===edge.blocked+1);
 const safe=await walk('safe');assert(safe.deck&&!safe.cabin);
 await press('retract');const closed=await mark('retracted','closed');
 assert(closed.parts===base.parts&&closed.bodies===base.bodies&&closed.closes===1&&closed.opens===1&&closed.rebinds===2&&closed.refusals===2&&closed.coachCount===1);
 const samples=await page.evaluate(()=>window.__station69QA.samples);
 assert(samples.length>10&&samples.length<1500);
 assert(samples.every((s,i)=>s.phase==='docked'&&s.mineEpoch===0&&s.pinned&&!s.fallback&&s.active===106&&s.solves===s.steps&&s.draw>0&&s.tri>0&&
    (!i||s.frame===samples[i-1].frame+1&&s.step-samples[i-1].step===s.steps)),'continuous frames');
 const checks={frames:samples.length,steps:samples.reduce((n,s)=>n+s.steps,0),openFrames:samples.filter(s=>s.door).length,
   active:[...new Set(samples.map(s=>s.active))],allPinned:true,fullFallbacks:0,colliderDelta:open.parts-base.parts,
   bodyDelta:open.bodies-base.bodies,rebinds:closed.rebinds,blocked:closed.blocked,solves:samples.reduce((n,s)=>n+s.solves,0)};
 const timing=await page.evaluate(()=>{const {zero,...d}=window.__station69QA.timing;return d});
 assert(timing.trusted&&timing.clickTrusted&&timing.clickEnd>=timing.clickStart&&timing.nextRAF>=timing.clickEnd&&timing.followingRAF>=timing.nextRAF&&timing.enabledAt>0);
 const columns=['frame','step','steps','solves','active','door','fixed','seat','capsule','ground','deck','cabin','tree','epoch','blocked','parts','bodies','pinned','draw','tri','mineEpoch','coachCount','refusals'];
 const frames=samples.map(s=>columns.map(k=>s[k]));
 return {rows,moves,checks,timing,columns,frames};
}
