// Extract the original M04-B draw lists. All geometry here uses metres, Y up.
import assert from 'node:assert/strict';
import {T,digest} from './context.mjs';
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const mat=(array)=>new T.Matrix4().fromArray(array);
const clamp=x=>Math.min(1,Math.max(0,x));
const pack=x=>Math.round(255*clamp(x));
const small=x=>Number(x.toFixed(7));
const box=b=>[b.min.toArray(),b.max.toArray()];
const white=[1,1,1];
const id=new T.Matrix4();
export function bank(){
 const models={};
 const put=(name,role,p,c,lift)=>{
    assert(p.length&&p.length%9===0&&c.length===p.length&&lift.length===p.length/3,name);
    assert(c.every(x=>Number.isInteger(x)&&x>=0&&x<=255));
    assert(p.every(Number.isFinite)&&lift.every(Number.isFinite));
    const def={p,c,lift};
    const key=digest(def);
    if(!models[key])models[key]={name,role,...def};
    return key;
 };
 return {models,put};
}
function part(key,tag,role,matrix=id,tint=white,origin='M04-B'){
 return {key,tag,role,matrix:matrix.toArray(),tint,origin};
}
function emitted(bucket,level){
 const objects=[];
 for(const node of level.object.children){
   const g=node.geometry,{position,color,mineralLift}=g.attributes;
   assert(!g.index&&color.normalized&&g.userData.parts&&node.material.isMeshToonMaterial);
   assert.deepEqual(Array.from(node.material.gradientMap.image.data),[84,161,239]);
   assert.equal(g.userData.parts.reduce((sum,b)=>sum+b.count,0)*3,position.count);
   for(const {first,count,name,role} of g.userData.parts){
     if(!count){assert.equal(role,'vein');continue;}
     const key=bucket.put(name,role,Array.from(position.array.slice(first*9,(first+count)*9)),
       Array.from(color.array.slice(first*9,(first+count)*9)),Array.from(mineralLift.array.slice(first*3,(first+count)*3)));
     const total=node.isInstancedMesh?node.count:1;
     for(let j=0;j<total;j++){
       const m=new T.Matrix4(),t=new T.Color(0xffffff);
       if(node.isInstancedMesh){
         node.getMatrixAt(j,m);node.getColorAt(j,t);
       }
       const label=node.isInstancedMesh?name+'.'+String(j+1).padStart(2,'0'):name;
       objects.push(part(key,label,role,m,t.toArray()));
     }
   }
 }
 return objects;
}

// Only the visible triangles used by the original wall survey are included.
// They are a separately switchable reference, never an added collider.
export function backing(bucket,shell,survey,site){
 const pos=shell.geometry.attributes.position,index=shell.geometry.index;
 const {color,bleed}=shell.geometry.attributes;
 const [x,y,z]=site.pivot,[dx,dz]=site.along;
 const local=q=>[(q.x-x)*dx+(q.z-z)*dz,q.y-y,(q.z-z)*dx-(q.x-x)*dz];
 const keys=t=>t.flat().map(small).join(',');
 const faces=new Map();
 for(let j=0;j<index.count;j+=3){
    const next=[index.getX(j),index.getX(j+1),index.getX(j+2)];
    const a=next.map(k=>local(v().fromBufferAttribute(pos,k)));
    if(a.some(q=>Math.abs(q[2])>2))continue;
    faces.set(keys(a),next);
 }
 const p=[],c=[],lift=[];
 for(const tri of survey.wall){
   const points=tri.map(q=>q.toArray());
   const ids=faces.get(keys(points));assert(ids,'missing source wall face');
   for(const [j,k] of ids.entries()){
     p.push(...points[j]);
     const native=v().fromBufferAttribute(color,k).add(v().fromBufferAttribute(bleed,k));
     c.push(...native.toArray().map(pack));lift.push(.18);
   }
 }
 assert(p.length/9===survey.wall.length);
 return part(bucket.put('network-geology','original-surface',p,c,lift),'rock-reference','original-surface',id,white,'network/geology');
}

