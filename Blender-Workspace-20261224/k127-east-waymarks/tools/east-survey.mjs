// All directions are computed from native +Y-up world measurements.
// Keep the shape inside its tested rectangle in the marker frame.
import {T,V,cart,checkedText,save,original,digest,pins,read,home} from './east-context.mjs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {native} from './east-native.mjs';

const up=new V(0,1,0),down=new V(0,-1,0);
const round=v=>+v.toFixed(7);
const one=p=>p.toArray().map(round);
const horiz=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const flat=(a,b)=>b.clone().sub(a).setY(0).normalize();
const key=(x,z)=>x+'|'+z;
const empty=()=>new T.Box3();
function surveyWindow(ctx){
 const [x,,z]=ctx.works.approach.end,turn=ctx.witness.nodes[1].stock.p;
 const join=ctx.witness.nodes[0].stock.p;
 return {a:Math.floor(x)-4,b:Math.ceil(join[0])+6,c:Math.floor(turn[2])-7,d:Math.ceil(z)+6};
}
function crop(ctx){
 const tiles=ctx.tiles;
 // Lift actual rendered triangles and vertex colors from the native high LOD.
 // Only the two shoulders plus the narrow walk between them are retained.
 const remap=new Map(),positions=[],colors=[],normals=[],indices=[];
 const {a,b,c,d}=surveyWindow(ctx);
 const keep=(x,z)=>x>=a&&x<=b&&z>=c&&z<=d;
 for(const m of tiles){
   const g=m.geometry,{position:p,color:c,normal:n}=g.attributes;
   for(let i=0;i<g.index.count;i+=3){
     const tri=[0,1,2].map(k=>g.index.getX(i+k));
     if(!tri.every(j=>keep(p.getX(j),p.getZ(j))))continue;
     for(const j of tri){
       const v=new V().fromBufferAttribute(p,j).applyMatrix4(m.matrixWorld);
       const k=key(v.x,v.z);
       if(!remap.has(k)){
         remap.set(k,positions.length/3);
         positions.push(...v.toArray());
         colors.push(...new V().fromBufferAttribute(c,j).toArray());
         normals.push(...new V().fromBufferAttribute(n,j).toArray());
       }
       indices.push(remap.get(k));
     }
   }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);
 assert(indices.length/3>1200);
 const floor=new T.Mesh(g,new T.MeshBasicMaterial());floor.updateMatrixWorld(true);
 return {floor,cut:{positions,colors,normals,indices}};
}

