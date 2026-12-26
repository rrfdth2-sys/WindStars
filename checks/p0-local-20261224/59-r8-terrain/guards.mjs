// Real Three r180, R8 land generator on a flat fixture, no renderer timing or physics.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync as read} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
const src=resolve(process.argv[2]),require=createRequire(join(src,'package.json'));
const ts=require('typescript'),T=require('three');
assert.equal(T.REVISION,'180');
const sha=s=>createHash('sha256').update(s).digest('hex');
const tsText=read(new URL('p0-terrain59.ts',import.meta.url),'utf8');
const land=read(join(src,'src/land.ts'),'utf8');
assert.equal(sha(land),'f8a98615b28009610fc03a70e105aae80eb41cbf70577022dd59fc798ade3914');
function compile(code,vars={}){
  const js=ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
  const out={};new Function('require','exports',...Object.keys(vars),js)(k=>{if(k==='./p0-return59')return vars.returnCells;assert.equal(k,'three');return T},out,...Object.values(vars));return out;
}
const extra=read(new URL('p0-return59.ts',import.meta.url),'utf8');
const {installTerrain59}=compile(tsText,{returnCells:compile(extra)});
const {terrain}=compile(land.slice(land.indexOf('export function terrain(')),{
 T,PI:Math.PI,height:()=>0,baked:()=>new T.Color(1,1,1),perforated:()=>false,localOpenIntersects:()=>false,
 lithology:()=>false,exteriorDistricts:[]});
const scene=new T.Scene(),root=new T.Group();terrain(scene,false)(1);
root.name="m02.forge.recovered.closed-survey";scene.add(root);
const geo=new T.BoxGeometry(),mat=new T.MeshLambertMaterial();
const rows=[];
function add(x,y,z,n){
  const o=new T.InstancedMesh(geo,mat,n);root.add(o);rows.push(o);
  o.name="m02.forge.visual.aa."+[x,y,z].map(x=>Math.floor(x/48)).join(',');
  const m=new T.Matrix4().makeTranslation(x,y,z);
  for(let i=0;i<n;i++)o.setMatrixAt(i,m);o.computeBoundingSphere();return o;
}
const hidden=add(10,-20,-100,2),above=add(12,3,-150,3),close=add(8,-1,-25,4),outside=add(800,5,-140,52202);
const c=new T.PerspectiveCamera(67,16/9,.07,950);c.position.set(10,12,0);c.lookAt(10,0,-70);c.layers.enable(1);
const mirror=c.clone();mirror.position.y=-12;mirror.layers.set(0);
const tile=scene.children.find(t=>t.isLOD&&t.position.x===26&&t.position.z===-26);
const surface=tile.levels[0].object,other=tile.levels[1].object;
let sample,depth=24,throwAfter=false,target=null,updates=0;
const before=scene.onBeforeRender;
const r={sortObjects:true,xr:{enabled:false},clippingPlanes:[],capabilities:{logarithmicDepthBuffer:false},
 shadowMap:{autoUpdate:true},getRenderTarget:()=>target,getContext:()=>({DEPTH_BITS:3414,getParameter:()=>depth}),
 render(s,v){
   s.updateMatrixWorld();v.updateMatrixWorld();s.onBeforeRender(this,s,v,target);
   const shown=root.children.filter(o=>o.visible);
   const pool=shown.find(o=>o.name.startsWith('p0-59/'));
   sample={originals:shown.filter(o=>rows.includes(o)).length,packed:pool?.count??0,version:pool?.instanceMatrix.version};
   if(throwAfter)throw Error('forced failure');
 }};
