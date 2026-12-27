// Exercise the original atmosphere, surfaceGeometry, shader and real camera
// transforms. The mock draw endpoint is solely for guard and rollback tests.
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {readFileSync as read} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const [root,district,flora,record]=process.argv.slice(2).map(p=>resolve(p));
const hash=b=>createHash('sha256').update(b).digest('hex');
const load=p=>JSON.parse(read(p));
assert.equal(hash(read(district)),'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4');
assert.equal(hash(read(flora)),'6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c');
const data=load(record),on=load(new URL('./on.json',import.meta.url));
for(const [k,v] of Object.entries(on.changed))assert.equal(hash(read(join(root,k))),v);
assert.equal(hash(read(record)),'4b06b646720a5e1c0ff6d9a6d711b54139d68886d64f5695b540638838f8f21f');
const req=createRequire(join(root,'package.json')),T=req('three');
const env=load(join(root,'../observed.json')).effective;
const build=await req('esbuild').build({stdin:{contents:'export {atmosphere} from "./src/sky";export {Grade} from "./src/render";export {studies} from "./src/cartography/active";export {clearDryPortalView,clearWestApproachView} from "./src/cartography/regional-portal-view";export {revealWestCeiling} from "./src/cartography/west-rim";',resolveDir:root,loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,external:['three'],
 define:{'import.meta.env':JSON.stringify({...env,PROD:true,DEV:false,VITE_WS_M02_DUAL:'1',VITE_WS_PRIVATE_P0_EMPTY119:'1'}),'__WS_PRIVATE_CREEK__':'true'},
 plugins:[{name:'read-original-field',setup(b){b.onResolve({filter:/\/districts\.json$/},()=>({path:district}));b.onResolve({filter:/\/surface-flora-compiled\.json$/},()=>({path:flora}))}}]});
globalThis.location=new URL('https://appassets.androidplatform.net/index.html');
const out={exports:{}};
new Function('require','module','exports',build.outputFiles[0].text)(req,out,out.exports);
const {atmosphere,Grade}=out.exports;
const scene=new T.Scene(),sky=atmosphere(scene),cam=new T.PerspectiveCamera(53,1.6,.07,950);
sky.quality(2);
const {studies,clearDryPortalView,clearWestApproachView,revealWestCeiling}=out.exports,approved=studies[0].caveStudy;
if(approved.regional)clearDryPortalView(scene,approved.regional);
if(approved.westRim){revealWestCeiling(scene);if(approved.westBands)clearWestApproachView(scene,approved.westBands)}
scene.updateMatrixWorld(true);
const lake=scene.getObjectByName('s4/lake-and-river'),m=lake.material,p=lake.geometry.attributes.position,i=lake.geometry.index,u=m.uniforms,tex=u.reflection.value;
for(const [k,x] of [['positions',p.array],['indices',i.array],['vertex',m.vertexShader],['fragment',m.fragmentShader]])assert.equal(hash(x),data.info[k],k);
const gl={getShaderPrecisionFormat(){return {precision:23}}};
let rt=null,tgt,draws=0,switches=0;
const grade=new Grade(),linked=new WeakMap();
const r={xr:{enabled:false},capabilities:{precision:'highp'},shadowMap:{autoUpdate:true,needsUpdate:false},domElement:new EventTarget(),
 getContext:()=>gl,autoClear:true,autoClearDepth:true,autoClearColor:true,clippingPlanes:[],localClippingEnabled:false,properties:linked,
 getRenderTarget:()=>rt,setRenderTarget:x=>{switches++;rt=x;if(x)tgt=x},
 render(s,c){draws++;assert.equal(s,scene);assert.notEqual(c,cam);assert.equal(lake.visible,false);assert.equal(r.shadowMap.autoUpdate,false)}};
const plain=new T.MeshBasicMaterial(),shader=new T.ShaderMaterial({uniforms:{foo:{value:2}}}),other=new T.Mesh(new T.BoxGeometry(),[plain,shader]);
scene.add(other);
sky.seal119(r,cam,grade.scene);
function setFrame(frame){
 const f=frame.main;
 cam.position.fromArray(f.eye);cam.rotation.fromArray(f.euler);cam.projectionMatrix.fromArray(f.P);
 // Deliberately leave the last matrixWorld in place. The current pose is authoritative.
}
function draw(){
 const d=draws,k=switches;
 sky.reflect(r,cam,true);
 assert.equal(rt,null);assert.equal(r.shadowMap.autoUpdate,true);assert.equal(lake.visible,true);
 assert.equal(switches-k,2*(draws-d));
 return draws-d;
}
const rows=[];
for(const f of data.frames){setFrame(f);rows.push([f.label,draw()])}
assert.deepEqual(rows.map(r=>r[1]),[1,1,1,1,0,0,1,1,1]);
setFrame(data.frames[4]);assert.equal(draw(),0);
const guards=[];
function check(name,o,k,bad){
 const old=o[k];o[k]=bad;
 try{assert.equal(draw(),1,name)}finally{o[k]=old}
 assert.equal(draw(),0,name+' recover');guards.push(name);
}
check('second material',other,'material',[plain,m]);check('new shader',other,'material',new T.ShaderMaterial());
check('second reference',shader.uniforms.foo,'value',tex);check('nested sampler',shader.uniforms.foo,'value',{a:[{x:tex}]});
check('alias',shader.uniforms.foo,'value',tex.clone());check('other map',plain,'map',tex);
check('grade',grade.uniforms.image,'value',tex);check('custom depth',other,'customDepthMaterial',plain);
check('custom distance',other,'customDistanceMaterial',plain);check('scene map',scene,'background',tex);
check('post env',grade.scene,'environment',tex);check('override',scene,'overrideMaterial',plain);
check('material hook',plain,'onBeforeCompile',()=>{});check('new callback',other,'onBeforeRender',()=>{});
linked.set(plain,{uniforms:{newSampler:{value:[tex]}}});assert.equal(draw(),1);linked.delete(plain);assert.equal(draw(),0);guards.push('compiled uniforms');
check('rain NaN',u.rain,'value',NaN);check('time NaN',u.time,'value',NaN);check('day NaN',u.day,'value',NaN);
check('height',lake.position,'y',.1);check('scale',lake.scale,'x',2);check('world transform',scene.position,'z',1);
check('moving position',p.array,7,p.array[7]+.125);check('index',i.array,4,17);check('version',p,'version',p.version+1);
check('vertex shader',m,'vertexShader',m.vertexShader+' ');check('fragment shader',m,'fragmentShader',m.fragmentShader+' ');
check('compile hook',m,'onBeforeCompile',()=>{});check('water hook',lake,'onBeforeRender',()=>{});
check('scene hook',scene,'onBeforeRender',()=>{});check('grade hook',grade.scene,'onBeforeRender',()=>{});
check('scissor',tgt,'scissorTest',true);check('msaa',tgt,'samples',4);check('viewport',tgt.viewport,'y',1);
check('shadow refresh',r.shadowMap,'needsUpdate',true);check('clear',r,'autoClear',false);
check('parent',cam,'parent',new T.Group());check('xr',r.xr,'enabled',true);check('clip',r,'localClippingEnabled',true);
check('low camera',cam.position,'y',.4);check('asymmetry',cam.projectionMatrix.elements,8,.05);
check('roll',cam.rotation,'z',.1);check('environment',scene,'environment',tex);check('warmup',r.domElement,'__p0Warm59',()=>({state:'active'}));
check('water shadow',lake,'castShadow',true);check('mirror tex',u.reflection,'value',new T.Texture());
// These are CPU state transitions only. Real pictures require the Web triplets.
const weather=[],snapshots=[],gate=sky.unused119;
const dome=scene.children.find(x=>x.geometry?.type==='SphereGeometry'&&x.renderOrder===-10);
assert(dome);
const snapshot=()=>[...dome.position.toArray(),...sky.sun.position.toArray(),...sky.sun.target.position.toArray(),
 ...sky.sun.color.toArray(),sky.sun.intensity,sky.ambient.intensity,...scene.fog.color.toArray(),scene.fog.density,
 u.time.value,u.rain.value,u.day.value,u.enabled.value,...u.vp.value.elements,lake.visible,r.shadowMap.autoUpdate,rt===null];
function compare(tag,t,rain){
 sky.update(cam,cam.position,15,rain?2:0,t,'outside');
 const start=draws,k=switches;
 const rows=[];
 for(const opt of [undefined,gate,undefined]){
   sky.unused119=opt;
   const n=draw();
   rows.push({calls:n,state:snapshot()});
 }
 sky.unused119=gate;
 assert.deepEqual(rows[0].state,rows[1].state);assert.deepEqual(rows[1].state,rows[2].state);
 assert.deepEqual(rows.map(z=>z.calls),tag==='away'?[1,0,1]:[1,1,1]);
 assert.equal(switches-k,2*(draws-start));assert.equal(u.time.value,t);assert.equal(u.rain.value,rain);
 snapshots.push([tag,t,rain,rows.map(x=>x.calls),hash(JSON.stringify(rows[0].state))]);
}
for(const t of [0,1,5000.5,999999])for(const rain of [0,1]){
 compare('away',t,rain);
 setFrame(data.frames[1]);compare('return',t,rain);
 setFrame(data.frames[4]);assert.equal(draw(),0);weather.push([t,rain]);
}
// Independent Float32 replay of every submitted index. Also exercise the
// conservative gap around the lower clip plane without drawing real frames.
const sweep={tested:0,skip:0,full:0,smallestLake:null,smallestReach:null,nearEdgeFull:0};
const mat=new T.Matrix4(),eye=new T.Matrix4(),b=data.frames[4].main;
for(let n=0;n<641;n++){
 const pitch=n<321?.33+n*.0005:.47;
 const yaw=n<321?0:(n-481)*.0105;
 cam.position.fromArray(b.eye);cam.rotation.set(pitch,yaw,0,'YXZ');
 cam.projectionMatrix.fromArray(b.P);
 const submit=draw();
 eye.compose(cam.position,cam.quaternion,cam.scale).invert();
 mat.multiplyMatrices(cam.projectionMatrix,eye);
 const e=new Float32Array(mat.elements),ds=[Infinity,Infinity,Infinity,Infinity];
 let lo=Infinity;
 for(let j=0;j<i.count;j++){
   const k=i.getX(j),x=p.getX(k),y=p.getY(k),z=p.getZ(k);
   const coord=a=>Math.fround(Math.fround(Math.fround(Math.fround(e[a]*x)+Math.fround(e[a+4]*y))+Math.fround(e[a+8]*z))+e[a+12]);
   const X=coord(0),Y=coord(1),W=coord(3);
   if(j<30)lo=Math.min(lo,-W-Y);
   else{
     ds[0]=Math.min(ds[0],X-W);ds[1]=Math.min(ds[1],-X-W);
     ds[2]=Math.min(ds[2],Y-W);ds[3]=Math.min(ds[3],-Y-W);
   }
 }
 const high=Math.max(...ds);
 sweep.tested++;
 if(submit){sweep.full++;if(lo>=0&&lo<=.5)sweep.nearEdgeFull++}
 else{
   sweep.skip++;assert(lo>.49&&high>.49,'unsafe clip');
   sweep.smallestLake=Math.min(sweep.smallestLake??Infinity,lo);
   sweep.smallestReach=Math.min(sweep.smallestReach??Infinity,high);
 }
}
assert(sweep.skip>0&&sweep.full>0&&sweep.nearEdgeFull>0);
setFrame(data.frames[4]);
const count=draws;
sky.reflect(r,cam,false);assert.equal(draws,count);assert.equal(u.enabled.value,0);
r.domElement.dispatchEvent(new Event('webglcontextlost'));assert.equal(draw(),1);
console.log(JSON.stringify({scope:'CPU guard tests with original shaders and nine measured camera poses. Mock endpoint only.',rows,guards,weather,snapshots,sweep,disabled:true,contextLost:true},null,2));
