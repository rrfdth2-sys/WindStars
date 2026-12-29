// Offline coverage only. No browser, renderer, clocks, user profile, or save access.
import {createRequire}from 'node:module';
import {join,resolve}from 'node:path';
import {readFileSync as read,readdirSync as list}from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const [base,inputs,traces,survey]=process.argv.slice(2).map(x=>resolve(x));
const code=join(base,'coach'),req=createRequire(join(code,'package.json')),T=req('three'),es=req('esbuild');
const json=p=>JSON.parse(read(p)),sha=b=>createHash('sha256').update(b).digest('hex');
const pin='63de75b59f15aaf1cebbc80daa60313360e010ab',archive='00e3a2f9ed78a10f387011e0556c06cbc0a4ea07';
const source='701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae';
const surveyHash='d60f210f0d7bed48f2534c89e7fa974a7f0bdde505b786a0d900d58db73c8dee';
const tree=createHash('sha256'),files=[];
function scan(folder=''){
  for(const d of list(join(code,folder),{withFileTypes:true})){
    if(!folder&&d.name==='node_modules')continue;
    const k=folder+d.name;
    if(d.isDirectory())scan(k+'/');else if(d.isFile())files.push(k);
  }
}
scan();assert.equal(files.length,857);
for(const k of files.sort())tree.update(k+'\0').update(read(join(code,k))).update('\0');
assert.equal(tree.digest('hex'),source);
assert.equal(T.REVISION,'180');assert.equal(es.version,'0.25.12');
assert.equal(sha(read(join(survey,'census.json'))),surveyHash);
assert.equal(sha(read(join(base,'observed.json'))),'1a320b76c2e28127291b2d54c781a04264b173f20fee19446d3a8c51f1907543');
const views=[0,-75,115,288];
const rawPins=[
 '4c6847f180190010ce587c4d3c69b42a7580c3cf3bce21254e9266bc10d3586f',
 '17b925cd5837190e092f97425f65a7eb36dd8d11a379b520ac786285add3afed',
 'b8ca974f21f99db235c27b626bb5911ceab91c174d3684b1c3c1b634fde85b17',
 '67e1072ee43135d2bcf92f2b0d021487adf63d6bab7358ca8fee940300b38e16'
];
for(const [i,x]of views.entries())assert.equal(sha(read(join(traces,'sample'+x+'.json'))),rawPins[i]);
assert.equal(sha(read(join(traces,'end.json'))),'51b76adaea6dd2fea679279f17597ccedb5e9ff9d175b4b3ce1e74a24ad42d6d');
const end=json(join(traces,'end.json'));
assert(end.init.offline&&end.init.fresh&&end.mode==='survey'&&!end.errors.length);
assert.equal(end.web,'c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06');
const localFiles=new Map([
 ['./v01f/ridge-tide-site.json','4677cfc2ae3910c69fa8c5bbf40c958051edca38982b0aa26a8a67cb614abd40'],
 ['./v01f/return-closed.json','33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868']
]);
const requested=new Set();
const core=join(inputs,'field-habitat-v1/districts.json'),flora=join(inputs,'flora.json');
const mode=json(join(base,'observed.json')).effective;
assert.equal(sha(read(core)),'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4');
assert.equal(sha(read(flora)),'6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c');
process.on('uncaughtException',e=>{console.error(e.name,String(e.message).slice(0,240));process.exitCode=1});
const build=await es.build({absWorkingDir:code,bundle:true,format:'cjs',write:false,platform:'node',target:'node24',
  external:['three'],mainFields:['module','main'],logLevel:'silent',define:{'import.meta.env':JSON.stringify({...mode,DEV:false,PROD:true}),__WS_PRIVATE_CREEK__:'true'},
  stdin:{contents:'export {waters} from "./src/cartography/water/map"; export {surfaceGeometry} from "./src/water/tributary"; export {height,terrain} from "./src/land"; export {mountM02Landscape} from "./src/cartography/m02-dual-entry";',loader:'ts',resolveDir:code},
  plugins:[{name:'study',setup(builder){
    builder.onResolve({filter:/^\.\.\/map$/},args=>({path:'map-ui',external:true}));
    builder.onResolve({filter:/\/districts\.json$/},()=>({path:core}));
    builder.onResolve({filter:/\/surface-flora-compiled\.json$/},()=>({path:flora}));
  }}]});
