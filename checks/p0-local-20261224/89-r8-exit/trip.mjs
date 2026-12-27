// Production buttons only. Original 69 doorway projections and landing errors.
import assert from 'node:assert/strict';
import {writeFileSync as write} from 'node:fs';
import {join} from 'node:path';
export async function trip({version,page,press,walk:outside,log,report,out}){
 const moves=report.moves=[];
 const mark=async(label,expect='',min=0)=>{
   const x=await page.evaluate(async({expect,min})=>{
     const a=window.qa89;
     for(let i=0;i<1600;i++){
       await a.next();
       const t=a.q(),s=a.status();
       if(t.hold||!t.same||!t.receiver||t.donor||t.shaft!==null||s.old!==8||!a.frames.at(-1)?.safe)throw Error('guard '+JSON.stringify(s));
       if(s.step-a.clicks.at(-1).at<min)continue;
       if(!expect||s.phase===expect||s.seat===expect&&(!s.cap||s.ground)||expect==='open'&&s.door&&s.fixed||expect==='closed'&&!s.door&&!s.fixed)
         return {...s,brake:t.brake,zone:t.berth,point:t.point,queue:t.queued,track:t.travel.motion83};
     }
     throw Error('timeout '+expect);
   },{expect,min});
   log(label,x);
   const post=report.events.some(e=>e.name==='outbound');
   if(version==='83'&&post)assert(x.reason==='new-attachment'&&x.active===7784&&x.masked===0,label);
   else assert(!x.reason&&x.active===106&&x.masked>0&&x.bypass===0,label);
   return x;
 };
 const walk=async target=>{
   const move=await page.evaluate(async target=>{
     const e=document.querySelector('#world'),{key,next,status:read}=window.qa89;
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
   log('walk',move);moves.push(move);
   assert(move.residualMm<135&&move.ground&&move.displacementMm>150,target);
   return mark(target);
 };

 await press('deploy');const open=await mark('open','open');
 assert(open.parts===21808&&open.cohort===1&&open.members===15);
 const inside=await walk('aisle');assert(inside.cabin);
 await press('retract');const lock=await mark('refusal1');assert(lock.door&&lock.blocked===inside.blocked+1);
 const windowSeat=await walk('window');assert(windowSeat.cabin);
 await press('sit');const seat=await mark('seated','seated');assert(!seat.cap&&seat.door);
 await page.evaluate(async()=>{const {key,next}=window.qa89;for(const k of ['KeyQ','KeyR','Space']){key(k,true);key(k,false)}await next()});
 const kept=await mark('seat-guard');assert(!kept.cap&&kept.seat==='seated'&&!kept.queue);
 await press('depart');const start=await mark('outbound','outbound',31);
 assert(start.lock&&!start.door&&!start.cap&&start.seat==='seated'&&start.v>0&&start.parts===21809);
 const east=await mark('east','east');
 assert(east.lock&&!east.door&&!east.cap&&east.v===0&&east.brake==='brake'&&east.zone==='surface'&&east.legs===2);
 assert.deepEqual([...east.buttons].sort(),['return','vista']);
 await press('return');const moving=await mark('inbound','inbound',31);assert(moving.lock&&moving.v>0&&moving.legs===2);
 const station=await mark('home','docked');
 assert(station.door&&!station.lock&&station.fixed&&station.v===0&&station.brake==='brake'&&station.zone==='platform'&&station.legs===3&&station.seat==='seated');
 assert(!station.track.surveyMiss&&station.track.surveys===3);
 await press('stand');const stood=await mark('stood','walk');assert(stood.cabin&&stood.ground&&stood.cap);
 await walk('doorway');const edge=await walk('plate');assert(edge.deck&&!edge.cabin);
 await press('retract');const lock2=await mark('refusal2');assert(lock2.door&&lock2.blocked===edge.blocked+1);
 const safe=await walk('safe');assert(safe.deck&&!safe.cabin);
 await press('retract');const closed=await mark('closed','closed');
 assert(closed.parts===21793&&closed.ground&&closed.cap&&closed.deck&&!closed.lock&&closed.blocked===2&&!closed.leaves);
 if(version==='85')assert(closed.cohort===4&&closed.members===1&&!closed.live&&!closed.coach.live&&closed.coach.released===1&&!closed.coach.failure);
 const post=await mark('idle84','docked',84);
 assert(post.ground&&post.cap&&post.deck&&!post.door&&!post.lock&&post.parts===21793&&post.v===0&&!post.leaves&&post.buttons.includes('deploy'));
 const longer=await mark('idle240','docked',240);
 assert.equal(longer.dist,closed.dist);
 const trace=await page.evaluate(()=>{const {ticks,frames,keys,clicks}=window.qa89;return {ticks,frames,keys,clicks}});
 write(join(out,'first.json'),JSON.stringify(trace),{flag:'wx'});
 await outside('return-gate',1,'gate');await outside('down',0,-4.1);await outside('outside',0,-12.8);
 const rest=await mark('out-of-station');assert(rest.ground&&rest.cap&&!rest.buttons.length);
 await outside('approach',0,-4.1);await outside('align-again',1,'gate');await outside('up-again',0,-.25);
 await outside('berth-again',1,'atCoach');await outside('platform-again',0,0);
 const second=await mark('available');assert(second.ground&&second.deck&&second.buttons.includes('deploy'));
 assert(!second.buttons.includes('call')&&!second.buttons.includes('passenger'));
 await press('deploy');const reopened=await mark('reopened','open');
 assert(reopened.parts===21808&&reopened.ground&&reopened.deck);
 await press('retract');const reclosed=await mark('reclosed','closed',84);
 assert(reclosed.parts===21793&&reclosed.ground&&reclosed.deck&&reclosed.cap&&reclosed.old===8&&reclosed.dist===closed.dist);
 if(version==='85')assert(reclosed.members===1&&reclosed.cohort===6&&!reclosed.live&&!reclosed.leaves);
}
