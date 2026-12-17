import {createServer} from 'vite';
import {readFileSync as read,writeFileSync as write, readdirSync} from 'node:fs';
import * as T from 'three';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {join,dirname} from 'node:path';
import {createHash} from 'node:crypto';
const raw=read(process.argv[2]),D=JSON.parse(raw),digest=createHash('sha256').update(raw).digest('hex');
globalThis.location={search:'?studio=2'};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:D,id:'creekwind',start:D.find(x=>x.id==='creekwind').start})};
const es=join(dirname(createRequire(import.meta.url).resolve('@dimforge/rapier3d-compat')),'rapier.es.js');
const v=await createServer({resolve:{alias:{'@dimforge/rapier3d-compat':es}},configFile:false,logLevel:'error',appType:'custom',server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
try{
 const {height,path,reserved}=await v.ssrLoadModule('/src/land.ts');
 const {withinWorld}=await v.ssrLoadModule('/src/cartography/active.ts');
 const {waters}=await v.ssrLoadModule('/src/cartography/water/map.ts');
 const {plants,stones}=JSON.parse(read('src/world/plots.json'));
 const objects=[...plants.map(([x,z,d])=>[x,z,1.45*d+.35]),...stones.map(([x,z,d])=>[x,z,.85*d+.3])];
 const cells=new Map();
 const k=(x,z)=>x+','+z;
 const grid=(x,z)=>{const i=Math.round(x),j=Math.round(z),key=k(i,j);let p=cells.get(key);if(!p){const y=height(i,j),blocked=!withinWorld(i,j)||!!reserved(i,j,2.5)||path(i,j)<4||!!waters.surface(i,j,10.35)||objects.some(([a,b,r])=>Math.abs(i-a)<r+2&&Math.abs(j-b)<r+2&&Math.hypot(i-a,j-b)<r+2);p=[y,blocked];cells.set(key,p);}return p};
 const score=[], partial=[];
 for(let x=-180;x<=175;x+=5)for(let z=-180;z<=175;z+=5){
  const [hy,off]=grid(x,z);if (off||hy<2)continue;
  for(let ai=0;ai<16;ai++){
   const a=ai*Math.PI/16,dx=Math.cos(a),dz=Math.sin(a);
   for(const len of [72,90,110,130,150,165,180]){
    const [ey,eo]=grid(x+len*dx,z+len*dz);if(eo||ey<2||Math.abs(ey-hy)/(len-25)>.036)continue;
    let max=-Infinity,min=Infinity,deep=0,ok=true;
    for(let t=0;t<=len;t+=3){const [g,no]=grid(x+t*dx,z+t*dz);const y=hy+(ey-hy)*Math.max(0,Math.min(1,(t-12)/(len-24)));
      if(no||g-y>4||y-g>10){ok=false;break}max=Math.max(max,y-g);min=Math.min(min,y-g);deep+=(y-g)>2;}
    if(ok&&max-min>1.5) (len>=150?score:partial).push({x,z,dx,dz,len,hy,ey,min,max,deep,score:-min+Math.abs(3.75-max)*.3+Math.abs(deep-4)*.07});
   }
  }
 }
 console.log(JSON.stringify({digest,score:score.sort((a,b)=>a.score-b.score).slice(0,40),partial:partial.sort((a,b)=>b.len-a.len||a.score-b.score).slice(0,12),grid:cells.size},null,2));

 const {compileFixedRailLane}=await v.ssrLoadModule('/src/cartography/rail-line.ts');
 const protectedAt=(x,z)=>!withinWorld(x,z)||!!reserved(x,z,1)||path(x,z)<2.4||!!waters.surface(x,z,10.35)||objects.some(([a,b,r])=>(x-a)**2+(z-b)**2<r*r);
 const out=[];
 for(const a of [...score,...partial].filter(c=>c.min>-.6)){
  for(const drift of [1.8,-1.8,2.7,-2.7])for(const lift of [.52,.85,1.1]){
   const {x,z,dx,dz,len,hy,ey}=a;const l=len-36, rise=ey-hy;
   const point=(t,y,j=0)=>[x+t*dx-j*dz,y,z+t*dz+j*dx];
   const origin=hy+lift,high=ey+lift;
   // Tangent to middle bulge is actually bent at its endpoints. Add
   // five Hermite pieces with matching tangent to the flat common berths.
   function at(t){const u=Math.max(0,Math.min(1,(t-18)/l)),w=drift*Math.sin(Math.PI*u)**2;
    return point(t,origin+rise*u*u*(3-2*u),w);
   }
   function der(t){const u=Math.max(0,Math.min(1,(t-18)/l)),w=drift*Math.PI*Math.sin(2*Math.PI*u)/l;
    return [dx-dz*w,rise*6*u*(1-u)/l,dz+dx*w];
   }
   const t=[0,18,18+l/3,18+2*l/3,len-18,len],edges=t.slice(1).map((b,i)=>{const a=t[i],dt=(b-a)/3,p=at(a),q=at(b),d=der(a),e=der(b);
     return {id:'m02.passenger.lab.e'+i,bankDeg:0,points:[p,p.map((x,k)=>x+dt*d[k]),q.map((x,k)=>x-dt*e[k]),q]};});
   let ln;try{ln=compileFixedRailLane('main',edges,.04,40,8,5)}catch{continue}
   let fail=0,min=Infinity,max=-Infinity,highN=0,idx=0;
   for(let s=0;s<ln.lengthM;s+=.32){
    const p=ln.at(s),[x,y,z]=p.position,[tx,,tz]=p.tangent;
    for(const j of [-1.38,-.9,0,.9,1.38]){
     const X=x-j*tz,Z=z+j*tx;
     const gap=y-.18-height(X,Z);
     min=Math.min(min,gap); max=Math.max(max,gap);
     if(j===0&&gap>2)highN++;
     fail+=protectedAt(X,Z)||gap<.03||gap>6;idx++;
    }
   }
   if(fail<30)out.push({len,arc:ln.lengthM,fail,min,max,idx,highN,lift,drift,x,z,dx,dz,edges});
  }
 }


 const selected=out.find(c=>c.fail===0&&c.x===-80&&c.z===15&&c.drift===2.7&&c.lift===.85);
 assert(selected);
 assert.equal(digest,'6644c4fca4abf56598e3be3bc54091fb0999768163c0af5066cb312a33710204');
 const {SURFACE_PASSENGER_PROFILE:stock,vehicleClearance}=await v.ssrLoadModule('/src/cartography/m02-vehicle-profile.ts');
 const {createRailCart}=await v.ssrLoadModule('/src/cartography/rail-cart.ts');
 const {mountRailTrack}=await v.ssrLoadModule('/src/cartography/rail-fixed-track.ts');
 const {mountMeasuredRunningHeads}=await v.ssrLoadModule('/src/cartography/m02-measured-heads.ts');
 const {railFrame}=await v.ssrLoadModule('/src/cartography/rail-volume.ts');
 const R=(await v.ssrLoadModule(es)).default;await R.init();
 const {edges}=selected,ln=compileFixedRailLane('main',edges,.04,40,8,5), id='m02.passenger.surface-lab';
 const route={schema:'windstars.rail.gameplay.v1',id,gaugeM:stock.gaugeM,maxGrade:.04,routes:{main:ln,siding:ln},switchM:1e9,homeM:8};
 const w=new R.World({x:0,y:-9.81,z:0}), draw=new T.Group(), parts=[];
 mountRailTrack(route,[],()=>false,true,null,p=>{if(p.kind!=='support')parts.push(p)},draw);
 const rails=mountMeasuredRunningHeads(w,route,parts);
 const q=(x,z)=>{
  const a=Math.floor(x),b=Math.floor(z),i=x-a,j=z-b;
  return i+j<=1?(1-i-j)*height(a,b)+i*height(a+1,b)+j*height(a,b+1):
    (i+j-1)*height(a+1,b+1)+(1-i)*height(a,b+1)+(1-j)*height(a+1,b);
 };
 const foot=(x,z,width)=>{
   const rows=[];
   for(const a of [-width/2,0,width/2])for(const b of [-width/2,0,width/2]){
     assert(!protectedAt(x+a,z+b),'protection at dry footing');
     rows.push(q(x+a,z+b));
   }
   return {low:Math.min(...rows),high:Math.max(...rows)};
 };
 const box=(id,p,q,size)=>({id,center:p.toArray(),rotation:q.toArray(),size});
 const put=a=>w.createCollider(R.ColliderDesc.cuboid(...a.size.map(x=>x/2)).setTranslation(...a.center).setRotation(new T.Quaternion(...a.rotation)));
 const identity=new T.Quaternion(),V=T.Vector3,works=[];
 const pier=(id,x,z,top,width=1)=>{
   const f=foot(x,z,width),bottom=f.low-.16;
   assert(top>=f.high-.12&&top-bottom<=6);
   const h=top-bottom; if(h<.12)return;
   works.push(box(id,new V(x,(bottom+top)/2,z),identity,[width,h,width]));
 };
 // Twin beams sit on crossheads over actual dry foundations every 4.3m.
 const n=Math.ceil(ln.lengthM/4.3),span=ln.lengthM/n;
 let bridgePiers=0;
 for(let k=0;k<=n;k++){
   const f=railFrame(ln.at(k*span)),y=f.p.y-.27;
   works.push(box('crosshead-'+k,f.p.clone().setY(y-.05),f.q,[1.02,.12,2.35]));
   for(const side of [-1,1]){
    const a=f.p.clone().addScaledVector(f.right,side*.65);
    if(y-q(a.x,a.z)>2)bridgePiers++;
    pier('pier-'+k+'-'+side,a.x,a.z,y-.1,.68);
   }
   if(k===0)continue;
   for(const side of [-1,1]){
    const p=railFrame(ln.at((k-1)*span)),a=p.p.clone().addScaledVector(p.right,side*.65).addScaledVector(p.u,-.18),
      b=f.p.clone().addScaledVector(f.right,side*.65).addScaledVector(f.u,-.18);
    const mid=railFrame(ln.at((k-.5)*span)),c=a.clone().lerp(b,.5);
    works.push(box('beam-'+k+'-'+side,c,mid.q,[a.distanceTo(b)+.03,.18,.56]));
   }
 }
 assert(bridgePiers>2);
 const berths=[];
 for(const [name,s] of [['west',8],['east',ln.berthM]]){
   const f=railFrame(ln.at(s));assert(Math.abs(f.f.y)<1e-6);
   const half=6,side=[-1,1].find(dir=>[-half,-3,0,3,half].every(x=>[1.45,2.16,2.82].every(y=>{
    const p=f.p.clone().addScaledVector(f.f,x).addScaledVector(f.right,dir*y);
    return !protectedAt(p.x,p.z)&&p.y+.60-q(p.x,p.z)>.10&&p.y+.60-q(p.x,p.z)<5.85;
   })));
   assert(side,'no safe dry platform '+name);
   const p=f.p.clone().addScaledVector(f.right,side*2.15);
   works.push(box(name+'-berth',p.clone().addScaledVector(f.u,.525),f.q,[12,.15,1.40]));
   for(const u of [-5.5,-2.7,0,2.7,5.5]){
    const a=p.clone().addScaledVector(f.f,u);
    pier(name+'-berth-support-'+u,a.x,a.z,p.y+.45,.68);
   }
   berths.push({id:id+'.'+name,sM:s,side,center:p.toArray(),lengthM:12,platformTopAboveRailM:.60-.206,terminusGapM:Math.min(s,ln.lengthM-s),publicRoute:false});
 }
 // Exact unique bearing chain per span, not clearance substituted for support.
 const civilGuard=(all)=>{
   const by=new Map(all.map(e=>[e.id,e]));
   assert.equal(by.size,all.length);
   for(let k=0;k<=n;k++){
    const h=by.get('crosshead-'+k);assert(h,'missing crosshead '+k);
    for(const side of [-1,1]){
     const footing=by.get('pier-'+k+'-'+side);assert(footing,'missing footing '+k+' '+side);
     assert(Math.abs(footing.center[1]+footing.size[1]/2-(h.center[1]-h.size[1]/2))<.012,'footing/crosshead disconnected');
     if(k){const beam=by.get('beam-'+k+'-'+side);assert(beam&&beam.size[0]>=span-.02&&beam.size[0]<=span+.08,'missing/short span '+k);}
    }
   }
 };
 civilGuard(works);
 assert.throws(()=>civilGuard(works.filter(e=>e.id!=='pier-6-1')),/missing footing/);
 const railDigest=createHash('sha256').update(JSON.stringify(edges)).digest('hex');
 // Scan authored surface corridors and the protected physical range (no new terrain cuts).
 const oldTracks=[];
 for(const file of readdirSync('studio/examples/m02').filter(x=>x.endsWith('.route.json'))){
  const a=JSON.parse(read('studio/examples/m02/'+file));
  for(const r of (a.map?.runs??[]))for(const e of (r.edges??[])){
   for(let i=0;i<=24;i++){
    const u=i/24,t=1-u;oldTracks.push([e.id,...e.points[0].map((_,j)=>t*t*t*e.points[0][j]+3*t*t*u*e.points[1][j]+3*t*u*u*e.points[2][j]+u*u*u*e.points[3][j])]);
   }
  }
 }
 let oldTrackMargin=Infinity,protectChecks=0;
 const groundMin=selected.min;
 for(let s=0;s<=ln.lengthM;s+=.22){
   const f=railFrame(ln.at(s));
   for(const u of [-1.55,-.78,0,.78,1.55]){
    const a=f.p.clone().addScaledVector(f.right,u);
    assert(!protectedAt(a.x,a.z));
    assert(a.y-.18-q(a.x,a.z)>.045);
    protectChecks++;
   }
   for(const [,x,y,z] of oldTracks)if(Math.abs(y-f.p.y)<3)oldTrackMargin=Math.min(oldTrackMargin,Math.hypot(x-f.p.x,z-f.p.z));
 }
 assert(oldTracks.length>40&&oldTrackMargin>3.5);
 const bodies=stock.cells.map(x=>({d:x.centerSM,y:.206+(2.60+x.bottomAboveRailM)/2,shape:new R.Cuboid(x.lengthM/2,(2.60-x.bottomAboveRailM)/2,stock.halfSweepM),ax:x.bogies.flatMap(b=>b.axlesM.map(i=>b.centerM+i+x.centerSM))}));
 const shapeCast=(a,b,probe=.022)=>{
   for(const {d,y,shape} of bodies){
     const p=railFrame(ln.at(a+d)),q=railFrame(ln.at(b+d)),from=p.p.clone().addScaledVector(p.u,y),to=q.p.clone().addScaledVector(q.u,y);
     const h=w.castShape(from,p.q,to.clone().sub(from),shape,probe,1,true)||w.intersectionWithShape(to,q.q,shape);
     if(h)return h;
   }
 };
 const vp=[],ti=[],ax=-88,az=8,nx=80,nz=80;
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=i+ax,z=j+az;vp.push(x,height(x,z),z);}
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+nx+1;ti.push(a,b,a+1,b,b+1,a+1);}
 const terrainCollider=w.createCollider(R.ColliderDesc.trimesh(new Float32Array(vp),new Uint32Array(ti)));
 works.forEach(put);w.updateSceneQueries();
 let groundedSupports=0;
 for(const a of works.filter(e=>e.id.includes('support')||e.id.startsWith('pier-'))){
    const [x,y,z]=a.center,h=a.size[1]/2,origin=new V(x,y+h+.15,z);
    const hit=w.castRayAndGetNormal(new R.Ray(origin,new V(0,-1,0)),2*h+.3,true,undefined,undefined,undefined,undefined,c=>c.handle===terrainCollider.handle);
    assert(hit&&origin.y-hit.timeOfImpact>=y-h+.10&&origin.y-hit.timeOfImpact<=y+h+.16);
    groundedSupports++;
 }

 const wheel=(s)=>{
   const f=railFrame(ln.at(s));
   for(const sign of [-1,1]){
    const p=f.p.clone().addScaledVector(f.right,sign*route.gaugeM/2).addScaledVector(f.u,.34);
    const h=w.castRayAndGetNormal(new R.Ray(p,f.u.clone().negate()),.18,true);
    assert(h&&Math.abs(h.timeOfImpact-(.34-.206))<.009&&f.u.dot(h.normal)>.95);
   }
 };
 const tail=stock.halfLongM+stock.stopBufferM,from=route.homeM,to=ln.berthM;
 let sweepChecks=0,wheelChecks=0;
 for(let a=from;a<=to;a+=.09){
   for(const d of [-.26,-.13,.13,.26]){
    const b=Math.max(from,Math.min(to,a+d));assert(!shapeCast(a,b),a+' clearance');sweepChecks++;
   }
   for(const body of bodies)for(const off of body.ax){wheel(a+off);wheelChecks+=2;}
 }
 const geom={place:'surface',gaugeM:route.gaugeM,minRadiusM:Math.min(...ln.edges.map(e=>e.radius??Infinity)),
   absMaxGrade:Math.max(...ln.edges.map(e=>e.grade)),absMaxBankDeg:0,halfWidthM:stock.halfSweepM,topAboveRailM:stock.topSweepAboveRailM,verifiedSweep:true};
 assert.equal(vehicleClearance(stock,geom),'PASS');
 assert.equal(vehicleClearance(stock,{...geom,gaugeM:1.435}),'WRONG_GAUGE');
 assert.equal(vehicleClearance(stock,{...geom,verifiedSweep:false}),'UNPROVEN_SWEEP');
 assert(berths.every(x=>x.terminusGapM>=tail&&x.lengthM>stock.lengthM));
 const simulate=(halt=false)=>{
  let calls=0;
  const native=(a,b)=>{calls++;const d=b-a,n=Math.max(1,Math.ceil(Math.abs(d)/.13));
   for(let i=0;i<n;i++)if(shapeCast(a+d*i/n,a+d*(i+1)/n))
    return {freeM:Math.abs(d)*i/n,blockerId:'native-obstruction'};
   return {freeM:Math.abs(d),blockerId:null};};
  const c=createRailCart(route,native,{motion:stock.motion,fixedLane:'main',reverseContinuous:true,endContinuous:true,localReverse:{minimum:()=>from,maxMps:stock.motion.maxReverseMps}});
  const run=(end,cap,stopOnObstacle=false)=>{
   assert(c.input('power'));let peak=0,i=0;
   for(;i<15000;i++){
    c.step(1/60);const t=c.view();peak=Math.max(peak,Math.abs(t.v));
    assert(peak<=cap+1e-7&&Math.abs(t.s-t.prev)<.047&&t.s>=from-1e-5&&t.s<=to+1e-5,'single host/no teleport');
    if(stopOnObstacle?t.v===0&&t.reason==='OBSTACLE':t.v===0&&Math.abs(t.s-end)<.03)break;
   }
   assert(i<15000,JSON.stringify(c.view()));
   return {s:c.view().s,v:c.view().v,peak,ticks:i+1,reason:c.view().reason};};
  const go=run(to,stock.motion.maxForwardMps,halt);
  if(halt)return {go,calls};
  assert(!c.input('reverse'));assert(c.input('brake'));assert(c.input('reverse'));
  const back=run(from,stock.motion.maxReverseMps);
  return {go,back,calls};
 };
 const journeys=simulate();
 const location=ln.at(43).position;
 const obs=w.createCollider(R.ColliderDesc.cuboid(.22,.90,.24).setTranslation(location[0],location[1]+1.3,location[2]));
 w.updateSceneQueries();const obstruction=simulate(true);
 assert(obstruction.go.s<43-stock.halfLongM+1);
 w.removeCollider(obs,false);w.updateSceneQueries();
 assert(!shapeCast(39,39.2));
 const summary={id,scope:'isolated native Rapier vehicle and built geometry; protected field sampled, no user Web/Android/open route; station deck but walking approaches NOT RUN',digest,newRailM:ln.lengthM,stations:berths.length,closedLoops:0,geometry:geom,
   firstGridFullCandidates:score.length,sectionChecks:protectChecks,oldStockRouteSamples:oldTracks.length,oldTrackMargin,bridgePiers,groundedSupports,span,groundMin,native:R.version(),sweepChecks,wheelChecks,heads:rails.measurements(),journeys,obstruction,negative:['missed footing','wrong gauge','unverified sweep','live obstacle','reverse without brake'],railDigest};
 const candidate={schema:'windstars.m02.passenger-surface-lab.v1',world:digest,scope:'PRIVATE_PHYSICAL_LAB_NOT_ADMITTED',stockSource:'99254c9fc2cedd92de4b39cfb5fd8ee33ce1917f',profile:stock.id,edges,berths,works};
 for(const [p,data,space] of [['studio/examples/m02/passenger-surface-lab.candidate.json',candidate,0],['checks/m02/passenger-surface-lab.native.json',summary,2]]){
  const payload=JSON.stringify(data,null,space)+'\n';
  if(process.argv.includes('--emit'))write(p,payload);
  else assert.equal(read(p,'utf8'),payload,'reproduction differs: '+p);
 }
 console.log(JSON.stringify(summary,null,2));
 w.free();
}finally{await v.close();}