function obstacles(ctx){
 const boxes=[],deck=[],rendered=[];
 const {a,b,c,d}=surveyWindow(ctx);
 const local=new T.Box3(new V(a-2,Math.floor(ctx.witness.nodes[1].stock.p[1])-9,c-4),
    new V(b+3,Math.ceil(ctx.works.approach.end[1])+8,d+4));
 ctx.scenery.traverse(m=>{
    if(!m.isInstancedMesh)return;
    if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();
    const M=new T.Matrix4();
    for(let i=0;i<m.count;i++){
      m.getMatrixAt(i,M);M.premultiply(m.matrixWorld);
      const b=m.geometry.boundingBox.clone().applyMatrix4(M);
      if(local.intersectsBox(b))boxes.push({b:b.expandByScalar(.15),name:m.name});
    }
 });
 ctx.rig.group.traverse(m=>{
    if(!m.isMesh||!m.name.startsWith(ctx.recipe.id+'.'))return;
    const b=empty().setFromObject(m,true);
    if(!local.intersectsBox(b))return;
    boxes.push({b,name:m.name});
    const p=ctx.works.solids.find(q=>q.id===m.name);
    if(p&&['walk','deck','pier','stringer'].includes(p.kind)){
       deck.push(b);
       if(p.kind==='walk'||p.kind==='deck'||p.kind==='pier'&&b.max.y>29)
          rendered.push({kind:p.kind,matrix:m.matrixWorld.elements.slice(),rgb:m.material.color.getHex()});
    }
 });
 assert(deck.length>=8);
 return {boxes,deck,rendered};
}
function pathEdges(w){
 const paths=[w.transfer,w.second,w.hud,w.home];
 return paths.map(route=>route.slice(1).map(({p:b},j)=>{
   const a=route[j].p;
   return {x:(a[0]+b[0])*.5,z:(a[2]+b[2])*.5,dx:(a[0]-b[0])*.5,dz:(a[2]-b[2])*.5};
 }));
}
function corridors(box,routes){
 // Segment vs oriented rectangle, continuous in XZ. SAT separation is a
 // lower bound for Euclidean clearance, including each long guide chord.
 const {c,x,z,L,W}=box;
 return routes.map(steps=>{
   let gap=Infinity;
   for(const p of steps){
     const a=p.x-c.x,b=p.z-c.z;
     const P=Math.abs(a*x.x+b*x.z)-L-Math.abs(p.dx*x.x+p.dz*x.z);
     const Q=Math.abs(a*z.x+b*z.z)-W-Math.abs(p.dx*z.x+p.dz*z.z);
     const h=Math.hypot(p.dx,p.dz);
     const U=h<1e-9?0:(Math.abs(a*p.dz-b*p.dx)-L*Math.abs(x.x*p.dz-x.z*p.dx)-W*Math.abs(z.x*p.dz-z.z*p.dx))/h;
     gap=Math.min(gap,Math.max(P,Q,U));
   }
   return gap;
 });
}
async function rolling(ctx){
 const {surveyRailRegion}=await cart(ctx.load,'rail-region');
 const ridge=(await surveyRailRegion(ctx.silver.map,'world')).runs[0];
 const paths=[[ridge,ctx.recipe.vehicles.mine],[ctx.pair.surface.lane,ctx.recipe.vehicles.mine],
   ...Object.values(ctx.site.lanes).map(q=>[q.lane,ctx.recipe.vehicles.passenger])];
 const samples=[];
 for(const [lane,body] of paths){
   const N=Math.ceil(lane.lengthM/.02);
   for(let i=0;i<=N;i++){
     const r=lane.at(i*lane.lengthM/N),x=new V(...r.tangent).setY(0).normalize();
     samples.push({c:new V(...r.position),x,z:x.clone().cross(up),L:body.halfLengthM,W:body.halfWidthM});
   }
 }
 return samples;
}
function obbGap(a,b){
 const dx=a.c.x-b.c.x,dz=a.c.z-b.c.z;
 let g=-Infinity;
 for(const d of [a.x,a.z,b.x,b.z]){
   const support=q=>Math.abs(q.x.dot(d))*q.L+Math.abs(q.z.dot(d))*q.W;
   g=Math.max(g,Math.abs(dx*d.x+dz*d.z)-support(a)-support(b));
 }
 return g;
}
function gates(ctx,mat,shape,paths,obs,ground){
 const {R,world,phys,waters,land}=ctx;
 const center=new V((shape.max+shape.min)*.5,0,0).applyMatrix4(mat);
 const X=new V(1,0,0).transformDirection(mat),Z=new V(0,0,1).transformDirection(mat);
 const box={c:center,x:X,z:Z,L:(shape.max-shape.min)*.5,W:shape.halfWidth};
 const sides=corridors(box,paths);
 if(Math.min(...sides)<.88)return 'path';
 const supports=[{name:'mast',x:0,L:.19,W:.168}];
 if(shape.rest)for(let i of [-1,1])supports.push({name:'bench.'+i,x:1.36+i*.35,L:.056,W:.264});
 const all=[];
 const solid=q=>q.handle!==phys.capsule.handle&&q.isEnabled()&&!q.isSensor();
 const y=land.height(center.x,center.z);
 for(const foot of supports){
   const sample=[];
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
     const origin=new V(foot.x+i*foot.L,0,j*foot.W).applyMatrix4(mat);origin.y=y+4;
     const hit=new T.Raycaster(origin,down,0,8).intersectObject(ground,false)[0];
     if(!hit||hit.face.normal.y<.81)return 'slope';
     const p=hit.point;
     if(waters.surface(p.x,p.z,10.35)||land.reserved(p.x,p.z,.1)||land.path(p.x,p.z)<2.2)return 'protected';
     const ray=world.castRayAndGetNormal(new R.Ray(origin,down),8,true,undefined,undefined,undefined,undefined,solid);
     if(!ray||ray.normal.y<.81||Math.abs(ray.timeOfImpact-hit.distance)>.00012)return 'bearing';
     sample.push({point:one(p),errorM:Math.abs(ray.timeOfImpact-hit.distance),ny:hit.face.normal.y});
   }
   const levels=sample.map(m=>m.point[1]);
   const lo=Math.min(...levels),hi=Math.max(...levels);
   if(hi-lo>.245)return 'footspread';
   all.push({...foot,sample,lo,hi});
 }
 const lo=Math.min(...all.map(e=>e.lo)),hi=Math.max(...all.map(e=>e.hi));
 if(shape.rest&&Math.abs(all[1].hi-all[2].hi)>.16)return 'seat';
 if(hi-lo>.58)return 'span';
 const b=new T.Box3(new V(shape.min,lo-.04,-shape.halfWidth),new V(shape.max,hi+2.42,shape.halfWidth)).applyMatrix4(mat);
 if(obs.boxes.some(o=>o.b.intersectsBox(b)))return 'scene';
 for(const [x,z,s,bottom,top] of ctx.blockers){
   if(top<lo||bottom>b.max.y)continue;
   if(Math.hypot(Math.max(0,b.min.x-x,x-b.max.x),Math.max(0,b.min.z-z,z-b.max.z))<s+.3)return 'tree';
 }
 const rot=new T.Quaternion().setFromRotationMatrix(mat);
 const air=world.intersectionWithShape(center.clone().setY(hi+1.32),rot,new R.Cuboid(box.L,1.18,box.W),undefined,undefined,undefined,undefined,solid);
 if(air)return 'overlap';
 for(const pad of all){
   const p=new V(pad.x,pad.hi+1.26,0).applyMatrix4(mat);
   if(world.intersectionWithShape(p,rot,new R.Cuboid(pad.L,1.235,pad.W),undefined,undefined,undefined,undefined,solid))return 'post';
 }
 const stairGap=Math.min(...obs.deck.map(q=>Math.hypot(Math.max(0,b.min.x-q.max.x,q.min.x-b.max.x),Math.max(0,b.min.z-q.max.z,q.min.z-b.max.z))));
 if(stairGap<.52)return 'deck';
 return {sides,all,box,stairGap};
}
function search(ctx,anchor,goal,rest,paths,obs,floor){
 const pos=new V(...anchor),to=new V(...goal),d=flat(pos,to),side=d.clone().cross(up);
 const limit=rest?1.99:1.025;
 const options=[],excluded={};
 for(let delta of [0,.5,-.5,1,-1,1.5,-1.5,2,-2,2.5,-2.5,3,-3])
 for(let span of [1.35,1.65,1.95,2.25,2.55,2.85,3.15])for(let sign of [1,-1]){
    const point=pos.clone().setY(0).addScaledVector(d,delta).addScaledVector(side,span*sign);
    if(horiz(pos,point)>3.55)continue;
    const X=flat(point,to),Z=X.clone().cross(up);
    const angle=X.angleTo(d)*180/Math.PI;
    if(angle>18)continue;
    const mat=new T.Matrix4().makeBasis(X,up,Z).setPosition(point);
    const shape={min:-.76,max:limit,halfWidth:rest?.32:.237,rest};
    const o=gates(ctx,mat,shape,paths,obs,floor);
    if(typeof o==='string'){excluded[o]=(excluded[o]||0)+1;continue;}
    const spread=o.all.reduce((a,f)=>a+f.hi-f.lo,0);
    const slope=rest?Math.abs(o.all[1].hi-o.all[2].hi):0;
    const rating=spread*2.5+slope*6+.10*Math.abs(delta)+.155*Math.abs(span-1.9)+.025*angle-.23*Math.min(1.6,...o.sides);
    options.push({...o,rating,mat,delta,span:span*sign,angle,shape});
 }
 options.sort((a,b)=>a.rating-b.rating);
 console.log('Shoulder',rest,options.length,JSON.stringify(excluded),JSON.stringify(options.slice(0,2).map(o=>[o.delta,o.span,o.angle.toFixed(1),Math.min(...o.sides).toFixed(2)])));
 return options;
}
// Intersect each footing with the actual high-LOD triangles. Preserve the
// plane equation on every cut edge. Each stone toe will sit 10 mm inside
// this measured profile and every neck will finish on a level bearing.
function tracePad(cut,foot,inv){
 const bottom=[];
 const clip=(poly,axis,sign,bound)=>{
   const out=[];
   for(let i=0;i<poly.length;i++){
     const a=poly[i],b=poly[(i+1)%poly.length],u=sign*a[axis]-bound,v=sign*b[axis]-bound;
     if(u<=0)out.push(a);
     if((u<=0)!==(v<=0))out.push(a.clone().lerp(b,u/(u-v)));
   }
   return out;
 };
 let area=0;
 const origin=new V(foot.x,0,0);
 for(let i=0;i<cut.indices.length;i+=3){
   let poly=cut.indices.slice(i,i+3).map(j=>new V().fromArray(cut.positions,3*j).applyMatrix4(inv).sub(origin));
   for(const s of [-1,1]){poly=clip(poly,'x',s,foot.L);poly=clip(poly,'z',s,foot.W);}
   for(let j=2;j<poly.length;j++){
     const [a,b,c]=[poly[0],poly[j-1],poly[j]],ar=b.clone().sub(a).cross(c.clone().sub(a)).y*.5;
     if(ar<1e-10)continue;
     area+=ar;bottom.push([one(a),one(b),one(c)]);
   }
 }
 assert(Math.abs(area-foot.L*foot.W*4)<1e-7,'Missing original terrain faces');
 const ys=bottom.flat().map(v=>v[1]);
 return {...foot,bottom,area,lo:Math.min(...ys),hi:Math.max(...ys)};
}
function fromPoint(p,box){
 const a=p.clone().sub(box.c);
 return Math.hypot(Math.max(0,Math.abs(a.dot(box.x))-box.L),Math.max(0,Math.abs(a.dot(box.z))-box.W));
}
async function survey(ctx){
 const cfg=read(join(home,'east-recipe.json'));
 assert.equal(cfg.base,pins.four);
 assert.deepEqual(cfg.sites.map(s=>[s.key,s.source,s.target,s.seat]),[
    ['join','clear-rise','outer-bend',true],['bend','outer-bend','north-turn',false]]);
 const {witness:w}=ctx;
 const routes=pathEdges(w),obs=obstacles(ctx),{floor,cut}=crop(ctx),traffic=await rolling(ctx);
 const notes=checkedText('src/preview/m04-tour/guide.ts');
 const pair=notes.match(/home:"([^"]+) · ([^"]+)"/);
 assert.equal(pair[1],'松岭南站');assert.equal(pair[2],'东坡绕行');
 const start=w.transfer.find(p=>p.n===5597);
 const denied=search(ctx,start.p,w.nodes[0].stock.p,true,routes,obs,floor);
 const steep=search(ctx,w.nodes[1].closest.p,w.nodes[2].stock.p,true,routes,obs,floor);
 assert(!denied.length&&!steep.length);
 const links=[],checks=[];
 for(const [i,site] of cfg.sites.entries()){
   const src=w.nodes[i],to=w.nodes[i+1];
   assert.equal(site.source,src.id);assert.equal(site.target,to.id);
   const title=i?'轨端外侧':'车场北端';
   assert(i?to.cue.includes('轨端外向西转'):to.cue.includes(title));
   const options=search(ctx,src.closest.p,to.stock.p,site.seat,routes,obs,floor);
   assert(options.length>0,'No valid measured shoulder');
   const p=options[0],position=new V().setFromMatrixPosition(p.mat),aim=new V(...to.stock.p);
   const tangent=flat(position,aim);
   assert(p.box.x.distanceTo(tangent)<1e-8);
   const from=new V(...src.closest.p),into=new V(...to.closest.p);
   assert(p.box.x.dot(flat(from,into))>.965);
   const platform=new V(...ctx.works.approach.end);
   const endGap=horiz(position,platform);
   if(i===0)assert(endGap<11.2&&tangent.z<-.985);
   else assert(tangent.x<-.97);
   const pads=p.all.map(f=>tracePad(cut,f,p.mat.clone().invert()));
   const p0=pads[0];position.y=p0.sample[4].point[1];
   const anchor=p.mat.clone().setPosition(position);
   const car=Math.min(...traffic.map(v=>obbGap(p.box,v)));
   const switches=Math.min(...[ctx.site.toe,ctx.site.junctions.west,ctx.site.junctions.east].map(q=>fromPoint(new V(...q.position),p.box)));
   assert(car>1.5&&switches>5);
   const delta=flat(new V(...src.turn.p),new V(...to.turn.p)).angleTo(tangent)*180/Math.PI;
   assert(delta<18);
   const points=pads.flatMap(f=>f.sample);
   const targetSHA256=digest([src.id,src.closest,to.stock,to.closest]);
   const control=anchor.clone().setPosition(from.x,0,from.z);
   assert.equal(gates(ctx,control,p.shape,routes,obs,floor),'path');
   links.push({id:site.key,source:src.id,target:to.id,shape:p.shape,foot:src.closest.p,
      destination:to.stock.p,title,route:pair[1],via:pair[2],matrix:anchor.elements,pads,targetSHA256});
   checks.push({id:site.key,source:src.id,target:to.id,title,primaryTurnStep:src.closest.n,goalStep:to.closest.n,
      m03TurnStep:src.turn.n,m03NextStep:to.turn.n,targetSHA256,frameSHA256:digest(anchor.elements),
      direction:i?'west':'north',sideOfTurnM:round(p.span),hudHeadingDeltaDeg:round(delta),
      arrowVsMeasuredGoalDeg:round(tangent.angleTo(p.box.x)*180/Math.PI),
      approachEndPlanDistanceM:round(endGap),validShoulders:options.length,
      supportPads:pads.length,renderAndPhysicsRays:points.length,maxSurfaceErrorM:round(Math.max(...points.map(q=>q.errorM))),
      minimumNormalY:round(Math.min(...points.map(q=>q.ny))),fullFootprintFaces:pads.reduce((sum,pad)=>sum+pad.bottom.length,0),
      verifiedBearingAreaM2:round(pads.reduce((sum,pad)=>sum+pad.area,0)),
      pathPlanGapM:{transfer:round(p.sides[0]),secondWalk:round(p.sides[1]),m03:round(p.sides[2]),navigation:round(p.sides[3])},
      marginAfterAvatarM:round(Math.min(...p.sides)-.30),deckOrStepsM:round(p.stairGap),
      rollingStockPlanMarginM:round(car),switchPlanMarginM:round(switches),avoidanceControl:'rejected on path'});
 }
 const brief={source:ctx.source,scope:'offline measured scenery only',m03:pins.m03,transfer:pins.k,links:checks,
   overlayRecipeSHA256:digest(cfg),vehicleProbes:traffic.length,vehicleMaxStepM:.02,assessedLanes:7,
   routeSegmentCounts:routes.map(q=>q.length),nearbyVisualBoxes:obs.boxes.length,referenceTriangles:cut.indices.length/3,
   seatRejectedAtSteps:true,seatRejectedAtNorthTurn:true,newRailM:0,newColliders:0,pointLights:0,productionWrite:false,
   newWalk:'NOT RUN',trafficAuthority:'HOLD',artReview:'HOLD',device:'NOT RUN'};
 const sample={base:pins.four,links,terrain:cut,existingStructure:obs.rendered,
   guideTracks:[w.transfer,w.second,w.hud].map(path=>path.map(q=>q.p.map(round)))};
 brief.privateSurveySHA256=save('east-site.json',Buffer.from(JSON.stringify(sample)));
 brief.nativeRecipes=cfg.originalRecipes.map((n,i)=>{
   const b=Buffer.from(JSON.stringify(i?ctx.recipe:ctx.link));
   assert.deepEqual(original(n),JSON.parse(b));
   return digest(JSON.parse(b));
 });
 return brief;
}
const out=await native(survey);
save('east-survey.json',out);
console.log('SURVEY PASS',out.privateSurveySHA256,out.links.map(q=>[q.id,q.title,q.supportPads,q.marginAfterAvatarM]));