const raw=r.render,results=[];
function run(label,expected,orig=0,camera=c){
 const flags=rows.map(o=>o.visible);
 r.render(scene,camera);
 assert.equal(sample.packed,expected,label);assert.equal(sample.originals,orig,label);
 assert.deepEqual(rows.map(o=>o.visible),flags,label);assert.equal(scene.onBeforeRender,before);
 assert(root.children.slice(4).every(o=>!o.visible));results.push(label);
 return sample;
}
function change(obj,key,value,label,count,orig=0){
 const old=obj[key];obj[key]=value;try{run(label,count,orig)}finally{obj[key]=old}
}
function install(){const fn=installTerrain59(r,scene,c);assert.equal(typeof fn,'function');return fn}
function undo(fn){fn();assert.equal(r.render,raw);assert.equal(root.children.length,4)}
let off=install();
const v=run('surface hides deep box only',7).version;
assert.equal(run('repeat uses same matrix buffer',7).version,v);
target={};r.shadowMap.autoUpdate=false;run('mirror independent',9,0,mirror);target=null;r.shadowMap.autoUpdate=true;
run('returned main',7);
change(above,'visible',false,'honor hidden source',4);
change(tile,'visible',false,'missing terrain',9);
change(tile,'autoUpdate',false,'inactive LOD',9);
change(surface.material,'transparent',true,'transparent floor',9);
change(surface.material,'depthWrite',false,'unwritten depth',9);
change(surface.material,'side',T.BackSide,'wrong face',9);
change(surface.material,'wireframe',true,'wireframe',9);
change(surface.material,'onBeforeCompile',()=>{},'changed shader',9);
change(surface.geometry.drawRange,'count',3,'partial draw',9);
change(other.geometry.index,'version',12,'far index edit',9);
change(surface.geometry.attributes.position,'version',13,'vertex edit',9);
change(r,'localClippingEnabled',true,'clip enabled',9);
change(r,'clippingPlanes',[new T.Plane()],'clip plane',9);
change(r.capabilities,'logarithmicDepthBuffer',true,'log depth',9);
change(c.position,'y',-8,'underground observer',9);
change(c,'near',1,'custom near',9);
change(r,'sortObjects',false,'custom order',0,4);
change(r.xr,'enabled',true,'XR',0,4);
change(hidden,'castShadow',true,'caster returned to stock',0,4);
change(hidden,'receiveShadow',true,'receiver returned to stock',0,4);
change(hidden,'count',1,'changed count',0,4);
change(hidden.instanceMatrix,'version',1,'changed instances',0,4);
change(root.position,'x',1,'moving root',0,4);
change(hidden,'material',new T.MeshLambertMaterial(),'new material',0,4);
change(geo.attributes.position,'version',9,'unit box edit',0,4);
throwAfter=true;
assert.throws(()=>r.render(scene,c),/forced failure/);
assert.equal(scene.onBeforeRender,before);assert(rows.every(o=>o.visible));throwAfter=false;
run('restore after thrown render',7);
undo(off);
depth=16;off=install();run('16-bit depth excluded',9);undo(off);depth=24;
for(const [name,mesh] of [['near',surface],['far',other]]){
 const arr=mesh.geometry.index.array,old=arr[0];arr[0]=arr[1];
 off=install();run('malformed '+name+' triangle',9);undo(off);arr[0]=old;
}
off=install();
const p=new T.Matrix4(),f=new T.Frustum();
let cases=0,skipped=0;
for(const y of [-12,-.2,1,5,12,64])for(let i=0;i<24;i++){
 c.position.set(10,y,0);c.rotation.order='YXZ';c.rotation.set(-.13,i*Math.PI/12,0);c.updateMatrixWorld();
 f.setFromProjectionMatrix(p.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
 const visible=rows.filter(o=>f.intersectsObject(o));
 const all=visible.reduce((n,m)=>n+m.count,0);
 r.render(scene,c);
 if(sample.packed!==all){
   assert(visible.includes(hidden)&&y>0);assert.equal(sample.packed,all-2);skipped++;
 }
 cases++;
}
undo(off);assert(skipped>0);

// World-space structure: two pass buffers, exact z/id order, hidden, clipped,
// invalidated and exceptional paths. Source material and geometry are untouched.
const sr=new T.Group();sr.name='m02.return-heavy-sample';scene.add(sr);
const staticMat=new T.MeshLambertMaterial({side:T.DoubleSide});
const parts=[-13,-6,-20,-6,-2,8].map((z,id)=>{
 const geom=new T.BufferGeometry();
 const a=new Float32Array([-.2,0,z,.2,0,z,0,.2,z]);
 geom.setAttribute('position',new T.BufferAttribute(a,3));
 geom.setIndex(new T.BufferAttribute(new Uint32Array([0,1,2]),1));geom.computeVertexNormals();
 const mesh=new T.Mesh(geom,staticMat);mesh.receiveShadow=true;mesh.name='part '+id;
 sr.add(mesh);return mesh;
});
c.position.set(0,0,0);c.rotation.set(0,0,0);c.updateMatrixWorld();scene.updateMatrixWorld();
const [batch]=compile(extra).returnBatches59(scene);
assert(batch);const lanes=batch.lanes.map(l=>l.pool);
const attrs=lanes.map(m=>m.geometry.attributes);
assert.equal(attrs[0].position,attrs[1].position);assert.equal(attrs[0].normal,attrs[1].normal);
assert.notEqual(lanes[0].geometry.index,lanes[1].geometry.index);
function select(label,expect,pass=0){
 const masked=[],saved=parts.map(o=>o.visible);
 c.updateMatrixWorld();scene.updateMatrixWorld();
 f.setFromProjectionMatrix(p.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
 batch.select(f,p,pass,masked);
 const pool=lanes[pass];assert.equal(pool.visible,expect.length>0,label);
 assert.deepEqual(masked.map(o=>parts.indexOf(o)),expect,label);
 assert.equal(pool.material,staticMat);assert(pool.receiveShadow&&!pool.castShadow);
 if(expect.length){
   const geo=pool.geometry;
   assert.deepEqual([...geo.index.array.slice(0,geo.drawRange.count)],expect.flatMap(i=>[3*i,3*i+1,3*i+2]),label);
 }
 for(const m of masked){assert(!m.visible);m.visible=true}
 pool.visible=false;assert.deepEqual(parts.map(o=>o.visible),saved);
 results.push(label);return pool.geometry.index.version;
}
const rank=[4,1,3,0,2];
const v0=select('stable z and id',rank);assert.equal(select('index reuse',rank),v0);
parts[1].visible=false;
select('independent second pass',[4,3,0,2],1);
assert.equal(lanes[0].geometry.index.version,v0);parts[1].visible=true;
assert.equal(select('original pass retained',rank),v0);
parts[0].visible=false;select('changed first pass',[4,1,3,2]);parts[0].visible=true;
select('first pass restored',rank);
c.rotation.y=Math.PI;select('no pool for one visible',[]);c.rotation.y=0;
const first=parts[0],sg=first.geometry;
for(const [obj,key,value] of [[sr,'visible',false],[first,'castShadow',true],[first,'receiveShadow',false],
 [first,'renderOrder',1],[first,'frustumCulled',false],[first,'onBeforeRender',()=>{}],[first.position,'x',1],
 [first,'material',mat],[sg.attributes.position,'version',1],[sg.attributes.normal,'version',99],
 [sg.index,'version',1],[sg.drawRange,'count',0],[staticMat,'side',T.FrontSide],[staticMat,'wireframe',true]]){
 const orig=obj[key];obj[key]=value;
 try{select('static fallback '+results.length+' '+key,[])}finally{obj[key]=orig}
}
for(const pool of lanes){pool.removeFromParent();pool.geometry.dispose()}
off=install();throwAfter=true;assert.throws(()=>r.render(scene,c),/forced failure/);
assert(parts.every(o=>o.visible)&&rows.every(o=>o.visible));
assert(!scene.children.some(o=>o.name.startsWith('p0-59/')&&o.visible));
assert.equal(scene.onBeforeRender,before);throwAfter=false;undo(off);
assert(!scene.children.some(o=>o.name.startsWith('p0-59/')));
results.push('static exception and uninstall');

console.log(JSON.stringify({module:sha(tsText),structure:sha(extra),three:T.REVISION,results,cases,skipped,restore:true},null,2));
