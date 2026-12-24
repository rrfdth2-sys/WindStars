// Actual emitted triangles only. No renderer, CAD boxes or proxy posts are
// substituted for the joints. Work in the mounted group's local frame.
import assert from 'node:assert/strict';
import {V,T,ground,x,z,radius} from './m03-mirror-north-world.local.mjs';
const eps=1e-6;
function islands(mesh,instance) {
  const matrix=new T.Matrix4();
  if(mesh.isInstancedMesh)mesh.getMatrixAt(instance,matrix);
  matrix.premultiply(mesh.matrix);
  const g=mesh.geometry,v=g.getAttribute('position');
  const vertices=Array.from({length:v.count},(_,i)=>new V().fromBufferAttribute(v,i).applyMatrix4(matrix));
  const faces=[];
  for(let i=0;i<(g.index?.count??v.count);i+=3){
    const points=[0,1,2].map(j=>vertices[g.index?g.index.getX(i+j):i+j]);
    const triangle=new T.Triangle(...points);
    if(triangle.getArea()>1e-10)faces.push({points,box:new T.Box3().setFromPoints(points)});
  }
  // Reconnect UV and normal seams. Every connected island then has to
  // intersect a supported island via a real triangle edge and face.
  const corner=new Map(),ids=faces.map((_,i)=>i);
  const find=i=>{while(ids[i]!==i)i=ids[i];return i};
  for(const [i,t] of faces.entries())for(const p of t.points){
    const k=p.toArray().map(a=>Math.round(a/eps)).join('/');
    if(corner.has(k))ids[find(i)]=find(corner.get(k));
    else corner.set(k,i);
  }
  const groups=new Map();
  faces.forEach((t,i)=>{
    const k=find(i);
    if(!groups.has(k))groups.set(k,[]);
    groups.get(k).push(t);
  });
  return Array.from(groups.values(),(fs,i)=>({id:mesh.name+'-'+instance+'-'+i,faces:fs,
    box:new T.Box3().setFromPoints(fs.flatMap(t=>t.points))}));
}

function edgePierces(a,b) {
  const ray=new T.Ray(),point=new V();
  for(let i=0;i<3;i++){
    const p=a.points[i],q=a.points[(i+1)%3];
    ray.set(p,q.clone().sub(p).normalize());
    if(!ray.intersectTriangle(...b.points,false,point))continue;
    const t=point.distanceTo(p);
    if(t>eps&&t+eps<p.distanceTo(q))return point.toArray();
  }
}
function joint(a,b){
  if(!a.box.intersectsBox(b.box))return;
  for(const t of a.faces)for(const w of b.faces)if(t.box.intersectsBox(w.box)){
    const p=edgePierces(t,w)??edgePierces(w,t);
    if(p)return p;
  }
}
function connect(pieces,feet){
  const grounded=new Set(feet),links=[];
  for(let more=true;more;){
    more=false;
    for(const v of pieces){
      if(grounded.has(v))continue;
      for(const u of grounded){
        const at=joint(u,v);
        if(at){grounded.add(v);links.push({from:u.id,to:v.id,at});more=true;break}
      }
    }
  }
  return {links,unattached:pieces.filter(o=>!grounded.has(o)).map(o=>o.id)};
}

function support(f,root,level){
  const pieces=[],feet=[],embed=[];
  const state={draws:0,triangles:0,instances:0,bufferBytes:0,lights:0};
  const material=new Set();
  let maxRadius=0,top=-Infinity;
  level.traverse(o=>{
    if(o.isLight)state.lights++;
    if(!o.isMesh)return;
    assert(!o.material.transparent&&!o.castShadow&&o.frustumCulled);
    material.add(o.material);state.draws++;
    const g=o.geometry;
    state.triangles+=(g.index?.count??g.attributes.position.count)*(o.count??1)/3;
    state.instances+=o.isInstancedMesh?o.count:0;
    state.bufferBytes+=Object.values(g.attributes).reduce((s,a)=>s+a.array.byteLength,0)+
      (g.index?.array.byteLength??0)+(o.instanceMatrix?.array.byteLength??0);
    for(let n=0;n<(o.count??1);n++)pieces.push(...islands(o,n));
  });
  assert.equal(state.lights,0);assert.equal(material.size,1);
  assert.equal(state.draws,2);assert.equal(state.instances,2);
  assert(state.triangles<=(level.name==='near'?600:260));
  for(const piece of pieces){
    for(const t of piece.faces)for(const p of t.points){
      maxRadius=Math.max(maxRadius,Math.hypot(p.x,p.z));top=Math.max(top,p.y);
      assert(p.y>=-eps&&Math.abs(p.z)<=.20&&Math.abs(p.x)<=.84);
    }
    if(piece.box.min.y>eps)continue;
    const rim=[];
    for(const t of piece.faces)for(const p of t.points){
      if(Math.abs(p.y)<eps&&!rim.some(q=>p.distanceTo(q)<eps))rim.push(p);
    }
    const center=piece.box.getCenter(new V());
    const corners=rim.filter(p=>Math.hypot(p.x-center.x,p.z-center.z)>.23);
    assert.equal(corners.length,4);
    const bearing=p=>Math.atan2(p.z-center.z,p.x-center.x);
    corners.sort((p,q)=>bearing(p)-bearing(q));
    for(let i=0;i<4;i++)for(let k=0;k<24;k++){
      const p=corners[i].clone().lerp(corners[(i+1)%4],k/24).applyMatrix4(root.matrixWorld);
      const b=ground(f,p.x,p.z);
      assert(b.original&&b.ny>.96&&!f.m.waters.surface(p.x,p.z,19.25));
      embed.push(b.xyz[1]-p.y);
    }
    feet.push(piece);
  }
  assert.equal(feet.length,2);assert.equal(embed.length,192);
  assert(Math.min(...embed)>.015&&Math.max(...embed)<.11);
  assert(maxRadius<radius&&top<1.42);
  const graph=connect(pieces,feet);
  assert.deepEqual(graph.unattached,[]);
  // A control moves the sight assembly only, leaving both posts in place.
  const raised=level.getObjectByName('sight').clone();
  raised.position.y+=1;raised.updateMatrix();
  const loose=islands(raised,0);
  const test=connect([...pieces.filter(o=>o.id.startsWith('piers-')),...loose],feet);
  assert.equal(test.unattached.length,loose.length);
  // Check from either foot individually, including the span over the gap.
  for(const foot of feet)assert.deepEqual(connect(pieces,[foot]).unattached,[]);
  return {lod:level.name,...state,materialCount:material.size,islands:pieces.length,footings:feet.length,
    embedSamples:embed.length,minEmbedM:Math.min(...embed),maxEmbedM:Math.max(...embed),maxRadius,top,
    eitherFootConnected:true,raisedSightUnattached:test.unattached.length,links:graph.links};
}
export function checkSupports(f,root){
  root.updateMatrixWorld(true);
  assert.equal(root.position.x,x);assert.equal(root.position.z,z);
  return root.children.map(l=>support(f,root,l));
}
