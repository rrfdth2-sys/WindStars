// Verify the actual triangulated lamp, including both LODs and the opaque lens.
// No physics objects are created by the support check. Contact evidence is a
// common vertical chord through real triangles, not touching bounding boxes.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {resolve} from 'node:path';
import {T,host,fixture,sha} from './m03-creekwind-host.local.mjs';

const m=await host(resolve(process.argv[2]??'../../inputs'));
const f=fixture(m),canvas={dataset:{}},camera=new T.PerspectiveCamera();
const down=new T.Vector3(0,-1,0),V=T.Vector3;
const initial=sha(f.phys.world.takeSnapshot());
const update=m.createCreekwindFork(f.scene,f.phys,canvas);
camera.position.set(293.55,21.12242,111.42);
update(f.game.p,camera,0,false);
assert.equal(JSON.parse(canvas.dataset.m03CreekwindFork).status,'MOUNTED_VISUAL_ONLY');
const root=f.scene.getObjectByName('m03.creekwind.cliff-fork');
const eps=1e-6;
function triangles(mesh,matrix) {
  const {index,attributes:{position:v}}=mesh.geometry;
  const point=i=>new V().fromBufferAttribute(v,index?index.getX(i):i).applyMatrix4(matrix);
  const result=[];
  for(let i=0;i<(index?.count??v.count);i+=3)result.push(new T.Triangle(point(i),point(i+1),point(i+2)));
  return result;
}
// The indoor donor's cylinders and outdoor hood's box pieces are closed
// convex solids. Rejoin duplicated corners across normal and UV seams.
function solids(mesh) {
  const faces=triangles(mesh,mesh.matrix);
  const ids=faces.map((_,i)=>i),vertices=new Map();
  function find(i){while(ids[i]!==i)i=ids[i];return i}
  faces.forEach(({a,b,c},i)=>{
    for(const p of [a,b,c]){
      const key=p.toArray().map(v=>Math.round(v/eps)).join('/');
      if(vertices.has(key))ids[find(i)]=find(vertices.get(key));
      else vertices.set(key,i);
    }
  });
  const groups=new Map();
  faces.forEach((face,i)=>{
    const k=find(i);
    if(!groups.has(k))groups.set(k,[]);
    groups.get(k).push(face);
  });
  return Array.from(groups.values(),(faces,i)=>{
    const bounds=new T.Box3().setFromPoints(faces.flatMap(t=>[t.a,t.b,t.c]));
    return {id:mesh.name+'-'+i,bounds,faces};
  });
}
function hits(faces,x,z){
  const ray=new T.Ray(new V(x,2,z),down),q=new V(),ys=[];
  for(const {a,b,c} of faces)if(ray.intersectTriangle(a,b,c,false,q)&&!ys.some(v=>Math.abs(v-q.y)<eps))ys.push(q.y);
  return ys.sort((a,b)=>a-b);
}
function chord(body,x,z) {
  const ys=hits(body.faces,x,z);
  if(ys.length!==2)return;
  return ys;
}
function witness(a,b) {
  const region=a.bounds.clone().intersect(b.bounds);
  if(region.isEmpty())return;
  let best=null;
  for(const i of [.5,.2,.8,.05,.95])for(const j of [.5,.25,.75]){
    const x=T.MathUtils.lerp(region.min.x,region.max.x,i);
    const z=T.MathUtils.lerp(region.min.z,region.max.z,j);
    const p=chord(a,x,z),q=chord(b,x,z);
    if(!p||!q)continue;
    const overlap=Math.min(p[1],q[1])-Math.max(p[0],q[0]);
    if(overlap>.0001&&(!best||overlap>best.overlap))best={x,z,overlap};
  }
  return best;
}
function level(g) {
  const rock=g.getObjectByName('strata'),mat=new T.Matrix4();
  rock.getMatrixAt(1,mat);
  const stone=triangles(rock,mat.premultiply(rock.matrix));
  const frame=solids(g.getObjectByName('cage')),glass=solids(g.getObjectByName('amber'));
  assert.equal(frame.length,g.name==='near'?23:8);
  assert.equal(glass.length,1);
  const pieces=frame.concat(glass),samples=[];
  // The central post is the only mandatory seat. Check its lower face
  // against the rendered cap at 25 points, including its four edges.
  for(const x of [-.071,-.035,0,.035,.071])for(const z of [-.071,-.035,0,.035,.071]){
    const top=hits(stone,x,z).at(-1),foot=chord(frame[0],x,z)?.[0];
    assert(Number.isFinite(top)&&Number.isFinite(foot));
    samples.push(top-foot);
  }
  assert(samples.every(v=>v>.01&&v<.012));
  function connected(){
    const reached=new Set([frame[0].id]);
    const links=[];
    for(let keep=true;keep;){
      keep=false;
      for(const b of pieces){
        if(reached.has(b.id))continue;
        for(const a of pieces){
          if(!reached.has(a.id))continue;
          const joint=witness(a,b);
          if(joint){reached.add(b.id);links.push({from:a.id,to:b.id,...joint});keep=true;break}
        }
      }
    }
    return {count:reached.size,links};
  }
  const result=connected();
  assert.equal(result.count,pieces.length,'disconnected lamp part');
  // Deliberately detach test-only clones, never the mounted meshes.
  const raised=g.getObjectByName('cage').clone();
  raised.position.y+=.035;raised.updateMatrix();
  const lifted=solids(raised)[0];
  const detached=chord(lifted,0,0)[0]-hits(stone,0,0).at(-1);
  assert(detached>.023&&detached<.025,'lifted post not detected');
  const freeLens=g.getObjectByName('amber').clone();
  freeLens.position.y+=.65;freeLens.updateMatrix();
  const floated=solids(freeLens)[0];
  assert(!frame.some(body=>witness(body,floated)),'floating lens accepted');
  const core=glass[0],surround=frame.filter(body=>!!witness(body,core));
  const upper=surround.filter(a=>a.bounds.min.y>core.bounds.min.y);
  const lower=surround.filter(a=>a.bounds.max.y<core.bounds.max.y);
  assert(upper.length>0&&lower.length>0,'one-sided lens support');
  return {lod:g.name,parts:pieces.length,postSamples:samples.length,minEmbedM:Math.min(...samples),
    maxEmbedM:Math.max(...samples),lensSeatOverlapM:Math.max(...lower.map(a=>witness(a,core).overlap)),
    lensHoodOverlapM:Math.max(...upper.map(a=>witness(a,core).overlap)),
    minLinkM:Math.min(...result.links.map(e=>e.overlap)),liftedPostGapM:detached,detachedLensRejected:true,links:result.links};
}
try {
  const results=root.children.map(level);
  assert.equal(initial,sha(f.phys.world.takeSnapshot()));
  const hash=p=>sha(read(p));
  const proof={status:'PASS_TRIANGULATED_LAMP_SUPPORT',scope:'Local-space geometric chords on actual generated meshes. No WebGL, real light source or physics contacts.',
    candidate:hash('src/cartography/m03-creekwind-fork.local.ts'),donor:hash('src/cartography/miner-lanterns.ts'),
    test:hash('tests/m03-creekwind-support.local.mjs'),unchangedPhysicsSnapshot:initial,results};
  if(process.argv[3])write(process.argv[3],JSON.stringify(proof,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify(results.map(({links,...summary})=>summary)));
} finally {f.phys.world.free()}
