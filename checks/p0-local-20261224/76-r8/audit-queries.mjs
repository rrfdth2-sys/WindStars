// Diagnostic-only. Compare the entire normalized query stream. Never call
// a second solve or ask the guarded pipeline to refresh for the observer.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sub=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,()=>b)};
export function adapt(code,arm,lane){
 const edit=(a,b)=>code=sub(code,a,b);
 edit('const flags = {','const tap76=globalThis.__tap76=(await import('+JSON.stringify(import.meta.url)+')).start(report,'+JSON.stringify(arm)+','+JSON.stringify(lane)+');\nconst flags = {');
 edit("      name: 'pinned-r8-world',","      name: 'pinned-r8-world',\n      transform(s,id){return tap76.patch(s,id)},");
 edit('  meter.arm();','  meter.arm();tap76.attach(phys,canvas);');
 edit('  report.state67=','  tap76.finish();report.state67=');
 if(lane==='fault'){
   const a=code.indexOf("        stepUntil('empty call'"),b=code.indexOf("      }\n    }\n  }\n  tap76.finish()",a);assert(a>0&&b>a);
   edit(code.slice(a,b),`
        tick(278,6);
        assert.equal(report.ticks,965);
        const at=q();assert(at.v>1&&at.phase==='calling'&&!at.door&&at.deck);
        const bodyPose=()=>at.handles.slice(0,2).map(h=>w.bodies.get(h).translation());
        const beforePose=bodyPose(),e=tap76.challenge();
        tick(1);const after=q();
        assert.equal(after.hold,'route-blocked-or-storage-full');
        console.error('hazard readback',after.hold,after.v,after.brake,after.travel.lastFault,after.s-at.s);
        assert.equal(after.v,at.v);assert.equal(after.brake,'emergency');assert.equal(after.travel.lastFault,null);
        assert.equal(after.s,at.s);assert.equal(after.permitted,at.permitted);assert.deepEqual(bodyPose(),beforePose);
        tick(1);const halt=q();assert.equal(halt.v,0);assert.equal(halt.travel.lastFault,'unlocked');
        assert.equal(halt.s,at.s);assert.deepEqual(bodyPose(),beforePose);
        assert(button('deploy').disabled&&button('stand').disabled);
        tick(7);assert.deepEqual(bodyPose(),beforePose);assert.equal(q().s,at.s);assert.equal(q().v,0);assert(!q().door&&q().deck);
        report.end72={legacy:keysOK(),phase:q().phase,reason:q().hold,speed:at.v,advance:after.s-at.s,
          at:at.tick,emergencyAt:after.tick,arm:after.brake,readback:after.v,haltAt:halt.tick,v:halt.v,bodiesStill:true,held:9,permitDelta:after.permitted-at.permitted,
          receiver:q().receiver,door:q().door,ground:q().ground,buffers:canvas.__p0SealedRead().buffers,active:p0().active,
          fallback:p0().fallback,details:e};
        assert.equal(report.end72.legacy,8);
`);
   edit("assert.equal(q.travel.lastFault,'unlocked');","assert.equal(q.travel.lastFault,q.tick===966?null:'unlocked');");
   edit("assert.equal(q.v,0);assert.equal(q.s,prior.s);","assert.equal(q.v,q.tick===966?prior.v:0);assert.equal(q.s,prior.s);");
   edit("assert.equal(q.hold,'user-stop')","assert.equal(q.hold,'route-blocked-or-storage-full')");
   edit("assert(!q.door&&q.legs===1&&q.lock&&q.seat.phase==='seated'&&!q.seat.capsule);","assert(!q.door&&!q.legs&&!q.lock&&q.seat.phase==='walk'&&q.seat.capsule);");
   edit("if(q.hold)assert(mode72==='brake'&&q.hold==='user-stop',q.hold);","if(q.hold)assert(q.hold==='route-blocked-or-storage-full',q.hold);");
 }
 return code;
}
export function start(report,arm,lane){
 const d=report.inspect76={arm,lane,counts:{},queries:{},samples:{},hardware:{},local:{calls:0,broad:0,fine:0,ties:0,broadTests:0,fineTests:0,broadHit:0,fineHit:0}};
 const tick=()=>report.ticks+1,selected=()=>tick()>=687&&tick()<=1377;
 const seen=()=>[708,800,965,1090,1200,1352].includes(tick());
 const sample=()=>d.samples[tick()]??={changed:[],demand:[],points:[]};
 let phys,canvas,rig,point,challengeActive=false;
 const trace=createHash('sha256'),order=createHash('sha256');
 const add=(k,n=1)=>d.counts[k]=(d.counts[k]??0)+n;
 function label(c){
   return c===phys.capsule?'player':rig.physical.get(c.handle)?.id.split('.').slice(-4).join('.')??('other/'+c.parent()?.bodyType()+'/'+c.shapeType());
 }
 function patch(s,id){
   if(id.endsWith('/world/local-index.ts')){
     s=sub(s,'if(++changes>256)return false;', 'globalThis.__tap76.change(c,old,j,p,q);if(++changes>256)return false;');
     s=sub(s,'        return false;\n      }\n      return true;\n    }))return;', '        globalThis.__tap76.demand(c,name);return false;\n      }\n      return true;\n    }))return;');
     return s;
   }
   if(!id.endsWith('/cartography/m02-transfer-native-fixture.ts'))return;
   const call=arm==='B'?'const blocks=occupied(id,stock);':'const blocks=occupied(id);';
   s=sub(s,call,'globalThis.__tap76.begin(id,'+(arm==='B'?'!!stock':'false')+');'+call+'globalThis.__tap76.end(id,blocks,points[id]!.stage);');
   s=sub(s,' return {group,ground,soil,physical,points,receiverBuffer,',
     ' globalThis.__tap76.register({physical,travel,world,points,request,occupied,railFrame,modes,R,feedback,stock:'+(arm==='B'?'emptyStock76':'()=>undefined')+'});\n return {group,ground,soil,physical,points,receiverBuffer,');
   if(arm==='B'){
     s=sub(s,'       if(rejected){occupStats.broadRejects++;','       if(near)globalThis.__tap76.direct(true,bound.p,bound.rot,bound.shape,near,stock!.length);if(rejected){occupStats.broadRejects++;');
     s=sub(s,'       if(occupScoped)occupStats.fineTests++;','       if(hits)globalThis.__tap76.direct(false,p,f.q,shape,hits,near!.length);if(occupScoped)occupStats.fineTests++;');
   }
   return s;
 }
 function record(name,args,result,local){
   if(!selected()||challengeActive)return;
   const shape=name==='intersectionWithShape',broad=!!point&&shape&&args[2].halfExtents.x!==.23;
   const arg=shape?args.slice(0,3):name==='castShape'?args.slice(0,7):args.slice(0,3);
   const end=shape?(broad?!!result:result?.handle):[result?.collider?.handle,result?.timeOfImpact??result?.time_of_impact,
       result?.normal??result?.normal1,result?.normal2,result?.witness1,result?.witness2,result?.featureType,result?.featureId];
   const k=point?point+(broad?'/broad':'/fine'):name;
   const x=d.queries[k]??={reads:0,hit:0,world:0};x.reads++;if(result)x.hit++;if(!local)x.world++;
   trace.update(JSON.stringify([tick(),k,arg,end])+'\n');
 }
 function attach(p,c){
   phys=p;canvas=c;const w=p.world;
   for(const name of ['castRay','castRayAndGetNormal','intersectionWithShape','castShape']){
     const fn=w[name];w[name]=function(...args){const r=fn.apply(this,args);record(name,args,r,false);return r};
   }
 }
 function challenge(){
   challengeActive=true;
   const {world:w,travel,points,physical,request,feedback,stock,occupied,railFrame,modes,R}=rig;
   const live=feedback('east'),c=travel.passenger.c[0],other=points.west.pin;
   assert.equal(live.occupied.length,2);assert.equal(request('east','store'),false);
   assert.equal(points.east.stage,'dock');assert.equal(points.east.goal,0);
   const rows=stock(),checks={};
   if(arm==='B'){
     assert.equal(rows?.length,3);
     const compare=()=>assert.deepEqual(occupied('east',stock()).map(label),occupied('east').map(label));
     const tag=physical.get(other.handle),tag0=physical.get(c.handle);
     for(const [k,entry] of [['fourthVehicle',{id:'test',group:'vehicle'}],['intrusion',{id:'test',group:'intrusion'}]]){
       try{physical.set(other.handle,entry);assert.equal(stock(),undefined);compare();checks[k]=true}finally{physical.set(other.handle,tag)}
     }
     try{physical.set(c.handle,{id:'unknown',group:'vehicle'});assert.equal(stock(),undefined);compare();checks.identity=true}
     finally{physical.set(c.handle,tag0)}
     try{travel.passenger.c[0]=other;assert.equal(stock(),undefined);compare();checks.roster=true}
     finally{travel.passenger.c[0]=c}
     assert.equal(stock().length,3);
   }
   const path=modes.east,f=railFrame(path.old.at(path.at+2.5)),p=f.p.clone().addScaledVector(f.u,1.03);
   const hazard=w.createCollider(R.ColliderDesc.cuboid(.09,.08,.09).setTranslation(p.x,p.y,p.z));
   w.updateSceneQueries();assert(!physical.has(hazard.handle)&&hazard.isEnabled()&&!hazard.isSensor());
   assert.equal(stock(),undefined);
   const hit=w.intersectionWithShape(p,f.q,new R.Cuboid(.19,.79,1.12),undefined,undefined,undefined,undefined,h=>h===hazard);
   assert.equal(hit,hazard);
   assert.equal(w.colliders.len(),21794);
   return {checks,occupants:live.occupied.length,rejected:true,goal:points.east.goal,stage:points.east.stage,
     hazardSolid:true,externalHit:true,parts:w.colliders.len(),localRejected:!stock()};
 }
 return {patch,attach,challenge,register(value){rig=value},
   begin(id,valid){point=id;if(selected()&&valid)d.local.calls++},
   end(id,blocks,stage){
     point=undefined;if(!selected())return;
     add('prepare/'+id+'/'+stage+'/'+blocks.map(label).join('+'));order.update(JSON.stringify([tick(),id,blocks.map(c=>c.handle),stage])+'\n');
     if(seen())sample().points.push({id,blocks:blocks.map(label),stage});
   },
   direct(broad,p,q,shape,hits,n){
     if(!selected()||challengeActive)return;
     assert(point);const k=broad?'broad':'fine',z=d.local;
     z[k]++;z[k+'Tests']+=n;if(hits.length)z[k+'Hit']++;
     if(!broad&&hits.length>1){z.ties++;return}
     record('intersectionWithShape',[p,q,shape],hits[0]?.c,true);
   },
   change(c,old,j,p,q){
     if(!selected())return;
     const k=label(c);add('change/'+k);
     if(seen())sample().changed.push({id:k,mm:+(1000*Math.hypot(old[j]-p.x,old[j+1]-p.y,old[j+2]-p.z)).toFixed(4),rotation:old[j+3]!==q.x||old[j+4]!==q.y||old[j+5]!==q.z||old[j+6]!==q.w});
   },
   demand(c,name){
     if(!selected())return;
     const stack=new Error().stack.split('\n').filter(x=>x.includes('/src/')).map(x=>x.split(' at ')[1].replace(/[^ (]*\/src\//g,'')).slice(5,8);
     const id=label(c),key=[point?'prepareFixed/'+point:'later',id,name,stack.map(s=>s.split(' (')[0]).join(' <- ')].join('/');
     d.hardware[key]=(d.hardware[key]??0)+1;
     if(seen())sample().demand.push({id,name,stack});
   },
   finish(){
     d.trace=trace.digest('hex');d.order=order.digest('hex');
     console.error('normalized',d.trace,d.order,d.queries,d.local,d.hardware);
   }
 };
}