const mod={exports:{}};
const dataFetch=async u=>{
  assert(localFiles.has(u));const buffer=read(join(base,'runner/web',u));
  assert.equal(sha(buffer),localFiles.get(u));requested.add(u);
  return new Response(buffer);
};
// Only the offline terrain setup is invoked. Do not initialize map UI, renderer or physics.
const doc={createElement(n){assert.equal(n,'canvas');return {getContext(t){assert.equal(t,'2d');return {createRadialGradient(){return{addColorStop(){}}},fillRect(){}}}}}};
new Function('module','exports','require','location','fetch','document','Path2D',build.outputFiles[0].text)(mod,mod.exports,(key)=>key==="map-ui"?{}:req(key),{origin:'https://appassets.androidplatform.net',pathname:'/index.html'},dataFetch,doc,req("@napi-rs/canvas").Path2D);
await mod.exports.mountM02Landscape();
const {waters,surfaceGeometry,height,terrain}=mod.exports;
const datum=waters.plan.bodies.find(b=>b.id==='moon-lake').points[0][1];
assert.equal(datum,0);assert.equal(requested.size,2);assert.equal(waters.ports.length,1);
const g=surfaceGeometry(waters,datum);g.computeBoundingSphere();

// Clip actual indexed faces, never infer invisibility from the mesh center or sphere.
function spans(f) {
  const old=g.userData.s4.baseTriangles;
  let base=0,tributary=0;
  const point=i=>new T.Vector3().fromBufferAttribute(g.attributes.position,g.index.getX(i));
  for(let i=0;i<g.index.count;i+=3){
    let p=[point(i),point(i+1),point(i+2)];
    for(const plane of f.planes){
      const q=[];
      for(let j=0;j<p.length;j++){
        const a=p[j],b=p[(j+1)%p.length],da=plane.distanceToPoint(a),db=plane.distanceToPoint(b);
        if(da>=0)q.push(a);
        if((da>=0)!==(db>=0))q.push(a.clone().lerp(b,da/(da-db)));
      }
      p=q;if(p.length<3)break;
    }
    if(p.length<3)continue;
    let area=0;
    for(let j=1;j+1<p.length;j++)area+=new T.Triangle(p[0],p[j],p[j+1]).getArea();
    if(area>1e-7){if(i<old*3)base++;else tributary++}
  }
  return {base,tributary};
}
const scene=new T.Scene();terrain(scene,true)(2);scene.updateMatrixWorld(true);
const catalog=new Map(),signature=(s,t)=>JSON.stringify([s,t]);
let terrainMeshes=0;
scene.traverse(m=>{
  if(!m.isMesh)return;
  assert.equal(m.material.name,'valley-floor');terrainMeshes++;
  m.geometry.computeBoundingSphere();m.geometry.computeBoundingBox();
  const s=m.geometry.boundingSphere.clone().applyMatrix4(m.matrixWorld);
  const k=signature([...s.center.toArray(),s.radius],m.geometry.index.count/3);
  if(catalog.has(k)){
    const a=catalog.get(k).geometry;
    assert.deepEqual(a.attributes.position.array,m.geometry.attributes.position.array);
    assert.deepEqual(a.index.array,m.geometry.index.array);
  }
  catalog.set(k,m);
});
assert.equal(terrainMeshes,223);
const mesh=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}));mesh.updateMatrixWorld();
const projected=(eye,pv,ground)=>{
  const ray=new T.Raycaster(),inverse=pv.clone().invert();
  let tested=0,wet=0,clear=0,outer=0,periphery=0;
  const box=[Infinity,Infinity,-Infinity,-Infinity];
  // Pixel centers on a fixed grid, only the original 478x237 camera. No rasterization.
  for(let i=3;i<478;i+=8)for(let j=3;j<237;j+=8){
    tested++;
    const dir=new T.Vector3(2*(i+.5)/478-1,2*(j+.5)/237-1,.5).applyMatrix4(inverse).sub(eye).normalize();
    if(dir.y>=0)continue;
    const d=-eye.y/dir.y,pt=eye.clone().addScaledVector(dir,d);
    if(d>180||Math.max(Math.abs(pt.x),Math.abs(pt.z))>=240)continue;
    const col=waters.surface(pt.x,pt.z);
    if(!col||col.body.id!=='moon-lake'||Math.abs(col.surfaceY)>1e-6||col.depth<.5)continue;
    // Far from the west cave discard strips. Restrict witnesses to the central lake.
    if(pt.x<=-70||pt.x>=70||pt.z<=0||pt.z>=75)continue;
    ray.set(eye,dir);ray.far=d+.015;
    const hit=ray.intersectObject(mesh,false)[0];
    assert(hit&&Math.abs(hit.distance-d)<1e-5&&hit.faceIndex<g.userData.s4.baseTriangles);
    wet++;
    // Count both faces and include 1 cm past the surface to reject grazing rays.
    ray.far=d+.01;
    if(ray.intersectObjects(ground,false).length)continue;
    clear++;if(i<48||i>=430)outer++;
    if(i<119||i>=359)periphery++;
    box[0]=Math.min(box[0],i);box[1]=Math.min(box[1],j);box[2]=Math.max(box[2],i);box[3]=Math.max(box[3],j);
  }
  assert(clear>0);
  return {tested,wet,clear,outer,periphery,extent:box};
};
const census=json(join(survey,'census.json')),rows=[];
for(const x of views){
 const q=json(join(traces,'sample'+x+'.json')),pv=new T.Matrix4().fromArray(q.main.pv);
 const a=new T.Vector4(0,0,1,0).applyMatrix4(pv.clone().invert()),eye=new T.Vector3(a.x/a.w,a.y/a.w,a.z/a.w);
 const node=q.nodes.filter(v=>v[2]==='s4/lake-and-river');assert.equal(node.length,1);
 const w=node[0],counts={};
 assert.deepEqual(w[14],[...g.boundingSphere.center.toArray(),g.boundingSphere.radius]);
 assert(w[5]&&w[8]&&w[15]&&w[16]==='ShaderMaterial'&&w[18]&&!w[6]&&!w[7]);
 assert(q.state.safe&&q.frame.order.join()==='mirror,main,grade'&&q.frame.yaw!==undefined);
 assert(q.frame.target.join()==='768,480'&&q.frame.mainInfo.map.join()==='1536,1536');
 assert(eye.y>0&&Math.hypot(eye.x,eye.z)<163);
 const ref=census.records.find(v=>v.x===x);
 for(const lane of ['main','mirror','mainShadow','mirrorShadow']){
    const raw=q[lane].draw;
    const calls=raw.reduce((s,d)=>s+d[1],0),tri=raw.reduce((s,d)=>s+d[2],0);
    const surface=raw.filter(d=>d[0]===w[0]).map(d=>d.slice(1));
    assert.deepEqual(surface,lane==='main'?[[1,g.index.count/3]]:[]);
    if(lane!=='mirrorShadow'){
      assert.equal(calls,ref.lanes[lane].total[census.viewFields.indexOf('calls')]);
      assert.equal(tri,ref.lanes[lane].total[census.viewFields.indexOf('tri')]);
    }else assert.equal(calls,0);
    counts[lane]=[calls,tri];
 }
 assert.equal(counts.main[0]+counts.mirror[0]+counts.mainShadow[0]+q.frame.grade[0],ref.draw);
 const D=new Map(q.main.draw.map(d=>[d[0],d])),sub=q.nodes.filter(v=>v[17]==='valley-floor'&&D.has(v[0]));
 const ground=sub.map(v=>catalog.get(signature(v[14],D.get(v[0])[2])));
 assert(ground.length&&ground.every(o=>!!o));for(const m of ground)m.material.side=T.DoubleSide;
 const f=new T.Frustum().setFromProjectionMatrix(pv);
 assert(f.intersectsObject(mesh));
 const cut=spans(f);assert(cut.base>0);
 rows.push({x,counts,frame:ref.draw,cut,origin:f.containsPoint(new T.Vector3()),matchedTerrain:ground.length,
   probes:projected(eye,pv,ground)});
}
assert.equal(census.environment.web,end.web);assert.equal(census.environment.gpu,'SwiftShader');
assert.deepEqual(census.environment.settings,[2,true,true,9.1,0,true,false]);
assert.deepEqual(census.environment.size,[478,237]);
const {steps,advanceSec,wallSec}=census.advance;
const totals=rows.reduce((s,r)=>({frame:s.frame+r.frame,mirror:s.mirror+r.counts.mirror[0],
  probes:s.probes+r.probes.tested,clear:s.clear+r.probes.clear,terrain:s.terrain+r.matchedTerrain}),
  {frame:0,mirror:0,probes:0,clear:0,terrain:0});
assert.equal(rows[3].origin,false);assert.equal(rows[3].probes.clear,rows[3].probes.outer);
console.log(JSON.stringify({pin,source,archive,surveyHash,web:end.web,engine:T.REVISION,geometry:g.userData.s4,terrainMeshes,
  original:{steps,advanceSec,wallSec,width:478,height:237},rows,totals,certifiedSkips:0,
  candidate:false,browserLaunches:0,simulationSec:0,hardware:'NOT RUN',pixels:'NOT RUN'},null,2));
