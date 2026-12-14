// B2 closed MAIN head qualification, in asset metres. Reject non-axis-aligned,
// perforated or partial shapes. Never infer an active rail from a route ID.
const invariant=(ok,msg)=>{if(!ok)throw new Error(msg)};
const faceKey=v=>v.join(",");
function verifyFace(triangles,plane,lo,hi){
 const [axis,d]=plane.split(":").map(Number);
 const uv=[0,1,2].filter(k=>k!==axis), boundary=new Map();
 let area=0;
 const corner=p=>uv.every(k=>p[k]===lo[k]||p[k]===hi[k]);
 const edge=(a,b)=>{
   const pa=faceKey(a),pb=faceKey(b),key=pa<pb?pa+"|"+pb:pb+"|"+pa;
   const sign=pa<pb?1:-1;
   let link=boundary.get(key);
   if(!link){link={a,b,sign:0,count:0};boundary.set(key,link)}
   link.count++;link.sign+=sign;
 };
 for(const [a,b,c] of triangles){
   const [u,v]=uv;
   const twice=(b[u]-a[u])*(c[v]-a[v])-(b[v]-a[v])*(c[u]-a[u]);
   invariant(twice!==0,"B2_DEGENERATE_TRIANGLE");area+=Math.abs(twice)/2;
   edge(a,b);edge(b,c);edge(c,a);
 }
 const perimeter=new Set();
 for(const {a,b,sign,count} of boundary.values()){
   if(count===2&&sign===0)continue;
   invariant(count===1&&corner(a)&&corner(b),"B2_OPEN_OR_DUPLICATED_FACE");
   const common=uv.filter(k=>a[k]===b[k]);
   invariant(common.length===1,"B2_BOUNDARY_NOT_BOX_EDGE");
   perimeter.add(common[0]+":"+a[common[0]]);
 }
 const target=uv.reduce((m,k)=>m*(hi[k]-lo[k]),1);
 invariant(perimeter.size===4&&Math.abs(area-target)<1e-7,"B2_INCOMPLETE_STEEL_FACE");
}
export function proveCuboid(name,vertices,indices){
 invariant(vertices.length>=8&&indices.length===48,"B2_EXPECT_SWEPT_RECTANGLE:"+name);
 const lo=[],hi=[],faces=new Map();
 for(let k=0;k<3;k++){
   const values=vertices.map(p=>p[k]);
   lo.push(Math.min(...values));hi.push(Math.max(...values));
   invariant(Number.isFinite(lo[k])&&Number.isFinite(hi[k])&&hi[k]>lo[k],"B2_BAD_DIMENSIONS");
 }
 for(let i=0;i<indices.length;i+=3){
   const t=[0,1,2].map(k=>vertices[indices[i+k]]);
   invariant(t.every(Boolean),"B2_INVALID_INDEX");
   const axes=[0,1,2].filter(k=>t.every(p=>p[k]===t[0][k])&&[lo[k],hi[k]].includes(t[0][k]));
   invariant(axes.length===1,"B2_NOT_A_FACE");
   const key=axes[0]+":"+t[0][axes[0]];
   if(!faces.has(key))faces.set(key,[]);
   faces.get(key).push(t);
 }
 invariant(faces.size===6,"B2_INCOMPLETE_VOLUME");
 for(const [key,triangles] of faces)verifyFace(triangles,key,lo,hi);
 return {name,lo,hi};
}

export const fixture=Object.freeze({
 schema:"m2.laboratory.left.v1",start:4,end:10.9,halfGauge:.53,headWidth:.06,headY:.18,
 nose:5+Math.sqrt((8+.53)**2-(8-.53)**2),noseHalfLength:.12,
 wheelbase:1.56,carLength:2.4,mass:280,hz:60,maxSpeed:2.5,accel:1.5,service:2.6,emergency:3.2,
 stopSpeed:.001,dwell:12
});
const boxSlides=["approach","tongue","closure","wing_entry","frog_nose","wing_exit","exit"];
export const roles=boxSlides.flatMap(n=>[n+"_left",n+"_right"]);
export function proveMainAssembly(model){
 const heads=new Map();
 model.traverse(m=>{
  if(!m.isMesh||!roles.includes(m.name))return;
  invariant(!heads.has(m.name),"B2_DUPLICATE_ROLE");
  const p=m.geometry.attributes.position;
  const v=Array.from({length:p.count},(_,i)=>[p.getX(i),p.getY(i),p.getZ(i)]);
  const ind=m.geometry.index?.array??Array.from({length:p.count},(_,i)=>i);
  const mesh=proveCuboid(m.name,v,ind);
  const {lo,hi}=mesh;
  const x=m.name.endsWith("_left")?-.53:.53;
  invariant([lo[0]-x+.03,hi[0]-x-.03,lo[1]-.12,hi[1]-.18].every(n=>Math.abs(n)<1e-6),"B2_HEAD_PROFILE_DRIFT");
  heads.set(m.name,mesh);
 });
 invariant(heads.size===14,"B2_HEAD_ROLE_MISSING");
 for(const side of ["left","right"]){
  let s=0;
  for(const k of boxSlides){
   const {lo,hi}=heads.get(k+"_"+side);
   invariant(lo[2]===s,"B2_OPEN_OR_OVERLAPPED_SEAM");s=hi[2];
   if(k==="frog_nose")invariant(Math.abs(.5*(lo[2]+hi[2])+4-fixture.nose)<1e-6&&
      Math.abs(hi[2]-lo[2]-.24)<1e-6,"B2_FROG_DRIFT");
  }
  invariant(Math.abs(s-6.9)<1e-6,"B2_PORT_DRIFT");
 }
 return heads;
}

