// Classify calls from real r180 dispatch deltas. Object names and raw paths stay local.
import assert from 'node:assert/strict';
async function frame(label){
 const w=window.__draw129,r=w.r,c=r.domElement;
 const meta=w.meta??={},refs=w.refs??=new Map(),ref=o=>{if(!refs.has(o))refs.set(o,refs.size+1);return refs.get(o)};
 const last=w.last??=new Map(),found=w.found??=new Set(),mat=w.mat??={},geo=w.geo??={};
 const rootPath=o=>{const a=[];for(let n=o;n&&n.parent;n=n.parent)a.unshift([ref(n),n.name||n.type,n.type]);return a};
 const draw=r.renderBufferDirect,shadow=r.shadowMap.render;
 let pass=false,data=null;
 r.shadowMap.render=function(...a){pass=true;try{return shadow.apply(this,a)}finally{pass=false}};
 r.renderBufferDirect=function(...a){
   const [cam,sc,g,m,o,group]=a,info=r.info.render,calls=info.calls,tri=info.triangles;
   const ret=draw.apply(this,a),n=info.calls-calls;
   if(!data||!n)return ret;
   const lane=pass?'shadow':cam.isOrthographicCamera?'grade':r.getRenderTarget()?'reflection':'main';
   const t=data[lane]??={camera:[...cam.matrixWorld.elements,...cam.projectionMatrix.elements],rows:[]};
   const k=ref(o),mg=ref(g),mm=ref(m),src=Array.isArray(o.material)?o.material[group?.materialIndex]:o.material;
   if(!meta[k]){
     meta[k]={path:rootPath(o),attach:w.sites.get(o),obj:o.type,inst:!!o.isInstancedMesh,skinned:!!o.isSkinnedMesh,
       frustum:o.frustumCulled,cast:o.castShadow,receive:o.receiveShadow,order:o.renderOrder,layers:o.layers.mask,source:ref(src),
       opaque:!src?.transparent,custom:o.hasOwnProperty('onBeforeRender')||o.hasOwnProperty('onAfterRender'),parent:ref(o.parent),materialId:src?.id,geoId:g.id,objectId:o.id,matrixAuto:o.matrixAutoUpdate,unit:g.type==='BoxGeometry'&&g.parameters.width===1&&g.parameters.height===1&&g.parameters.depth===1,scale:o.matrixWorld.determinant()>0,groupOrder:o.parent?.renderOrder};
   }
   for(const a of [m,src])if(a&&!mat[ref(a)])mat[ref(a)]={type:a.type,name:a.name,transparent:a.transparent,side:a.side,alphaTest:a.alphaTest,opacity:a.opacity,texture:!!a.map,cache:a.customProgramCacheKey().slice(-50),vertexColors:a.vertexColors,depthWrite:a.depthWrite,color:a.color?.getHexString()};
   if(!geo[mg])geo[mg]={type:g.type,index:g.index?.count,position:g.attributes.position?.count,groups:g.groups?.length};
   const shape=JSON.stringify([o.matrixWorld.elements,mg,ref(src),src?.version,o.instanceMatrix?.version,o.instanceColor?.version,o.count]);
   if(last.has(k)&&last.get(k)!==shape)found.add(k);
   last.set(k,shape);
   t.rows.push([k,mg,mm,n,info.triangles-tri,o.count??1,m.side,group?.materialIndex??-1]);
   return ret;
 };

 const next=()=>new Promise(requestAnimationFrame);
 try{
  await next();
  data={};await next();const lanes=data;data=null;
  const state=w.read(),totals=Object.fromEntries(Object.entries(lanes).map(([k,v])=>[k,[v.rows.reduce((a,b)=>a+b[3],0),v.rows.reduce((a,b)=>a+b[4],0)]]));
  if(Object.values(totals).reduce((a,b)=>a+b[0],0)!==state.f.draw||Object.values(totals).reduce((a,b)=>a+b[1],0)!==state.f.tri)throw Error('census count mismatch');
  return {label,state,lanes,totals};
 }finally{r.renderBufferDirect=draw;r.shadowMap.render=shadow}
}
export async function run({page,cx,cy,width,height,save}){
 const local=[];
 const take=async label=>{
   const d=await page.evaluate(frame,label);assert(d.state.safe&&d.state.f.pins);
   console.log('129 '+label+' '+JSON.stringify(d.totals),d.state.f.serial);
   local.push(d);save(label,d);
 };
 await take('spawn');
 await page.mouse.move(cx,cy);await page.mouse.down({button:'right'});
 await page.mouse.move(cx+64,cy+3);await take('yaw');
 await page.mouse.move(cx+294,cy);await take('east');
 await page.mouse.move(cx,cy);await page.mouse.up({button:'right'});
 await page.keyboard.down('w');try{await take('walk')}finally{await page.keyboard.up('w')}
 const extra=await page.evaluate(()=>{const {meta,mat,geo,found}=window.__draw129;return {meta,mat,geo,changed:[...found]}});
 save('draws',{...extra,frames:local});
}
