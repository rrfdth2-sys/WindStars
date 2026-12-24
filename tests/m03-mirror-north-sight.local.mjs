// Geometry and line-of-sight tests only. No rasterizer or visual approval.
// Compile the actual host's follow() body. Supply the walk fixture at fixed
// ticks, no rider, no shake and no optional scenic crown blockers.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {transform} from 'esbuild';
import {T,V,setup,fixture,sha,star,history} from './m03-mirror-north-world.local.mjs';
import {walk} from './m03-mirror-north-route.local.mjs';

const file='tests/m03-mirror-north-sight.local.mjs';
const base=read(process.argv[2]??'checks/m03-mirror-north/native-lite.public.json'),control=JSON.parse(base);
assert.equal(control.status,'PASS_MIRROR_NORTH_NATIVE_CONTROL_PAIRS');
for(const [p,h] of Object.entries(control.files))assert.equal(sha(read(p)),h,p);
const main=read('src/main.ts','utf8'),follow=main.slice(main.indexOf('  function follow(dt: number)'),main.indexOf('  let acc = 0,'));
assert(follow.startsWith('  function follow(')&&follow.endsWith('  }\n'));
for(const s of ['pitch = 0.115','distance = 6.25','new T.PerspectiveCamera(56, 1, 0.07, 950)',
  'hero.root.position.lerpVectors(game.prev, p, acc / step)','camera.lookAt(target)',
  'new T.OctahedronGeometry(0.38)','j ? 0.35 : 1.46'])assert(main.includes(s));
assert(read('src/land.ts','utf8').includes('=> max(height(x, z), -0.82)'));
const code=await transform(follow,{loader:'ts',target:'node24',define:{'import.meta.env':'{}'}});
const makeCamera=new Function('T','V','game','phys','camera','yaw',
  'const {cos,sin}=Math, pitch=0.115, distance=6.25, lens=false, shaftLayer=()=>null, rail=null,'+
  'p=game.p, hero={root:{position:p}}, world={inside:()=>false}, canvas={dataset:{}},'+
  'lod={clearance:(_origin,_back,d)=>d}, depthRegion=()=>null, input=()=>({checked:false});'+
  'let shoulder=0,swimDrop=0;\n'+code.code+'\nreturn follow;');
