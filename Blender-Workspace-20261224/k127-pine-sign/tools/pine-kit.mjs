// The operator works in stock sign coordinates, with +Y up and -Z facing
// the track. No arbitrary world point, imported model or solid primitive.
import assert from 'node:assert/strict';
import {T,V,checkedText,visualFragment,segment,digest,pins} from './pine-context.mjs';

const commonBox=new T.BoxGeometry();
const mats=new Map();
const tone=(color,basic=false)=>{
 const sig=color+'/'+basic;
 if(!mats.has(sig))mats.set(sig,basic?new T.MeshBasicMaterial({color,side:T.DoubleSide}):new T.MeshLambertMaterial({color,side:T.DoubleSide}));
 return mats.get(sig);
};
function artwork(){
 const s=checkedText('R4');
 assert(s.includes('ink.fillText("栖灯驿"'));
 const colors=Object.fromEntries([...segment(s,' const palette={',' const originalSurface').matchAll(/(\w+):painter\((0x[0-9a-f]+),/g)].map(m=>[m[1],Number(m[2])]));
 assert(['tile','tileRib','ridge','rib','wood','edge','red'].every(k=>colors[k]));
 const fn=segment(s,' function roofRibbon(',' for(const h of [-1,1]){');
 const rolled=segment(s,' roofRibbon([[-.36,8.55]',' for(const side of [-1,1])for(const floor');
 const path=segment(s,' const path=(key:keyof typeof palette',' // Wrap the existing plinth');
 const rims=[];
 visualFragment(path+fn+rolled,{add:(geo,key,x,y,z)=>{assert(x===0&&y===0&&z===0);rims.push([geo,key]);}});
 assert.deepEqual(rims.map(v=>v[0].attributes.position.count),[203,145,90]);
 return {colors,rims};
}
export const art=artwork();
export function validateRecipe(r){
 assert.deepEqual(Object.keys(r).sort(),['schema','scope','station','base','originalRecipes','variants','collision','pointLights','approved'].sort());
 assert.equal(r.schema,'windstars.pine.sign.overlay.1');assert.equal(r.scope,'isolated-visual-only');
 assert.equal(r.base,pins.four);assert.equal(r.station,'m02.silver-ridge.a');
 assert.deepEqual(r.originalRecipes,['ridge-tide-link.recipe','ridge-transfer.candidate']);
 assert(r.collision===false&&r.pointLights===0&&r.approved===false);
 assert(r.variants.length>=1&&r.variants.length<=4&&new Set(r.variants.map(v=>v.key)).size===r.variants.length);
 for(const v of r.variants){
   assert.deepEqual(Object.keys(v).sort(),['key','lanterns','warm','scale','sillM','eaveM'].sort());
   assert(/^[a-z][a-z0-9-]{1,14}$/.test(v.key)&&typeof v.warm==='boolean');
   assert([1,2].includes(v.lanterns));
   assert([v.scale,v.sillM,v.eaveM].every(Number.isFinite));
   assert(v.scale>=.72&&v.scale<=.87);
   assert(v.sillM>=(v.lanterns===1?1:1.14)&&v.sillM<=1.24);
   assert(v.eaveM>=v.sillM+.22&&v.eaveM<=1.6);
 }
 return r;
}
// Keep the R4 crest's authored top grid. Add a closed lower surface for a
// readable underside in the editor. LOD1 uses a subset of the same grid.
function ceramic(source,nRows,width,thickness,far,fill=false){
 const columns=far?[0,3,7,14,21,25,28]:Array.from({length:29},(_,i)=>i);
 const rows=far?[0,Math.floor(nRows/2),nRows-1]:Array.from({length:nRows},(_,i)=>i);
 const coords=[],uv=[],faces=[],h=rows.length,w=columns.length,N=w*h;
 const a=source.attributes.position,t=source.attributes.uv;
 for(const bottom of [false,true])for(const x of columns)for(const z of rows){
   const k=x*nRows+z;
   const px=a.getX(k)*width/14.26,py=2.896+(a.getY(k)-8.55)*.48,pz=a.getZ(k)*.68;
   coords.push(px,fill?(bottom?2.845:py-.017):py-(bottom?thickness:0),pz);
   uv.push(t.getX(k),t.getY(k));
 }
 const quad=(i,j,k,l)=>faces.push(i,j,k,i,k,l);
 for(let x=0;x<w-1;x++)for(let z=0;z<h-1;z++){
   const k=x*h+z;
   quad(k,k+1,k+1+h,k+h);quad(k+N,k+h+N,k+h+1+N,k+1+N);
 }
 for(let z=0;z<h-1;z++){
   const k=(w-1)*h+z;
   quad(z,z+N,z+1+N,z+1);quad(k,k+1,k+1+N,k+N);
 }
 for(let x=0;x<w-1;x++){
   const k=x*h,j=k+h-1;
   quad(k,k+h,k+h+N,k+N);quad(j,j+N,j+h+N,j+h);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(coords,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(faces);g.computeVertexNormals();
 return g;
}
export function generate(context,variant,lod){
 const {sign,mineLanternBatch}=context;
 const near=lod==='near',far=lod==='far';assert(near||far);
 const root=new T.Group();root.name='Review / '+variant.key+' / '+lod;
 const {colors:c,rims}=art;
 const {sillM:w,eaveM:e,lanterns:n,scale,warm}=variant;
 const put=(name,geo,mat,position,scale,rot=0)=>{
   const m=new T.Mesh(geo,mat);m.name=name;m.position.fromArray(position);m.scale.fromArray(scale);m.rotation.z=rot;
   root.add(m);return m;
 };
 const box=(name,id,xyz,size,angle=0)=>put(name,commonBox,tone(c[id]),xyz,size,angle);
 const top=2.38;
 // The only low element fits inside the existing post projection. Its
 // lower tenon joins the existing post inside the board, behind the text.
 box('mast.tenon','wood',[0,1.764,0],[.097,1.188,.058]);
 if(near){
   for(const [i,y] of [1.378,1.447,2.186,2.231].entries()){
     box('mast.collar.'+i,i%2?'edge':'red',[0,y,0],[.118,i===0?.059:.027,.091]);
   }
   for(const side of [-1,1]){
     box('mast.fillet.'+side,'edge',[side*.034,1.816,-.030],[.008,.704,.007]);
   }
   box('mast.seal','edge',[0,1.814,-.033],[.046,.046,.011],Math.PI/4);
 }
 box('sill.lower','edge',[0,2.266,0],[w-.118,.038,.217]);
 const shelf=box('sill.bearing','wood',[0,2.327,0],[w,.106,.282]);
 if(near){
   for(const side of [-1,1]){
     box('sill.hand.'+side,'edge',[side*(w*.5-.054),2.327,0],[.046,.121,.303]);
     box('sill.reveal.'+side,'red',[0,2.325,side*.141],[w-.139,.039,.012]);
   }
 }
 // The below-lamp contact probe targets just the real upper face of
 // the carrying timber, never an invented horizontal ground datum.
 root.updateMatrixWorld(true);
 const batch=mineLanternBatch(),place=n===1?[0]:[-w*.298,w*.298];
 for(const x of place)batch.at(x,top+.116+.15*scale,0,{scale,warm,yaw:Math.PI/8});
 const lamps=new T.Group(),lampProbe=[];
 const trace=batch.mount(lamps,(o,d,limit)=>{
   const ray=new T.Raycaster(o,d,0,limit);
   const hit=ray.intersectObject(shelf,false)[0];
   if(!hit)return null;
   const normal=hit.face.normal.clone().transformDirection(shelf.matrixWorld);
   lampProbe.push({error:Math.abs(hit.point.y-top),upright:normal.y});
   return {distance:hit.distance,normal};
 });
 assert(trace.total===n&&trace.floor===n&&!trace.wall&&!trace.skipped);
 assert(lampProbe.length===n&&lampProbe.every(p=>p.error<.00001&&p.upright>.9999));
 const lampClear=2.838-(top+.116+.384*scale);
 assert(lampClear>.005);
 let ironBox=0,glassCount=0,baseCount=0,hoodCount=0,pedestalCount=0;
 lamps.updateMatrixWorld(true);
 lamps.traverse(o=>{
   if(!o.isInstancedMesh)return;
   for(let i=0;i<o.count;i++){
     const m=new T.Matrix4(),rgb=new T.Color();
     o.getMatrixAt(i,m);
     const isGlass=o.name==='glass-lens',simple=o.geometry.type==='BoxGeometry';
     let role;
     if(simple){
       // A pair may cross the native 28 m bucket boundary. Each
       // individual batch appends its own supporting pieces at the end.
       const rows=o.count/7;assert(Number.isInteger(rows)&&rows>0);
       const k=ironBox++;
       role=i<5*rows?((i%5===0?'finial.':'guard.')+k):'pedestal.'+(pedestalCount++);
       if(far&&i<5*rows)continue;
     }else if(isGlass){role='lens.'+(glassCount++);o.getColorAt(i,rgb);}
     else role=o.geometry.parameters.radiusTop===1?'base.'+(baseCount++):'hood.'+(hoodCount++);
     const material=tone(isGlass?rgb.getHex():o.material.color.getHex(),isGlass);
     const mesh=new T.Mesh(simple?commonBox:o.geometry,material);mesh.name='lamp.'+role;
     m.decompose(mesh.position,mesh.quaternion,mesh.scale);
     root.add(mesh);
   }
 });
 assert.equal(glassCount,n);assert.equal(ironBox,7*n);assert.equal(pedestalCount,2*n);assert.equal(baseCount,n);assert.equal(hoodCount,n);
 // Posts join the timber sill and lintel. The paired lantern design uses
 // a central pier. The single lantern sits between two narrower piers.
 const xs=n===1?[-w*.339,w*.339]:[0];
 for(const [i,x] of xs.entries()){
   box('stand.'+i,'wood',[x,2.611,0],[n===1?.085:.122,.5,.123]);
   if(near){
     for(const [k,y] of [2.402,2.806].entries())box('stand.trim.'+i+'.'+k,k?'red':'edge',[x,y,0],[n===1?.11:.152,.043,.151]);
     for(const side of [-1,1]){
       if(n===1&&Math.sign(x)!==side)continue;
       box('brace.'+i+'.'+side,'wood',[x+side*.083,2.763,0],[.273,.052,.081],side*.68);
     }
   }
 }
 box('lintel','wood',[0,2.875,0],[w+.039,.074,.32]);
 if(near){
   for(const sign of [-1,1])box('lintel.trim.'+sign,'edge',[0,2.855,sign*.159],[w+.05,.027,.024]);
 }
 const atOrigin=(name,g,key)=>put(name,g,tone(c[key]),[0,0,0],[1,1,1]);
 // The lower timber bed shares the same swept eaves. Keep its width so
 // the rim seats continuously even at the high, upturned ends.
 atOrigin('roof.timber',ceramic(rims[0][0],7,e,.026,true,true),'wood');
 atOrigin('roof.ceramic',ceramic(rims[0][0],7,e,.029,far),'tile');
 if(near){
   atOrigin('roof.ridge',ceramic(rims[1][0],5,e,.036,false),'ridge');
   const roll=rims[2][0].clone();
   roll.translate(0,-8.55,0).scale(e/14.26,.48,.68).translate(0,2.896,0);
   atOrigin('roof.roll',roll,'rib');
 }
 root.updateMatrixWorld(true);
 assert.equal(new Set(root.children.map(m=>m.name)).size,root.children.length);
 const bounds=new T.Box3().setFromObject(root,true);
 assert(bounds.min.y>1.15&&bounds.max.y<3.4);
 const audit={sourceLamp:'mineLanternBatch',count:n,originalDrawGroups:trace.draws,baseRays:lampProbe.length,
   maxSeatErrorM:+Math.max(...lampProbe.map(v=>v.error)).toFixed(9),minLampAirM:+lampClear.toFixed(6),
   originalR4Grid:[rims[0][0].attributes.position.count,rims[1][0].attributes.position.count],parts:root.children.length,
   triangles:root.children.reduce((sum,q)=>sum+(q.geometry.index?.count||q.geometry.attributes.position.count)/3,0)};
 return {root,audit};
}