export function nativeMain({R,T,models,w,group,vec,show,box,origin,rectangular,missingNose}){
 const {X,Y,Z}=origin;
 const steel=new Map(),extras=new Map(),{start,end}=fixture;
 const profile=proveMainAssembly(models.corrected);
 const visualProfile=proveMainAssembly(models.visual);
 for(const [role,head] of profile)
  invariant(JSON.stringify(head)===JSON.stringify(visualProfile.get(role)),"M2_VISUAL_PHYSICS_DRIFT");
 const mount=g=>{g.position.set(X+start,Y,Z);g.rotation.y=Math.PI/2;g.updateMatrixWorld(true);return g};
 const reference=mount(models.visual.clone(true));
 if(show)group.add(reference);
 const parts=mount(models.corrected.clone(true));
 parts.traverse(m=>{
  if(!m.isMesh)return;
  const name=m.name,p=m.geometry.attributes.position;
  const measured=profile.get(name);
  if(measured&&missingNose&&name==="frog_nose_right"){
    reference.getObjectByName(name).visible=false;return;
  }
  let desc;
  if(measured&&rectangular){
   // +90° maps B2 +X to world -Z, +Z to +X, Y stays vertical.
   // EXACT local cuboid (two fan caps and side faces verified first).
   const {lo,hi}=measured,h=hi.map((x,k)=>(x-lo[k])/2);
   const center=vec(0,0,0).fromArray(lo.map((x,k)=>x+h[k])).applyMatrix4(m.matrixWorld);
   const expected=new T.Matrix4().makeRotationY(Math.PI/2).setPosition(X+start,Y,Z);
   invariant(expected.elements.every((v,i)=>Math.abs(m.matrixWorld.elements[i]-v)<1e-8),"M2_TRANSFORM_DRIFT");
   desc=R.ColliderDesc.cuboid(h[2],h[1],h[0]).setTranslation(...center.toArray());
  }else{
   const v=vec(0,0,0),pts=[];
   for(let i=0;i<p.count;i++)pts.push(...v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld).toArray());
   const ids=m.geometry.index?.array??Array.from({length:p.count},(_,i)=>i);
   desc=R.ColliderDesc.trimesh(new Float32Array(pts),new Uint32Array(ids));
  }
  const coll=w.createCollider(desc.setFriction(0).setRestitution(0));
  (measured?steel:extras).set(name,coll);
 });
 const rays=[];
 for(const [name,{lo,hi}] of profile){
  for(const z of [lo[2]+.001,(lo[2]+hi[2])/2,hi[2]-.001])
   for(const x of [lo[0]+.01,(lo[0]+hi[0])/2,hi[0]-.01])
    rays.push({name,s:start+z,z:-x});
 }
 const hit=({name,s,z})=>{
   const c=steel.get(name);
   if(!c||!c.isValid()||!c.isEnabled()||c.isSensor())return false;
   const ray=new R.Ray(vec(X+s,Y+.24,Z+z),vec(0,-1,0));
   const a=c.castRayAndGetNormal(ray,.09,false);
   return !!a&&Math.abs(a.timeOfImpact-.06)<.00005&&a.normal.y>.999;
 };
 const scan=()=>rays.find(x=>!hit(x))?.name??null;
 const withdraw=name=>{
  const c=steel.get(name);
  invariant(c?.isValid(),"M2_NO_VALID_ROLE_TO_WITHDRAW");
  w.removeCollider(c,true);steel.delete(name);
  reference.getObjectByName(name).visible=false;
 };
 return {steel,extras,scan,withdraw,rayCount:rays.length,profile};
}