// Preserve the authored wood, ferrules, braces and end facing of east-brace.
// Native preserveLegacy raises the frame above the existing walkway. Exclude
// fitMine's secondary lantern. M04-B already supplies a fitted near + far cage.
function frame(bucket,fitMine,study,survey,site){
 const f=study.caveStudy.fittings.find(q=>q.id==='east-brace');
 const bed=study.caveStudy.beds.find(q=>q.target===site.target);
 assert(f.kind==='brace'&&f.along==='z'&&bed.preset==='abandoned');
 const collection=[], glow=[];
 fitMine({...f,at:[0,0],along:'x'},0,bed,{
   face(points,tag,tint){collection.push({points,tag,tint});},
   glow(p){glow.push(p);},ore(){throw Error('Unexpected ore in brace');}
 },true);
 assert.equal(collection.length,39*6);assert.equal(glow.length,1);
 const lip=f.span/2;
 const left=survey.depth(-lip,site.walkingBand+.34),right=survey.depth(lip,site.walkingBand+.34);
 const yaw=-Math.asin((right-left)/f.span);
 const anchor=new T.Matrix4().makeRotationY(yaw);
 anchor.setPosition(0,0,(left+right)/2+.115);
 const rows=[];
 const kinds=['post','foot','band-low','trim-low','band-mid','trim-mid','band-high','trim-high','knee','stud-a','stud-b','stud-c','stud-d'];
 for(let i=0;i<30;i++){
    const faces=collection.slice(i*6,(i+1)*6), {tag,tint}=faces[0];
    const k=i<26?kinds[i%13]:['beam','cap','tie-a','tie-b'][i-26];
    const name=(i<13?'west-':i<26?'east-':'top-')+k;
    const category=tag===5?'timber':'hardware';
    assert(faces.every(q=>q.tag===tag&&q.tint===tint&&q.points.length===4));
    const pts=faces.map(q=>q.points.map(([s,h,a])=>v(a,h,-s)));
    const base=new T.Box3().setFromPoints(pts.flat()).getCenter(v());
    const p=[],c=[],l=[];
    const paint=new T.Color(tint).toArray().map(pack);
    for(const quad of pts)for(const n of [0,1,2,0,2,3]){
       p.push(...quad[n].clone().sub(base).toArray().map(small));c.push(...paint);l.push(tag===5?.26:.33);
    }
    const key=bucket.put(k,category,p,c,l);
    const m=anchor.clone().multiply(new T.Matrix4().makeTranslation(base));
    rows.push(part(key,name,category,m,white,'fitMine'));
 }
 const far=rows.filter(o=>/(?:-post|-knee|-beam|-cap|-foot)$/.test(o.tag));
 assert.equal(far.length,8);
 return {near:rows,far,settings:{fitting:f.id,span:f.span,offsetM:.115,yawRad:yaw,wallSampleM:[left,right]}};
}

function patch(name,role,triangles){
 const aabb=new T.Box3();
 for(const t of triangles)for(const p of [t.a,t.b,t.c])aabb.expandByPoint(p);
 return {name,role,triangles,aabb};
}
function extract(models,row,world=id){
 const p=models[row.key].p,t=[],m=world.clone().multiply(mat(row.matrix));
 assert(m.determinant()>0&&m.elements.every(Number.isFinite));
 for(let i=0;i<p.length;i+=9){
   const pt=j=>v().fromArray(p,i+j).applyMatrix4(m);
   const tri=new T.Triangle(pt(0),pt(3),pt(6));
   assert(tri.getArea()>1e-12,'degenerate '+row.tag);t.push(tri);
 }
 return patch(row.tag,row.role,t);
}
function hits(a,b){
 if(!a.aabb.intersectsBox(b.aabb))return false;
 const point=v(),ray=new T.Ray();
 function segment(u,w,t){
   const dir=v().subVectors(w,u),len=dir.length();
   ray.set(u,dir.normalize());
   return ray.intersectTriangle(t.a,t.b,t.c,false,point)!==null&&point.distanceTo(u)<=len+1e-7;
 }
 function cut(t,r){return segment(t.a,t.b,r)||segment(t.b,t.c,r)||segment(t.c,t.a,r);}
 for(const t of a.triangles)if(b.aabb.intersectsTriangle(t))
   for(const r of b.triangles)if(a.aabb.intersectsTriangle(r)&&(cut(t,r)||cut(r,t)))return true;
 return false;
}

