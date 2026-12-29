// UV support audit only. Source and trace pins follow 9beebbe4 coverage.mjs.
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


const tex=new T.WebGLRenderTarget(512,320);tex.setSize(768,480);
const W=tex.width,H=tex.height,nt=96,pad=3;
assert.equal(tex.samples,0);
assert(!tex.texture.generateMipmaps&&tex.texture.anisotropy===1);
assert.equal(tex.texture.magFilter,T.LinearFilter);assert.equal(tex.texture.minFilter,T.LinearFilter);
assert.equal(tex.texture.wrapS,T.ClampToEdgeWrapping);assert.equal(tex.texture.wrapT,T.ClampToEdgeWrapping);
const sky=read(join(code,'src/sky.ts'),'utf8');
assert.equal((sky.match(/texture2D\(reflection,/g)||[]).length,1);
const census=json(join(survey,'census.json'));
assert.equal(census.environment.web,end.web);assert.equal(census.environment.gpu,'SwiftShader');
assert.deepEqual(census.environment.settings,[2,true,true,9.1,0,true,false]);
assert.deepEqual(census.environment.size,[478,237]);
const [width,heightPx]=census.environment.size;
const point=i=>new T.Vector3().fromBufferAttribute(g.attributes.position,g.index.getX(i));
const apply=(a,M)=>new T.Vector4(a.x,a.y,a.z,1).applyMatrix4(M);
const xyw=(t,M)=>new T.Matrix3().fromArray(t.flatMap(a=>{const b=apply(a,M);return [b.x,b.y,b.w]}));
const clamp=k=>Math.max(0,Math.min(1,k));

// Sutherland-Hodgman closed halfspaces. Retain points and lines on boundaries.
function clip(p,d){
 const out=[];
 for(let i=0;i<p.length;i++){
   const a=p[i],b=p[(i+1)%p.length],da=d(a),db=d(b);
   if(!Number.isFinite(da)||!Number.isFinite(db))throw Error('nonfinite clip');
   if(da>=0)out.push(a);
   if((da>=0)!==(db>=0))out.push(a.clone().lerp(b,da/(da-db)));
 }
 return out;
}

function include(bands,uv,du,dv){
 const n=bands.length;
 const u=du+pad/W;
 // Closed strips, including the exterior rays of the two clamp-to-edge strips.
 const first=Math.max(0,Math.min(n-1,Math.floor(n*(Math.min(...uv.map(v=>v.x))-u))-1));
 const last=Math.max(0,Math.min(n-1,Math.ceil(n*(Math.max(...uv.map(v=>v.x))+u))));
 for(let j=first;j<=last;j++){
   let p=uv;
   if(j)p=clip(p,a=>a.x-j/n+u);
   if(j+1<n)p=clip(p,a=>(j+1)/n+u-a.x);
   for(const a of p){
     const lower=Math.max(0,Math.floor(clamp(a.y-dv)*H)-pad);
     const upper=Math.min(H,Math.ceil(clamp(a.y+dv)*H)+pad);
     bands[j][0]=Math.min(bands[j][0],lower);bands[j][1]=Math.max(bands[j][1],upper);
   }
 }
}
// Perspective attributes at pixel center can extrapolate at MSAA edges.
// P and Q map a triangle's barycentric coordinates to the two cameras' (clip x,y,w).
// For any covered sample, the offset relative to that location is at most one pixel.
// Change in mirror xyw / main w equals Q * inv(P) * (dx,dy,0).
function footprint(pv,m){
 const planes=new T.Frustum().setFromProjectionMatrix(pv).planes;
 const init=()=>Array.from({length:nt},()=>[H,0]);
 const full=init(),still=init(),kept=[0,0];
 let minDen=Infinity,minInv=Infinity,maxU=0,maxV=0;
 for(let i=0;i<g.index.count;i+=3){
   const t=[point(i),point(i+1),point(i+2)];
   let p=t;
   for(const plane of planes)p=clip(p,a=>plane.distanceToPoint(a)+.05);
   if(!p.length)continue;
   kept[+(i>=3*g.userData.s4.baseTriangles)]++;
   const P=xyw(t,pv);assert(Math.abs(P.determinant())>1e-11);
   const I=P.invert(),k=I.elements,h=xyw(t,m).multiply(I).elements;
   const change=j=>Math.abs(h[j])*2/width+Math.abs(h[j+3])*2/heightPx;
   const inverseStep=Math.abs(k[0]+k[1]+k[2])*2/width+Math.abs(k[3]+k[4]+k[5])*2/heightPx;
   let minRatio=Infinity,uAbs=0,vAbs=0;
   const uv=p.map(a=>{
     const b=apply(a,m),c=apply(a,pv);
     assert(b.w>1&&c.w>1);
     minInv=Math.min(minInv,1-c.w*inverseStep);
     minRatio=Math.min(minRatio,b.w/c.w);
     uAbs=Math.max(uAbs,Math.abs(b.x/b.w));vAbs=Math.max(vAbs,Math.abs(b.y/b.w));
     return new T.Vector2(.5+.5*b.x/b.w,.5+.5*b.y/b.w);
   });
   const den=minRatio-change(2);
   assert(den>.1&&minInv>.1&&Number.isFinite(den));minDen=Math.min(minDen,den);
   const du=.5*(change(0)+uAbs*change(2))/den;
   const dv=.5*(change(1)+vAbs*change(2))/den;
   assert(Number.isFinite(du+dv));maxU=Math.max(maxU,du);maxV=Math.max(maxV,dv);
   // Shader f in [0,1.47]. Use a symmetric superset in both axes.
   include(full,uv,du+.0105,dv+.051);include(still,uv,du,dv);
 }
 assert(full.every(([lo,hi])=>lo<hi&&hi===H));
 assert(still.every(([lo,hi],j)=>lo>=full[j][0]&&hi<=full[j][1]));
 return {full,still,kept,minDen,minInv,maxU,maxV};
}

// Mirror-space halfplane test in world coordinates, no division by a sphere's center W.
function bounds(m,bands){
 const e=m.elements;
 const plane=(j,k)=>{
   const [x,y,z,d]=[0,4,8,12].map(i=>.5*e[j+i]+(.5-k)*e[3+i]);
   const n=Math.hypot(x,y,z);
   assert(n>0&&Number.isFinite(n+d));
   return s=>(x*s[0]+y*s[1]+z*s[2]+d)/n;
 };
 const strips=bands.map(([lo,hi],j)=>[
   plane(0,j/nt),plane(0,(j+1)/nt),plane(1,lo/H),plane(1,hi/H)
 ]);
 const depth=Math.hypot(e[3],e[7],e[11]);
 return s=>{
   if(!s||s.length!==4||!s.every(Number.isFinite)||s[3]<0)return false;
   const r=s[3]+.15;
   if(e[3]*s[0]+e[7]*s[1]+e[11]*s[2]+e[15]-depth*r<=1)return false;
   for(const [left,right,bottom,top]of strips){
     if(left(s)<-r||right(s)>r||bottom(s)<-r||top(s)>r)continue;
     return false;
   }
   return true;
 };
}
// Controls: beyond-edge UV still samples the edge, including the adjacent guarded texels.
for(const [x,y,j]of [[1.2,1.2,nt-1],[-.3,-.2,0]]){
 const test=Array.from({length:nt},()=>[H,0]);
 include(test,[new T.Vector2(x,y)],.0105,.051);
 assert.deepEqual(test[j],j?[H-pad,H]:[0,pad]);
}
assert(clip([new T.Vector2(-1,0),new T.Vector2(0,0)],p=>p.x).length>0);
const rows=[];
for(const x of views){
 const q=json(join(traces,'sample'+x+'.json')),pv=new T.Matrix4().fromArray(q.main.pv);
 const m=new T.Matrix4().fromArray(q.mirror.pv);
 assert(q.main.pv.concat(q.mirror.pv).every(Number.isFinite));
 const node=q.nodes.filter(v=>v[2]==='s4/lake-and-river');assert.equal(node.length,1);
 const w=node[0],counts={};

 assert.deepEqual(w[14],[...g.boundingSphere.center.toArray(),g.boundingSphere.radius]);
 assert(w[5]&&w[8]&&w[15]&&w[16]==='ShaderMaterial'&&w[18]&&!w[6]&&!w[7]);
 assert(q.state.safe&&q.frame.order.join()==='mirror,main,grade'&&q.frame.yaw!==undefined);
 assert(q.frame.target.join()==='768,480'&&q.frame.mainInfo.map.join()==='1536,1536');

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

 const {full,still,kept,minDen,minInv,maxU,maxV}=footprint(pv,m);
 const disjoint=bounds(m,full),noWaves=bounds(m,still);
 assert(!disjoint(null)&&!disjoint([0,0,NaN,1])&&!disjoint([0,0,0,1e6]));
 // A point well below the band can be excluded. A sphere at that same center
 // with a rim touching the band must stay. Neither is a real draw.
 const below=new T.Vector3(0,-.36,.99).applyMatrix4(m.clone().invert()).toArray();
 assert(disjoint([...below,0])&&!disjoint([...below,2]));
 const nodes=new Map(q.nodes.map(o=>[o[0],o])),inside=new Set(q.mirror.checks.filter(i=>i>0).map(i=>i-1));
 let geometric=0,rigidScreen=0,instanced=0,other=0,withoutWave=0,triangles=0;
 for(const [id,c,t]of q.mirror.draw){
   const o=nodes.get(id);assert(o);
   const s=o[14];
   const a=disjoint(s),b=noWaves(s);
   if(b)withoutWave+=c;
   if(!a)continue;
   assert(b);
   geometric+=c;triangles+=t;
   // Post-grade metadata is only a screening predicate, never proof of mirror-time immutability.
   if(o[3]==='Mesh'&&!o[4]&&o[5]&&o[8]&&inside.has(id)&&o[10]==='BoxGeometry'&&o[15]&&
      o[16]==='MeshLambertMaterial'&&!o[18]&&!o[20]&&!o[21]&&!o[22])rigidScreen+=c;
   else if(o[3]==='InstancedMesh')instanced+=c;
   else other+=c;
 }
 assert.equal(geometric,rigidScreen+instanced+other);assert(withoutWave>=geometric);
 const lower=full.map(b=>b[0]);
 rows.push({x,counts,frame:ref.draw,kept,minDen,minInv,maxU,maxV,lower,
   minRow:Math.min(...lower),maxRow:Math.max(...lower),coveredTexels:lower.reduce((v,y)=>v+(H-y)*W/nt,0),
   geometric,triangles,rigidScreen,instanced,other,withoutWave});
}
const sum=fn=>rows.reduce((s,r)=>s+fn(r),0);
const totals={frame:sum(r=>r.frame),mirror:sum(r=>r.counts.mirror[0]),geometric:sum(r=>r.geometric),
 rigidScreen:sum(r=>r.rigidScreen),instanced:sum(r=>r.instanced),other:sum(r=>r.other),withoutWave:sum(r=>r.withoutWave)};
const {steps,advanceSec,wallSec}=census.advance;
console.log(JSON.stringify({pin,source,archive,surveyHash,web:end.web,engine:T.REVISION,geometry:g.userData.s4,
 original:{steps,advanceSec,wallSec,width,height:heightPx},reflection:{W,H,nt,pad,top:H,linear:true,mipmaps:false,clamp:true},
 rows,totals,candidate:false,certifiedSavedCalls:0,browserLaunches:0,simulationSec:0,hardware:'NOT RUN',pixels:'NOT RUN'},null,2));
