import {createServer} from 'vite';import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {pathToFileURL} from 'node:url';import path from 'node:path';
const [geo,districtFile,compiler,previous,workshop]=process.argv.slice(2).map(x=>path.resolve(x));
const file=(...parts)=>path.resolve(workshop,...parts),sha=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const oldWorks=file('studio/examples/m02/jade-south.earthwork.json');const reuseFile=file('studio/forge/m02-terrain-reuse.ts');
const hashes={districts:'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4',compiler:'05d0301bf6f1ea6cabf6b0d8cf5db773172a7897fc60892552c9ea7a9a219e38',plots:'668bf91d20cbac07bb8be8f83ac0a1e66d007adf24ed2c02a142b152d8b793fe',oldWorks:'43150d9fe463c9d71f8a05d5b0ef62fc655a1ddd002aa56d54c7ecd50b81b4d3',reuse:'cea9a8f171c933c3b033a2d3cfe67ec965945a63b22d193e9ca07523b2d5d628',oldRoute:'237d6e3c65f05d909bd05c1368dfd6e29682e9cdbc2180e6f21c576946f86f9a'};
assert.equal(sha(districtFile),hashes.districts);assert.equal(sha(compiler),hashes.compiler);assert.equal(sha(oldWorks),hashes.oldWorks);assert.equal(sha(reuseFile),hashes.reuse);assert.equal(sha(previous),hashes.oldRoute);assert.equal(sha(path.resolve(geo,'src/world/plots.json')),hashes.plots);
const d=JSON.parse(fs.readFileSync(districtFile));const s=await createServer({root:geo,configFile:false,appType:'custom',ssr:{noExternal:['@dimforge/rapier3d-compat']},server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:'false'},logLevel:'error'});globalThis.location={search:'?studio=2'};globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:d,id:'creekwind',start:d.find(q=>q.id==='creekwind').start})};try{const {height:h,reserved,riverPass}=await s.ssrLoadModule('/src/land.ts');const {waters}=await s.ssrLoadModule('/src/cartography/water/map.ts');const {withinWorld}=await s.ssrLoadModule('/src/cartography/active.ts');
const {compileFixedRailLane:compile}=await import(pathToFileURL(compiler));
const plots=JSON.parse(fs.readFileSync(path.resolve(geo,'src/world/plots.json')));const jade=d.find(q=>q.id==='jade-valley');const M=[...plots.stones.filter(([x,z,k])=>k>.9).map(([x,z,k])=>['old-stone',x,z,.8*k]),...plots.plants.map(([x,z,k])=>['old-tree',x,z,.34*k]),...jade.features.filter(f=>f.kind==='model'&&f.solid).map(f=>[f.id,f.points[0][0],f.points[0][2],.35*(f.scale??1)])].filter(([id,x,z])=>x>127&&x<172&&z>192&&z<209);
const gap=(x,z)=>M.reduce((a,[id,u,v,r])=>{const g=Math.hypot(x-u,z-v)-r;return g<a[0]?[g,id,u,v]:a},[99]);
const shift=.78; const Y=8.62,Z=204.4-shift;
const edges=[{"id":"m02.jade-west-return.east-rise","points":[[167,8.12,204.4],[165.1,8.12,204.4],[163.4,8.32,203.54],[161,8.62,203.54]]},{"id":"m02.jade-west-return.level-adjust","points":[[161,8.62,203.54],[160,8.745,203.54],[159,8.79,203.62],[158,8.79,203.62]]},{"id":"m02.jade-west-return.span","points":[[158,8.79,203.62],[153,8.79,203.62],[148,8.62,203.62],[143,8.62,203.62]]},{"id":"m02.jade-west-return.west-bank","points":[[143,8.62,203.62],[140.666666667,8.62,203.62],[138.333333333,8.62,203.62],[136,8.62,203.62]]}];
const L=compile('main',edges,.16,6,1);const {reuseShoreSpan}=await s.ssrLoadModule('/@fs'+reuseFile);
const road=jade.ways.find(w=>w.id==='jade-lane');const dist=(x,z,P,Q)=>{let u=Q[0]-P[0],v=Q[2]-P[2],t=Math.max(0,Math.min(1,((x-P[0])*u+(z-P[2])*v)/(u*u+v*v||1)));return Math.hypot(x-P[0]-t*u,z-P[2]-t*v);};
const roads=jade.ways.filter(w=>w.points[0][3]==='L0');const roadGap=(x,z)=>Math.min(...roads.flatMap(r=>r.points.slice(1).map((p,i)=>dist(x,z,p,r.points[i])-r.width/2)));
const cfg={id:'m02.jade-west-return.water-crossing',kind:'WATER_SPAN',span:[4.8,24.5],halfWidthM:1.18,topOffsetM:-.04,stepM:.20,beamDepthM:.22,minFreeboardM:.7,shoreBufferM:.85,minBedGapM:1,heightLimitM:2.50,footings:[{id:'east',sM:4.8,halfLengthM:.4,halfWidthM:1.18},{id:'west',sM:24.5,halfLengthM:.4,halfWidthM:1.18}]};
const water=(x,z)=>{const q=waters.surface(x,z);return q?{id:q.body.id,surfaceY:q.surfaceY,bedY:q.bedY}:null};const protect=(x,z)=>!withinWorld(x,z)||reserved(x,z)||gap(x,z)[0]<.025||roadGap(x,z)<.10;
const B=reuseShoreSpan(L,cfg,{height:h,protect,water});
const halfDryNorthTrim=.22;
for(const [i,row] of B.rows.entries()){const station=i*L.lengthM/(B.rows.length-1),on=Math.max(0,Math.min(1,(station-2.3)/1.1,(6.4-station)/1.0));if(on<=0)continue;
 const P=row.right,Q=row.left,ratio=halfDryNorthTrim*on/cfg.halfWidthM/2;
 row.right=P.map((p,j)=>+(p+(Q[j]-p)*ratio).toFixed(5));
 row.rightGroundY=+h(row.right[0],row.right[2]).toFixed(5);
 if(water(row.right[0],row.right[2]))throw Error("narrow ledge may not enter open water span");
}

const R=(await import(pathToFileURL(path.resolve(geo,'node_modules/@dimforge/rapier3d-compat/rapier.es.js')))).default;await R.init();const {Vector3:V,Quaternion:Q,Matrix4:Mat}=await import('three');
const world=new R.World({x:0,y:-9.81,z:0});const verts=[],idx=[],nx=128,ex=174,nz=193,ez=212,N=ez-nz+1;
for(let x=nx;x<=ex;x++)for(let z=nz;z<=ez;z++){const k=(x-nx)*N+z-nz;verts.push(x,h(x,z),z);if(x<ex&&z<ez)idx.push(k,k+1,k+N,k+1,k+N+1,k+N);}
const terrainColl=world.createCollider(R.ColliderDesc.trimesh(new Float32Array(verts),new Uint32Array(idx),R.TriMeshFlags.FIX_INTERNAL_EDGES));
const tags=new Map(),parts=[];
const collider=(id,c)=>{const b=world.createCollider(c);tags.set(b.handle,id);return b;};
for(const [id,x,z,r] of M){const S=id==='old-stone'?r/.8:r/.35;if(id==='old-stone')collider(id+' '+x+' '+z,R.ColliderDesc.cylinder((1+.78*S)/2,r).setTranslation(x,h(x,z)+(.78*S-1)/2,z));else collider(id,R.ColliderDesc.cylinder(Math.max(1.2,1.65*S),r).setTranslation(x,h(x,z)+Math.max(1.2,1.65*S),z));}
const jadeOld=JSON.parse(fs.readFileSync(oldWorks));
const strip=(id,rows)=>{let A=[],I=[];for(let i=0;i<rows.length;i++){A.push(...rows[i].left,...rows[i].right);if(i+1<rows.length){const k=i*2;I.push(k,k+2,k+1,k+1,k+2,k+3);}}collider(id,R.ColliderDesc.trimesh(new Float32Array(A),new Uint32Array(I),R.TriMeshFlags.FIX_INTERNAL_EDGES));};
for(const st of jadeOld.strips)if(st.kind!=='formation')strip(st.id,st.rows);
function box(id,role,from,to,widthM,depthM){const a=new V(...from),b=new V(...to),c=a.clone().add(b).multiplyScalar(.5),uv=b.clone().sub(a),l=uv.length();if(l<.01)return;const q=new Q().setFromUnitVectors(new V(0,1,0),uv.normalize());const b0=collider(id,R.ColliderDesc.cuboid(widthM/2,l/2,depthM/2).setTranslation(c.x,c.y,c.z).setRotation(q));parts.push({id,role,from,to,widthM,depthM,handle:b0.handle});}
const at=(m,o=0,dy=0)=>{const r=L.at(m),[x,y,z]=r.position,[u,_,v]=r.tangent,n=Math.hypot(u,v);return [x-v/n*o,y+dy,z+u/n*o];};
for(const ab of B.abutments){for(const [i,f] of ab.field.entries())if(i>=3&&i<=5){const p=f.deck,base=[f.foot[0],f.foot[1]-.06,f.foot[2]];box('abutment.'+ab.id+'.'+i,'visible-dry-post',base,p,.54,.54);}
box('abutment.'+ab.id+'.bearing','cap',at(ab.sM,-1.17,-.156),at(ab.sM,1.17,-.156),.24,.38);}
const span=cfg.span,n=19;for(const side of [-1,1])for(let i=0;i<n;i++){const a=span[0]+(span[1]-span[0])*i/n,b=span[0]+(span[1]-span[0])*(i+1)/n;const D=s=>.16+1.62*Math.max(0,Math.min(1,(s-5.1)/3,(23.3-s)/3));const id='girder.'+side+'.'+i;box(id+'.top','girder',at(a,side*.86,-.16),at(b,side*.86,-.16),.19,.22);box(id+'.bottom','truss-chord',at(a,side*.86,-D(a)),at(b,side*.86,-D(b)),.15,.17);box(id+'.diagonal','truss-web',at(a,side*.86,i%2?-D(a):-.16),at(b,side*.86,i%2?-.16:-D(b)),.13,.15);}
const xC=141.28,plate=[139.49,142.57],zC=201.60,YTop=9.12, zStair=200.28,xTop=142.15,xBottom=139.20,rise=(YTop-8.0)/6,tread=(xTop-xBottom)/6;
const footprintChecks=[];const nearRoad=road.points.reduce((p,q)=>Math.abs(q[0]-xC)<Math.abs(p[0]-xC)?q:p,road.points[0]);
function cover(x0,x1,z0,z1,featureTag){for(let x=x0;x<=x1+1e-6;x+=.065)for(let z=z0;z<=z1+1e-6;z+=.065){if(protect(x,z))throw Error('bank platform or stairs on protected ground '+featureTag+' '+x+','+z);footprintChecks.push([x,z]);}}
cover(...plate,zC-.63,zC+.63,'plate');cover(xBottom,143.03,zStair-.60,zStair+.60,'STAIR');cover(xTop,143.03,zStair+.55,201.12,'STAIR-HIGH-LANDING');
box('west-bank.deck','boarding-floor',[(plate[0]+plate[1])/2,YTop-.15,zC],[(plate[0]+plate[1])/2,YTop,zC],plate[1]-plate[0],1.26);
for(const X of [140.1,142.1])for(const z of [201.14,202.00])box('west-bank.deck.post.'+X+'.'+z,'deck-upright',[X,h(X,z)-.04,z],[X,YTop-.15,z],.20,.20);
box('west-bank.high-landing','walking-landing',[142.59,YTop-.15,200.69],[142.59,YTop,200.69],.88,2.02); for(const z of [200.0,201.3])box('west-bank.landing-upright.'+z,'deck-upright',[142.79,h(142.79,z)-.04,z],[142.79,YTop-.15,z],.18,.18);const stepRows=[];for(let i=0;i<6;i++){const X=xBottom+i*tread,p=8+rise*i,q=8+rise*(i+1);stepRows.push({left:[X,p,zStair-.60],right:[X,p,zStair+.60]},{left:[X+.23,q,zStair-.60],right:[X+.23,q,zStair+.60]}); const footX=(X+.23+X+tread)/2;if(X+tread-X-.23>.10)box('west-bank.stair-foot.'+i,'tread-foundation',[footX,7.96,zStair],[footX,q-.025,zStair],tread-.23,1.20);}stepRows.push({left:[xTop,YTop,zStair-.60],right:[xTop,YTop,zStair+.60]});strip('west-bank.bevel-step-surface',stepRows);
world.updateSceneQueries();
const shape=new R.Cuboid(1.722,1.047,1.167),hit=[];
for(let i=0;i<=420;i++){const s0=L.lengthM*i/420,q=L.at(s0),f=new V(...q.tangent),r=f.clone().cross(new V(0,1,0)).normalize(),u=r.clone().cross(f),quat=new Q().setFromRotationMatrix(new Mat().makeBasis(f,u,r)),p=new V(...q.position).add(new V(0,1.23,0).applyQuaternion(quat));const c=world.intersectionWithShape(p,quat,shape,undefined,undefined,undefined,undefined,c=>!c.isSensor());if(c)hit.push([s0,tags.get(c.handle)??'terrain',q.position]);}
console.log('shape count',hit.length,JSON.stringify(hit.slice(0,16)));
console.log('stair count',footprintChecks.length,'road',nearRoad,'rise',rise,'tread',tread,'parts',parts.length);
const body=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(142.53,YTop+.904,zC));const cap=world.createCollider(R.ColliderDesc.capsule(.56,.3),body),ctrl=world.createCharacterController(.012);ctrl.enableSnapToGround(.31);ctrl.enableAutostep(.32,.22,false);ctrl.setMaxSlopeClimbAngle(.88);ctrl.setMinSlopeSlideAngle(.92);world.timestep=1/60;world.step();
const footEvents=[];for(const [label,vx,vz] of [['top',142.53,200.28],['down to ground',138.82,200.28],['to jade-lane',139.475,196],['back ground',138.82,200.28],['up stairs',142.53,200.28],['back to dock',142.53,zC]]){let count=0;for(;count<500;count++){const p=body.translation(),dx=vx-p.x,dz=vz-p.z,len=Math.hypot(dx,dz);if(len<.023)break;const s=Math.min(.026,len)/len;ctrl.computeColliderMovement(cap,{x:s*dx,y:-.006,z:s*dz});const m=ctrl.computedMovement();body.setNextKinematicTranslation({x:p.x+m.x,y:p.y+m.y,z:p.z+m.z});world.step();}const p=body.translation();footEvents.push({target:label,passed:count<500,steps:count,feetY:p.y-.872,x:p.x,z:p.z});if(count>=500)break;}console.log('footEvents',JSON.stringify(footEvents));
function moveOld(body0,cap0,targets){let receipt=[];for(const [name,x,z] of targets){let walked=0;for(;walked<520;walked++){const p=body0.translation(),dx=x-p.x,dz=z-p.z,L=Math.hypot(dx,dz);if(L<.060)break;const f=Math.min(.026,L)/L;ctrl.computeColliderMovement(cap0,{x:f*dx,y:-.006,z:f*dz});const m=ctrl.computedMovement();body0.setNextKinematicTranslation({x:p.x+m.x,y:p.y+m.y,z:p.z+m.z});world.step();}const p=body0.translation();receipt.push({name,steps:walked,errorM:Math.hypot(x-p.x,z-p.z),feetY:p.y-.872,passed:walked<520});if(walked>=520) break;}return receipt;}
strip('new bridge running formation',B.rows);world.removeRigidBody(body);const oldbody=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(165.38,8+.872,196));const oldcap=world.createCollider(R.ColliderDesc.capsule(.56,.3),oldbody);world.step();
const et=moveOld(oldbody,oldcap,[['legacy approach landing',163.15,202.38],['legacy platform',170.60,202.38],['return legacy landing',163.15,202.38],['return jade-trail',165.38,196]]);
console.log('old-bank',JSON.stringify(et));
assert.equal(hit.length,0); assert(footEvents.every(p=>p.passed)&&footEvents.length===6);assert(et.every(p=>p.passed)&&et.length===4);
const O=JSON.parse(fs.readFileSync(previous)).map;const before=compile('main',O.runs[0].edges,.16,6,3.6),P=before.at(0),S=L.at(0);
const seamM=Math.hypot(...P.position.map((p,i)=>p-S.position[i])),travelDot=-P.tangent.reduce((s,p,i)=>s+p*S.tangent[i],0);
assert(seamM<.001&&travelDot>.99985);
assert.throws(()=>reuseShoreSpan(L,{...cfg,footings:[cfg.footings[0]]},{height:h,protect,water}),/missing/);
assert.throws(()=>reuseShoreSpan(L,{...cfg,span:[8,24.5],footings:cfg.footings.map((p,i)=>({...p,sM:i?24.5:8}))},{height:h,protect,water}),/wet/);
let deepestWaterClearanceM=Infinity,fullPadSamples=0,crossWetPrisms=0;
for(const a of parts){const radius=Math.hypot(a.widthM,a.depthM)/2, [x0,y0,z0]=a.from,[x1,y1,z1]=a.to;
  for(let r=0;r<=8;r++)for(const dx of [-radius,0,radius])for(const dz of [-radius,0,radius]){const x=x0+(x1-x0)*r/8+dx,z=z0+(z1-z0)*r/8+dz,w=water(x,z);
  if(a.role==='visible-dry-post'){fullPadSamples++;crossWetPrisms+=!!w;}
  if(w&&a.id.startsWith('girder.'))deepestWaterClearanceM=Math.min(deepestWaterClearanceM,Math.min(y0,y1)-radius-w.surfaceY);}}
