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
assert.equal(hash(read(record)),load(new URL('./survey.json',import.meta.url)).hash);
const req=createRequire(join(root,'package.json')),T=req('three');
const env=load(join(root,'../observed.json')).effective;
const build=await req('esbuild').build({stdin:{contents:'export {atmosphere} from "./src/sky";export * from "./src/world/footprint118";export {studies} from "./src/cartography/active";export {clearDryPortalView,clearWestApproachView} from "./src/cartography/regional-portal-view";export {revealWestCeiling} from "./src/cartography/west-rim";',resolveDir:root,loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,external:['three'],
 define:{'import.meta.env':JSON.stringify({...env,PROD:true,DEV:false,VITE_WS_M02_DUAL:'1',VITE_WS_PRIVATE_P0_WATER118:'1'}),'__WS_PRIVATE_CREEK__':'true'},
 plugins:[{name:'read-original-field',setup(b){b.onResolve({filter:/\/districts\.json$/},()=>({path:district}));b.onResolve({filter:/\/surface-flora-compiled\.json$/},()=>({path:flora}))}}]});
globalThis.location=new URL('https://appassets.androidplatform.net/index.html');
const out={exports:{}};
new Function('require','module','exports',build.outputFiles[0].text)(req,out,out.exports);
const {atmosphere,install118,below118}=out.exports;
const scene=new T.Scene(),sky=atmosphere(scene),cam=new T.PerspectiveCamera(53,1.6,.07,950);
sky.quality(2);
const {studies,clearDryPortalView,clearWestApproachView,revealWestCeiling}=out.exports,approved=studies[0].caveStudy;
if(approved.regional)clearDryPortalView(scene,approved.regional);
if(approved.westRim){revealWestCeiling(scene);if(approved.westBands)clearWestApproachView(scene,approved.westBands)}
scene.updateMatrixWorld(true);
const lake=scene.getObjectByName('s4/lake-and-river'),m=lake.material,p=lake.geometry.attributes.position,i=lake.geometry.index,u=m.uniforms,tex=u.reflection.value;
for(const [k,x] of [['positions',p.array],['indices',i.array],['vertex',m.vertexShader],['fragment',m.fragmentShader]])assert.equal(hash(x),data.info[k],k);
const gl={getShaderPrecisionFormat(){return {precision:23}}};
let rt=null,tgt,raised=false,lights=0;
const direct=()=>{lights++},r={xr:{enabled:false},capabilities:{precision:'highp'},shadowMap:{autoUpdate:true,needsUpdate:false},domElement:new EventTarget(),
 getContext:()=>gl,autoClear:true,autoClearDepth:true,autoClearColor:true,clippingPlanes:[],localClippingEnabled:false,
 getRenderTarget:()=>rt,setRenderTarget:x=>{rt=x;if(x)tgt=x},renderBufferDirect:direct,
 render(s,c){if(raised)throw Error('staged throw');r.renderBufferDirect(c,s,lake.geometry,m,lake,null)}};
install118(r,scene,cam);
function setFrame(frame){
 const f=frame.main;
 cam.position.fromArray(f.eye);cam.rotation.fromArray(f.euler);cam.projectionMatrix.fromArray(f.P);cam.updateMatrixWorld(true);
}
function draw(){
 sky.reflect(r,cam,true);
 assert.equal(rt,null);assert.equal(r.renderBufferDirect,direct);assert.equal(r.shadowMap.autoUpdate,true);assert.equal(lake.visible,true);
 return r.render.__water118();
}
const rows=[];
for(const f of data.frames){
 setFrame(f);const q=draw();
 rows.push([f.label,q.state,q.row]);assert.equal(q.skipped,q.row===480?1:0);
}
assert.deepEqual(rows.map(r=>r[1]),['partial','partial','partial','partial','empty','empty','full','partial','partial']);
setFrame(data.frames[0]);
const standard=draw(),guards=[];
function check(name,o,k,bad){
 const old=o[k];o[k]=bad;
 try{assert.equal(draw().state,'full',name)}finally{o[k]=old}
 assert.deepEqual(draw(),standard,name+' recover');guards.push(name);
}
check('wave',u.waves,'value',.29);check('weather NaN',u.rain,'value',NaN);check('time NaN',u.time,'value',NaN);
check('height',lake.position,'y',.01);check('scale',lake.scale,'x',2);check('parent transform',scene.position,'z',1);
check('moving geometry',p.array,7,p.array[7]+.125);check('index edit',i.array,4,17);check('version',p,'version',p.version+1);
check('shader',m,'fragmentShader',m.fragmentShader+' ');check('compile hook',m,'onBeforeCompile',()=>{});
check('water hook',lake,'onBeforeRender',()=>{});check('scene hook',scene,'onBeforeRender',()=>{});
check('wrap',tex,'wrapT',T.RepeatWrapping);check('filter',tex,'minFilter',T.NearestFilter);
check('mips',tex,'generateMipmaps',true);check('aniso',tex,'anisotropy',2);check('flip',tex,'flipY',true);
check('scissor',tgt,'scissorTest',true);check('msaa',tgt,'samples',4);check('viewport',tgt.viewport,'y',1);
check('shadow update',r.shadowMap,'needsUpdate',true);check('clear',r,'autoClear',false);
check('parent',cam,'parent',new T.Group());check('xr',r.xr,'enabled',true);check('clip',r,'localClippingEnabled',true);
check('low camera',cam.position,'y',.4);check('asymmetry',cam.projectionMatrix.elements,8,.05);
check('roll',cam.rotation,'z',.1);check('environment',scene,'environment',tex);
const other=new T.Mesh(lake.geometry,m);scene.add(other);assert.equal(draw().state,'full');scene.remove(other);
const clone=new T.Mesh(lake.geometry,new T.ShaderMaterial({uniforms:{another:{value:tex}}}));scene.add(clone);assert.equal(draw().state,'full');scene.remove(clone);
assert.deepEqual(draw(),standard);guards.push('second mesh','new independent uniform');
for(const t of [0,1,5000.5,999999])for(const rain of [0,1]){
 sky.update(cam,cam.position,15,rain?2:0,t,'outside');assert.deepEqual(draw(),standard);
}
const box=new T.BoxGeometry(),mat=new T.MeshLambertMaterial(),o=new T.Mesh(box,mat);
o.modelViewMatrix.makeTranslation(0,-45,-100);
const test=()=>below118(o,box,mat,standard.row,cam.projectionMatrix.elements[5]);
assert(test());
for(const [key,x] of [['wireframe',true],['transparent',true],['displacementMap',tex],['onBeforeCompile',()=>{}]]){
 const old=mat[key];mat[key]=x;assert(!test());mat[key]=old;assert(test());guards.push('draw '+key);
}
o.modelViewMatrix.makeTranslation(0,1,-100);assert(!test());
o.modelViewMatrix.makeTranslation(0,-45,-1);assert(!test());
raised=true;assert.throws(()=>draw(),/staged throw/);assert.equal(r.renderBufferDirect,direct);
// The original outer sky.reflect lacks a finally block. Restore the test
// fixture after deliberate renderer failure, not a runtime recovery claim.
raised=false;r.setRenderTarget(null);r.shadowMap.autoUpdate=true;lake.visible=true;
assert.deepEqual(draw(),standard);r.domElement.dispatchEvent(new Event('webglcontextlost'));assert.equal(draw().state,'full');
console.log(JSON.stringify({scope:'CPU guard tests only. The four geometry/shader hashes match the original production Web.',rows,guards,weatherTime:8,changedView:true,nearBox:true,exceptionRestoredDirect:true,contextLost:true},null,2));