function inspect(bucket,site,wall,rows,world,kind){
 const root=extract(bucket.models,wall);
 const all=rows.map(o=>extract(bucket.models,o));
 const paint=all.filter(t=>t.role==='vein'),solids=all.filter(t=>t.role!=='vein');
 const add=solids.flatMap(t=>t.name.startsWith('lamp-fin-')?
   [patch('fin-left',t.role,t.triangles.slice(0,2)),patch('fin-right',t.role,t.triangles.slice(2))]:[t]);
 const unlinked=new Set(add),reached=[root],depth=new Map([[root,0]]),chain=[];
 for(const support of reached)for(const item of unlinked)if(hits(support,item)){
   reached.push(item);unlinked.delete(item);
   depth.set(item,depth.get(support)+1);
   chain.push([item.name,support.name]);
 }
 assert(!unlinked.size,'no supporting triangles '+kind+' '+[...unlinked].map(p=>p.name));
 const posts=add.filter(x=>x.name.endsWith('-post'));
 assert(posts.length===2&&posts.every(p=>hits(p,root)),'both frame posts must key into actual wall');
 const lamps=add.filter(x=>x.role==='lens');
 const wood=add.filter(x=>['timber','hardware'].includes(x.role));
 assert(lamps.length&&lamps.every(x=>wood.every(y=>!hits(x,y))),'lantern hidden by wood');
 const minY=Math.min(...solids.map(x=>x.aabb.min.y));
 assert(minY>site.walkingBand,'walkway');
 let paintError=0;
 for(const item of paint)for(const tri of item.triangles){
   const e=Math.min(...root.triangles.map(s=>Math.max(...[tri.a,tri.b,tri.c].map(u=>{
      const q=u.clone();q.z-=.003;return s.closestPointToPoint(q,v()).distanceTo(q);
   }))));
   paintError=Math.max(paintError,e);
   assert(item.aabb.max.z<=-.0029&&e<1e-6,'inlay must follow wall facets');
 }
 const limits=new T.Box3();
 for(const row of rows){
   const actual=extract(bucket.models,row,world);
   row.worldBox=box(actual.aabb);
   limits.union(actual.aabb);
 }
 const stats={name:kind,meshes:rows.length,triangles:all.reduce((n,t)=>n+t.triangles.length,0),
    wallKeyedPosts:posts.length,solidComponents:add.length,connected:chain.length,longestChain:Math.max(...depth.values()),
    materialInlays:paint.length,inlayMaxErrorM:paintError,lowestSolidM:minY,walkwayMarginM:minY-site.walkingBand,
    lanterns:lamps.length,timberAndMetal:wood.length,floating:unlinked.size};
 return {rows,chain,worldBox:box(limits),stats};
}
export function assemble(bucket,{study,fitMine,makeRelief,surveyWall,shell},site,reference=false){
 const survey=surveyWall(shell,site);
 const shellPart=backing(bucket,shell,survey,site);
 const built=makeRelief(shell,[site]);
 try{
    const {lod,contacts}=built.tiles[0],transform=lod.matrixWorld;
    assert(lod.userData.lampWallKeys===1&&lod.userData.visualOnly&&lod.userData.incrementalLights===0);
    assert.deepEqual(site.lod,[11,25]);
    assert(lod.levels[2].object.children.length===0);
    const common=lod.levels[0].object.children[0].material;
    built.root.traverse(o=>{assert(!o.isLight);if(o.isMesh)assert.equal(o.material,common);});
    const cuts=lod.levels.slice(0,2).map(l=>emitted(bucket,l));
    const stock=cuts.map(rows=>({meshes:rows.length,triangles:rows.reduce((n,r)=>n+bucket.models[r.key].p.length/9,0)}));
    if(reference){
       assert.deepEqual(stock,[{meshes:38,triangles:1196},{meshes:11,triangles:160}]);
       return {matrix:transform.toArray(),cuts};
    }
    const rack=frame(bucket,fitMine,study,survey,site);
    const levels=cuts.map((rows,i)=>{
       const name=i?'far':'near';
       const result=inspect(bucket,site,shellPart,[...rows,...rack[name]],transform,name);
       result.stats.nativeTriangles=stock[i].triangles;
       return result;
    });
    assert(levels[1].stats.triangles<levels[0].stats.triangles);
    const transitions=[];
    for(const [d,index] of [[3,0],[12,1],[26,2],[24,2],[21,1],[10.2,1],[9,0]]){
       const cam=new T.PerspectiveCamera();
       cam.position.copy(lod.position).add(v(0,0,d));cam.updateMatrixWorld();
       lod.update(cam);
       const active=lod.levels.flatMap((q,k)=>q.object.visible?[k]:[]);
       assert.deepEqual(active,[index]);
       transitions.push(index);
    }
    const wallBox=extract(bucket.models,shellPart,transform);
    shellPart.worldBox=box(wallBox.aabb);
    const report={seed:site.seed,density:site.density,lamps:lod.userData.lampWallKeys,
      nearCrystals:lod.userData.instanceCounts.celadon,nearSpalls:lod.userData.instanceCounts.spalls,
      originalWallTriangles:survey.wall.length,walkingBandM:site.walkingBand,levels:levels.map(x=>x.stats),
      nativeTransitions:transitions,lightDelta:0,collisionDelta:0,materialRamp:[...common.gradientMap.image.data]};
    return {matrix:transform.toArray(),lod:site.lod,anchor:site.pivot,contacts,rack:rack.settings,
      wall:shellPart,levels,report,rawSignature:digest(cuts)};
 }finally{built.dispose();}
}