assert(crossWetPrisms===0&&deepestWaterClearanceM>6);
const run={id:'m02.jade-west-return.span',layer:'L0',gaugeM:1.06,maxGrade:.16,minRadiusM:6,direction:'both',edges};
const map={schema:'windstars.rail.region.v1',id:'m02.jade-west-return',revision:2,world:'windstars',units:'m',north:'-Z',runs:[run],ports:[{id:'m02.jade-west-return.to-jade',runId:run.id,end:'start'},{id:'m02.jade-west-return.future-west',runId:run.id,end:'end'}],stops:[{id:'m02.jade-west-return.bank',title:'栖月西岸',runId:run.id,sM:L.lengthM-(141.03-136)}],links:[]};
assert(map.links.length===0);
const report={schema:'windstars.m02.jade-west-return.geometry.v1',scope:'ISOLATED FIRST RETURN STAGE. No claimed loop, outgoing western edge stays closed; existing Jade West seam requires separate host registration and L2 travel verification.',sourceHashes:hashes,map,construction:{gaugeM:1.06,stops:[{...map.stops[0],platform:{side:1,centerOffsetM:2.02,center:[(plate[0]+plate[1])/2,YTop,zC],widthM:1.26,lengthM:plate[1]-plate[0],datumOffsetM:.50},approach:{kind:'FOOT_BEVEL_STEP',road:'jade-lane',landing:[138.82,8,200.28],oldTrail:[139.475,8.055,196,'L0'],widthM:1.2,riserM:rise,treadM:tread,rows:stepRows}}],strips:[{id:cfg.id,kind:'formation',rows:B.rows}],abutments:B.abutments,span:cfg.span,parts:parts.map(({handle,...p})=>p),terrainChanges:false,submergedPiers:false},seam:{oldRegionId:O.id,oldPortId:'m02.jade-south.level.west',newPortId:'m02.jade-west-return.to-jade',gapM:seamM,travelDot,physicalPedestrianAndCrossingOnly:true},measurements:{...B.measurements,lengthM:L.lengthM,minCurveRadiusM:Math.min(...L.edges.filter(e=>e.radius>0).map(e=>e.radius)),maxGrade:Math.max(...L.edges.map(e=>e.grade)),shapeProbes:421,shapeHits:0,platformAndStairFootingChecks:footprintChecks.length,fullPadSamples,deepestWaterClearanceM,existingEntrance:et,westFootTransfer:footEvents},negativeCases:['missing abutment rejected','moving footing into lake rejected','original direct center tried and retained as blocked by preserved stone and precinct','original 4.0m east cap interfered with historic east walkway; moved to 4.8m without changing walkway','two un-beveled test staircase arrangements rejected by qualitative/native movement branch'],runtime:'BROWSER_L2_NOT_RUN',Android:'NOT RUN'};
{
const E0=[{id:'first',points:[[167,8.12,204.4],[165,8.12,204.4],[163,8.62,203.62],[161,8.62,203.62]]},
{id:'middle',points:[[161,8.62,203.62],[155,8.62,203.62],[149,8.62,203.62],[143,8.62,203.62]]},edges.at(-1)];
const old=O.runs[0].edges,w=new R.World({x:0,y:-9.81,z:0});const T=(await import('three')).Matrix4;
const c=w.createCollider(R.ColliderDesc.cylinder(1.1620172262191772,1.357983946800232).setTranslation(164.01260375976562,8.162016868591309,206.6937255859375));w.updateSceneQueries();
const shape=new R.Cuboid(1.70,1.025,1.145);
const frame=(z)=>{const p=new V(...z.position),f=new V(...z.tangent), r=f.clone().cross(new V(0,1,0)).normalize(),u=r.clone().cross(f),q=new Q().setFromRotationMatrix(new T().makeBasis(f,u,r));return {p:p.clone().add(new V(0,1.23,0).applyQuaternion(q)),q};};
function act(edges){const ret=edges.slice().reverse().map(q=>({...q,points:q.points.slice().reverse()})),l=compile('main',[...ret,...old],.16,6,0);
const seam=l.edges.slice(0,edges.length).at(-1).s1,compareStart=32.47104781153481-31.0849800747566+seam,L=2.1555555555555554,n=Math.ceil(L/.26);
let hits=[],queries=0;for(const dir of [-1,1])for(let u=-4;u<=3;u+=.015){const a=seam+u,b=a+dir*L;let q=frame(l.at(a));for(let j=1;j<=n;j++){queries++;const s=a+(b-a)*j/n,f=frame(l.at(s));const h=w.castShape(q.p,q.q,f.p.clone().sub(q.p),shape,.022,1,true);
 if(h){hits.push({dir,s,vehicleS:a,x:l.at(s).position[0],toi:h.time_of_impact});break;}q=f;}}
let q=frame(l.at(compareStart));const direct=[];for(let j=1;j<=n;j++){const s=compareStart-L*j/n,f=frame(l.at(s));const h=w.castShape(q.p,q.q,f.p.clone().sub(q.p),shape,.022,1,true); if(h)direct.push([s,h.time_of_impact,h.witness1,h.witness2]);q=f;}
return {n:hits.length,queries,first:hits[0],last:hits.at(-1),direct,seam,r:l.edges[2].radius,g:l.edges[2].grade};
}

const observed=act(E0), revised=act(edges);
assert.equal(observed.n,150);
assert(Math.abs(observed.direct[0][1]-.9267727136611938)<1e-8);
assert.equal(revised.n,0);
report.rockReplay={observedBody:{kind:'Rapier cylinder',at:[164.01260375976562,8.162016868591309,206.6937255859375],radius:1.357983946800232,halfHeight:1.1620172262191772},exactWebDiagnosis:'495d7236b5ba5ad2db9eafd7c4e7a803243982d6ca8998760c2e8cb55367c71a',before:observed,after:revised,castMarginM:.022,spanLookaheadM:2.1555555555555554,vehicleHalf:[1.70,1.025,1.145],updatedApproachLip:{northTrimM:.22,fullMinWidthM:2.14,wheelAndEnvelopeUnchanged:true}};
w.free();
}
console.log('GEOMETRY '+JSON.stringify(report));
}finally{await s.close()}