const width=850,height=460,yaw=Math.PI,dt=1/60;
const data=await setup('export {createMirrorNorth} from "./src/cartography/m03-mirror-north.local";');
const name='m03.mirror-north.moon-arc';
const v3=(attr,i)=>new V().fromBufferAttribute(attr,i);
function vertices(group) {
  const out=[];
  group.traverse(o=>{
    if(!o.isMesh)return;
    const pos=o.geometry.getAttribute('position');
    for(let j=0;j<(o.count??1);j++){
      const m=new T.Matrix4();
      if(o.isInstancedMesh)o.getMatrixAt(j,m);
      m.premultiply(o.matrixWorld);
      for(let i=0;i<pos.count;i++)out.push(v3(pos,i).applyMatrix4(m));
    }
  });
  return out;
}
function inlay(sight,side){
  const attr=sight.geometry.attributes,anchor=new V(.22*side,.747,0);
  const color=new T.Color(side?0xb99667:0xfbc873),corner=p=>p.toArray().map(k=>Math.round(k*1e6)).join('/');
  const edges=new Map(),verts=new Set(),points=[];
  let volume=0,faces=0;
  for(let i=0;i<attr.position.count;i+=3){
    const c=v3(attr.color,i);
    if(c.distanceTo(new V(...color.toArray()))>1e-6)continue;
    const tri=[0,1,2].map(j=>v3(attr.position,i+j).sub(anchor));
    if(!tri.every(p=>Math.hypot(p.x,p.y)<.044))continue;
    assert(tri.every(p=>Math.abs(Math.hypot(p.x,p.y)-.043)<1e-6&&Math.abs(Math.abs(p.z)-.063)<1e-6));
    faces++;points.push(...tri);
    volume+=tri[0].dot(tri[1].clone().cross(tri[2]))/6;
    for(let j=0;j<3;j++){
      const a=corner(tri[j]),b=corner(tri[(j+1)%3]),key=[a,b].sort().join(':');
      verts.add(a);assert.notEqual(a,b);
      if(!edges.has(key))edges.set(key,[]);
      edges.get(key).push(a<b?1:-1);
    }
  }
  for(const directions of edges.values())assert.deepEqual(directions.sort(),[-1,1]);
  const expected=.126*.043**2*.5*(side?8:12)*Math.sin(Math.PI/(side?8:6));
  assert(Math.abs(volume-expected)<1e-9);
  assert.equal(faces-edges.size+verts.size,2);
  assert.equal(faces,side?32:44);
  if(side)assert(points.every(p=>p.x*side<=1e-6));
  return {side,faces,vertices:verts.size,pairedEdges:edges.size,signedVolumeM3:volume,expected};
}
function extent(vertices,camera){
  const screen=new T.Box2();
  for(const p of vertices){
    const q=p.clone().project(camera);
    if(Math.abs(q.z)>1)return null;
    screen.expandByPoint(new T.Vector2((1+q.x)*width/2,(1-q.y)*height/2));
  }
  return {pixels:screen.getSize(new T.Vector2()).toArray(),min:screen.min.toArray(),max:screen.max.toArray(),
    inside:screen.min.x>=0&&screen.max.x<=width&&screen.min.y>=0&&screen.max.y<=height};
}
function run(collect){
  const f=fixture(data);
  try{
    const {scene,game,phys,m,a}=f,canvas={dataset:{}};
    const camera=new T.PerspectiveCamera(56,width/height,.07,950);
    const update=makeCamera(T,V,game,phys,camera,yaw);
    const tick=a.createMirrorNorth(scene,phys,canvas,m.waters);
    const baseline=control.cases[collect?0:1].on;
    const starCenter=new V(star[0],Math.max(m.height(...star),-.82)+1.16,star[1]);
    assert.deepEqual(starCenter.toArray(),baseline.star014.center);
    const stops=new Map(baseline.stops.map((p,i)=>[p.tick,i]));
    const samples=[],rays={head:0,torso:0,feet:0,star:0},hits={head:0,torso:0,feet:0,star:0};
    const ray=new T.Raycaster(),cache=new Map();
    let i=0,root,disks,first=null,minDistanceM=Infinity,beamHits=0;
    const trace=walk(f,collect,p=>{
      i++;update(dt);camera.updateMatrixWorld(true);tick(p,camera,0,false);
      if(!root){
        root=scene.getObjectByName(name);assert(root);
        root.updateMatrixWorld(true);
        disks=[-1,0,1].map(k=>inlay(root.children[0].getObjectByName('sight'),k));
      }
      const level=root.children.find(g=>g.visible);
      minDistanceM=Math.min(minDistanceM,root.position.distanceTo(camera.position));
      if(!level)return;
      assert(root.visible);
      if(!first)first=i;
      // Positive control for visibility, instancing and the ray test. Aim
      // into the solid center of the oak rule with the same far clip.
      const beam=new V(0,.753,0).applyMatrix4(root.matrixWorld).sub(camera.position);
      ray.near=camera.near;ray.far=beam.length()-.005;
      ray.set(camera.position,beam.normalize());
      assert(ray.intersectObject(level,true).length,'beam control, tick '+i);
      beamHits++;
      const cast=(key,target)=>{
        const d=target.clone().sub(camera.position);
        ray.near=camera.near;ray.far=d.length()-.005;ray.set(camera.position,d.normalize());
        rays[key]++;
        if(ray.intersectObject(level,true).length)hits[key]++;
      };
      for(const [k,y] of [['head',1.46],['torso',.9],['feet',.12]])cast(k,p.clone().add(new V(0,y,0)));
      if(!baseline.star014.firstPredicate||i<=baseline.star014.firstPredicate.tick){
        const q=starCenter.clone().project(camera);
        if(Math.max(Math.abs(q.x),Math.abs(q.y),Math.abs(q.z))<1)cast('star',starCenter);
      }
      if(!stops.has(i))return;
      if(!cache.has(level))cache.set(level,vertices(level));
      samples.push({stop:stops.get(i),tick:i,p:p.toArray(),camera:camera.position.toArray(),
        fov:camera.fov,lod:level.name,box:extent(cache.get(level),camera)});
    });
    assert.deepEqual(trace.proof,baseline);
    const leg=collect?8:7,view=samples.find(t=>t.stop===leg-1);
    assert(view?.box?.inside&&view.box.pixels[0]>25&&view.box.pixels[1]>25,JSON.stringify(view));
    assert(rays.head>1000&&rays.star>0);
    assert(Object.values(hits).every(n=>n===0),JSON.stringify({rays,hits}));
    return {mode:baseline.mode,ticks:i,traceSHA256:baseline.trajectorySHA256,firstVisibleLodTick:first,
      minCameraToAnchorM:minDistanceM,beamHits,rays,hits,samples,inlays:disks};
  }finally{f.phys.world.free()}
}
const cases=[run(true),run(false)];
const report={status:'PASS_FIXED_WALK_CAMERA_GEOMETRY',basisSHA256:sha(base),entrySHA256:sha(main),
  followSHA256:sha(follow),scriptSHA256:sha(read(file)),history:history.controls,
  camera:{width,height,yaw,pitch:.115,distance:6.25,dt,quality:0},
  scope:'Projection in CSS units and rays to three avatar points and in-frustum star center against the active candidate mesh only. Source follow() at fixed character ticks. Open-air, no extra canopy boxes, avatar model, interpolation, shake, shader, UI, terrain visibility or pixels tested.',
  cases,browser:'NOT RUN',screenReview:'NOT RUN',touch:'NOT RUN',android:'NOT RUN'};
if(process.argv[3])write(process.argv[3],JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(report.status,cases.map(c=>({rays:c.rays,hits:c.hits,turn:c.samples.find(v=>v.stop===(c.mode==='original-eight'?7:6))?.box})));
