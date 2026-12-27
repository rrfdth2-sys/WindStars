// Only the shaft, measured end steels and already mounted return geometry.
// Synthetic centered shell and seated inputs. No driving, route grant or player transfer.
 const {buildShaftLeads}=await v.ssrLoadModule('/studio/forge/m02-shaft-leads.ts');
 const {mountM02LoadedLiftDevice}=await mod('cartography/m02-loaded-lift-device');
 const {loadedThroughRail}=await mod('cartography/m02-lift-through');
 const {mountRailTrack}=await mod('cartography/rail-fixed-track');
 const {mountMeasuredRunningHeads}=await mod('cartography/m02-measured-heads');
 const get=k=>JSON.parse(read(join(root,'studio/examples/m02',k+'.json')));
 const pair=buildShaftLeads(get('tide-ledge.route').map.runs[0],get('silver-ridge.route').map.runs[0],get('ridge-tide-link.recipe'));
 const {g,c,plan}=pair;
 const entry=read(join(root,'src/cartography/m02-shaft-entry.ts'),'utf8');
 const extract=(a,b)=>{
   const n=entry.indexOf(a),m=entry.indexOf(b,n);
   assert(n>=0&&m>n);return entry.slice(n,m)
 };
 const lay=extract(' function lay(lane:Lane',' const take=pair.takeoffM');
 const check=extract(' let portRays=0,headRays=0,maxEndGap=0;', ' const short=high.lane');
 const source=lay+'\nconst low=lay(pair.bottom.lane,"m02.shaft-low",0),high=lay(pair.surface.lane,"m02.shaft-high",1);\n'+check+'\nreturn {installed,info:()=>({portRays,maxEndGap,heads:[low.heads.size,high.heads.size]})};';
 const code=req('esbuild').transformSync('function rig(){'+source+'}',{loader:'ts',target:'es2022'}).code;
 const group=new T.Group(),device=mountM02LoadedLiftDevice(group,w,c,g,plan),up=new V(0,1,0);
 const bindings={pair,g,c,R,T,V,device,world:w,geometry:new T.BoxGeometry(1,1,1),tone:color=>new T.MeshLambertMaterial({color}),root:group,owned:new Map(),up,down:new V(0,-1,0),mountRailTrack,mountMeasuredRunningHeads,railFrame};
 const {installed,info}=Function(...Object.keys(bindings),code+';return rig()')(...Object.values(bindings));
 assert(device.labSupportSurvey().positive&&device.auditExternalStroke().hits.length===0);
 const cartId='m02.ridge-tide.loaded',canvas={dataset:{}};
 const rail=loadedThroughRail({low:pair.bottom.lane,high:pair.surface.lane,center:g.center,deckLength:c.deckLengthM,world:w,lift:device,startM:1.8,finishM:pair.surface.lane.lengthM-1,commissionedUpperM:pair.surface.lane.lengthM-1,installed,canvas,axis:{forward:g.forward,cartId,deckId:plan.id+'.deck'}});
 const f0=()=>railFrame(rail.line.routes.main.at(rail.seam)),pose=f=>f.p.clone().addScaledVector(f.u,.63);
 const body=w.createCollider(R.ColliderDesc.cuboid(1.2,.36,.65).setTranslation(...pose(f0()).toArray()).setRotation(f0().q));
 const begin=w.colliders.len(),original=body.handle,far=new V(...g.center).addScaledVector(up,90);
 w.updateSceneQueries();const tape=createHash('sha256'),stages=[],moving=[0,0],delta=[0,0];
 let seated=false,requested=false,previous='',upAt=0,end=0;
 for(let n=1;n<=6600;n++){
  const f=f0(),seat=f.p.clone().addScaledVector(f.u,1);
  rail.step(1/60,{s:rail.seam,v:0,arm:'brake',position:f.p,seat,actor:seated?seat:far,seated,body,...(seated?{}:{emptyGrant:true,emptyStart:n===1})});
  const t=JSON.parse(canvas.dataset.m02LiftRide),q=device.fixtures(),now=f0();
  if(now.p.y!==f.p.y){body.setTranslation(pose(now));body.setRotation(now.q);w.updateSceneQueries()}
  w.step();
  assert(w.colliders.len()===begin&&body.isValid()&&body.isEnabled()&&body.handle===original&&!body.isSensor());
  assert(t.ports.every(Boolean)&&t.phase!=='fault'&&!t.movingWithPin&&t.deckFit);
  assert(Math.abs(body.translation().y-pose(now).y)<.00001);
  if(t.dy!==0){
   moving[+seated]++;delta[+seated]+=t.dy;
   assert(t.owner===cartId&&t.rider===seated&&t.brake==='brake'&&t.custody==='deck'&&!t.permit);
   if(!seated)assert(t.empty&&t.emptyGrant);
   assert(q.gateClosed.every(Boolean)&&q.allBoltsClear&&q.chockLocked&&!q.chockClear&&!t.pins.some(Boolean)&&!t.gate.some(Boolean));
  }
  const key=[t.phase,t.side,t.rider,t.permit].join('/');
  if(previous!==key){previous=key;stages.push([n,key]);console.error(n,key)}
  tape.update(JSON.stringify([n,t.phase,t.side,t.rider,t.permit,t.gate,t.pins,t.y,t.v,t.dy,t.owner,t.ports,q.gateClosed,q.chockLocked,q.allBoltsClear]));
  if(!seated&&t.phase==='dock'&&t.side==='high'&&t.permit){upAt=n;seated=true}
  else if(seated&&!requested&&rail.available()){assert(rail.request());requested=true}
  else if(seated&&requested&&t.phase==='dock'&&t.side==='low'&&t.permit){end=n;break}
 }
 assert(end>upAt&&upAt>3000);
 assert.deepEqual(moving,[3019,3019]);
 assert(Math.abs(delta[0]-c.measuredRiseM)<1e-6&&Math.abs(delta[1]+c.measuredRiseM)<1e-6);
 const proof={mode,source:sha(entry),headCode:sha(lay),installedCode:sha(check),stock:report.stock.actual,steps:end,upAt,moving,delta,stages,hash:tape.digest('hex'),...info(),captured:requested,movingWithPin:0,permitAtLow:true};
 write(out,JSON.stringify(proof,null,2)+'\n');console.log('SHAFT',end,moving,proof.hash)
}finally{phys?.world.free();await v.close()}
