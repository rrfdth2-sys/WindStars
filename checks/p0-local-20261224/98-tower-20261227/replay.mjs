import {pathToFileURL} from 'node:url';
// Offline CPU witness only. Restore saved camera matrices on the original
// assembled shaft. Compare frustum and painter order with the actual archive.
import {load} from './fixture.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {inflateSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const [root,archive,destination]=process.argv.slice(2);
const sha=b=>createHash('sha256').update(b).digest('hex');
const pin=JSON.parse(readFileSync(join(archive,'control.raw.json')));
assert.equal(pin.sha256,'cf5f6ae6832c446f882f93d614873dd8531b8d6a21f600b0643947196daa2c53');
assert.deepEqual(pin.parts,Array.from({length:6},(_,i)=>'control.0'+i+'.b64'));
const data=inflateSync(Buffer.from(pin.parts.map(k=>readFileSync(join(archive,k),'utf8').trim()).join(''),'base64'));
assert.equal(sha(data),pin.sha256);
const source=data.toString().trim().split('\n').map(s=>JSON.parse(s));
const meta=source[0].value;
const fixed=new Set(meta.groups.filter(x=>x.family==='shaft-steel').flatMap(x=>x.ids));
const cameras=source.filter(x=>x.key==='frame').flatMap(({value:f})=>['main','mirror'].filter(k=>f[k].camera).map(k=>({tag:f.tag,k,raw:f[k]})));
export async function run(sample){

 const {T,WebGLRenderLists,mountRailLift,buildShaftLeads,low,high,recipe,installTower98}=await load(root,true);
 const {map,plan,c,g}=buildShaftLeads(low.map.runs[0],high.map.runs[0],recipe);
 const s=new T.Scene(),parent=new T.Group(),main=new T.PerspectiveCamera(),mirror=new T.PerspectiveCamera();
 parent.name=map.id;s.add(parent);
 const lift=mountRailLift(parent,{id:c.id,center:g.center,forward:g.forward,riseM:c.measuredRiseM,
   deckLengthM:c.deckLengthM,widthM:c.deckWidthM,gaugeM:1.06},()=>({setTranslation(){}}),2.60,plan.sections);
 const ids=new Map(),mesh=[];
 lift.structure.traverse(o=>{ids.set(o,meta.shaft[0]+ids.size);if(o.isMesh)mesh.push(o)});
 const boxes=lift.structure.children.filter(o=>o.geometry?.type==='BoxGeometry');
 assert.deepEqual(new Set(boxes.map(o=>ids.get(o))),fixed);
 assert.equal(mesh.length,344);
 const mset=new Set(mesh.map(o=>ids.get(o)));
 const lists=new WebGLRenderLists(),list=lists.get(s,0);
 let mirrorPass=false;
 const renderer={capabilities:{isWebGL2:true,maxVertexUniforms:256},getRenderTarget:()=>mirrorPass?{}:null,renderLists:lists,
   sortObjects:true,xr:{enabled:false},localClippingEnabled:false,clippingPlanes:[],shadowMap:{type:T.PCFSoftShadowMap,autoUpdate:true},
   render(sc,cam){
     sc.updateMatrixWorld(true);
     const pv=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
     const frustum=new T.Frustum().setFromProjectionMatrix(pv,T.WebGLCoordinateSystem,false);
     list.init();
     for(const o of mesh){
       if(!cam.layers.test(o.layers)||!o.visible||!frustum.intersectsObject(o))continue;
       const point=new T.Vector4().copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld).applyMatrix4(pv);
       list.push(o,o.geometry,o.material,0,point.z,null);
     }
     list.finish();list.sort(null,null);
   }};
 const release=installTower98(renderer,s,main);
 assert(release);
 const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
 const pose=({raw,k})=>{
    mirrorPass=k==='mirror';renderer.shadowMap.autoUpdate=!mirrorPass;
    const cam=mirrorPass?mirror:main;
    cam.matrixWorld.fromArray(raw.camera);cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    cam.projectionMatrix.fromArray(raw.camera,16);cam.layers.mask=raw.camera[32];
    return cam;
 };
 const result=[];
 for(const item of cameras){
   const {tag,k,raw}=item,cam=pose(item);
   renderer.render(s,cam);
   if(sample)await sample(T,cam,list,item,source.find(y=>y.key==="frame"&&y.value.tag===tag).value.shadow.camera);
   const expected=raw.rows.filter(row=>mset.has(row[0]));
   const actual=[],flat=[],groups=[],components=[];
   for(const it of list.opaque){
     const a=it.object.__tower98;
     if(a)it.object.onBeforeRender(renderer,s,cam);
     const batch=a?a.rows:[it.object];actual.push(batch.map(x=>ids.get(x)));
     const start=flat.length;
     for(const [i,o] of batch.entries()){
       flat.push(ids.get(o));
       if(!fixed.has(ids.get(o)))continue;
       const mv=new T.Matrix4().multiplyMatrices(cam.matrixWorldInverse,o.matrixWorld),nm=new T.Matrix3().getNormalMatrix(mv);
       const src=[o.matrixWorld,mv,nm];
       for(const [j,m] of src.entries()){
         const check=new Float32Array(m.elements),n=check.length;
         if(a){
           const arr=[a.data.ws98Model,a.data.ws98View,a.data.ws98Normal][j].value;
           assert.deepEqual(arr.slice(i*n,(i+1)*n),check);
         }
         components.push(...check);
       }
     }
     if(a){
       assert(batch.every(x=>fixed.has(ids.get(x))&&x.scale.y<=8&&x.material===a.source&&Math.floor(x.position.y/8)===a.band));
       groups.push([start,batch.length,a.band]);
     }
   }
   const orig=expected.map(row=>row[0]),fo=orig.filter(x=>fixed.has(x)),ff=flat.filter(x=>fixed.has(x));
   assert.deepEqual(ff,fo);
   const full=same(flat,orig),gaps=groups.filter(([start,n])=>expected[start+n-1]?.[7]-expected[start]?.[7]!==n-1).length;
   const row={tag,k,actual69:raw.draw,tri69:raw.tri,originalMembers:orig.length,fixed:fo.length,
     matchedFullOrder:full,matchedFixedOrder:true,otherDrawGaps:gaps,components:sha(new Float32Array(components)),
     batches:groups.length,modeledFixedDraw:actual.filter(b=>fixed.has(b[0])).length,packed:groups.reduce((s,x)=>s+x[1],0),
     saved:groups.reduce((s,x)=>s+x[1]-1,0),order:sha(JSON.stringify(ff)),bands:[...new Set(fo.map(x=>expected.find(r=>r[0]===x)[2]))].sort()};
   result.push(row);
 }
 const total=key=>result.reduce((n,a)=>n+a[key],0);
 const summary={cameraCount:result.length,fullMatches:result.filter(x=>x.matchedFullOrder).length,interleaves:total('otherDrawGaps'),
  fixed:total('fixed'),packed:total('packed'),batches:total('batches'),modeledSavings:total('saved')};
 if(!sample)console.log(summary,JSON.stringify(result.slice(0,2)));
 if(!sample)console.log('unmatched',result.filter(x=>!x.matchedFullOrder||x.otherDrawGaps).map(x=>x.tag+'/'+x.k));
 assert(release());
 const report={scope:'CPU only. Original assembler, parked initial gate pose and original r180 frustum/order. Archive 96 control. No GPU timings or pixels.',
    original:pin.sha256,summary,rows:result};
 if(!sample)writeFileSync(destination,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)run().catch(e=>{console.error(String(e).slice(0,600));process.exitCode=1});
