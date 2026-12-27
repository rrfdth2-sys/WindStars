// Original object census and whole-group projection. No object visibility, layer,
// material, geometry, clipping, renderer order or shadow modifications.
export function observe(){
 const w=window.__ws96,{r,scene:s,camera:c}=w,el=r.domElement,g=r.getContext();
 const gpu=g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
 const sun=s.children.find(x=>x.isDirectionalLight&&x.castShadow);
 if(!s||!sun||!c||!w.run||w.run!==w.pending||!gpu.includes('SwiftShader')||navigator.onLine)throw Error('unexpected owner');
 const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
 const ids=new Map(),tag=o=>{if(!ids.has(o))ids.set(o,ids.size);return ids.get(o)};
 s.traverse(tag);
 const west=s.children.filter(o=>o.isGroup&&o.position.x===-144&&o.position.y===0&&o.position.z===0&&
   o.children.some(a=>a.isInstancedMesh&&a.instanceMatrix.count===510));
 const base=Object.getPrototypeOf(Object.getPrototypeOf(s));
 const families=new Map(),bins=new Map(),groups=[],members=new Map();
 // rail-lift-view.ts creates two child groups (deck and counterweight), two
 // tube arcs, two sheaves and four changing cables. Only DIRECT unit boxes
 // of the unique steel structure are stationary. All moving parts stay out.
 const shaft=s.children.filter(o=>o.name==='m02.ridge-tide').flatMap(o=>o.children)
   .filter(o=>o.isGroup&&o.children.filter(m=>m.isGroup).length===2&&
     o.children.filter(m=>m.geometry?.type==='TubeGeometry').length===2&&
     o.children.filter(m=>m.geometry?.type==='CylinderGeometry').length===6&&
     o.children.filter(m=>m.geometry?.type==='BoxGeometry').length>200);
 const identify=(o,root)=>{
   const n=o.name,p=root.name,m=o.material;
   if(p.startsWith('mine-lanterns/')&&o.parent===root&&o.isInstancedMesh)return ['lantern',tag(root),'reference'];
   if(shaft.length===1&&o.parent===shaft[0]&&o.isMesh&&!o.isInstancedMesh&&o.geometry.type==='BoxGeometry'&&m?.isMeshLambertMaterial)
      return ['shaft-steel',Math.floor(o.position.y/8),'aperture'];
   if(p==='m02.tide-ledge')return ['tide-mixed',null,'mixed'];
   if(p==='m02.ridge-tide'&&o.parent===root){
     const line=/^m02\.(tide-fixed-west|tide-fixed-east|shaft-low)\.steel\.\d+$/.exec(n);
     if(line&&o.isInstancedMesh)return ['lower-track',line[1],'static'];
     if(/^m02\.shaft\.toe-sleeper\.[0-8]$/.test(n))return ['lower-sleepers',0,'static'];
   }
   if(p==='m02.workshop.surveyed-earthwork'&&o.parent===root&&
     /^m02\.(tide-ledge\.(formation|[ab]\.(deck|apron))|ridge-tide\.low\.formation)\.(top|founded)$/.test(n))
     return ['lower-earthwork',n.replace(/\.(top|founded)$/,''),'static'];
   if(p==='m02.return-heavy-sample'&&n==='m02.ridge-tide.bored-adit')return ['adit',tag(root),'receive'];
   if(p==='m02.return-heavy-sample'&&/^m02\.(jade\.short-bore\.|north\.cw-main\.underpass\.)/.test(n))
     return ['bore-direct',tag(root),'receive'];
   if(west.length===1&&root===west[0]&&m?.isMeshBasicMaterial&&o.isMesh&&!o.isInstancedMesh&&
      !m.map&&['ffd793','91fbff'].includes(m.color.getHexString())&&
      ['OctahedronGeometry','CylinderGeometry','TorusGeometry'].includes(o.geometry.type))
     return ['west-decoration',Math.floor(o.matrixWorld.elements[14]/16),'cast'];
   if(n==='network/rock'||n==='network/geology'||n==='network/west-study')return ['mine-shell',tag(o),'custom'];
   if(n.startsWith('p0-59/m02.forge.visual.'))return ['forge-pool',null,'pooled'];
   if(n.startsWith('p0-59/return/'))return ['return-pool',null,'mixed'];
   if(p==='m02.shaft-upper-single-owner-points'||p==='m02.ridge-tide.switch')return ['moving-points',null,'dynamic'];
   if(p==='m02.ridge-tide.exchange.physical-lab'){
     if(n.includes('.fixed-track.region.'))return ['yard-regions',null,'surface'];
     return ['yard-mixed',null,'mixed'];
   }
   if(p==='m02.ridge-tide')return ['shaft-mixed',null,'mixed'];
   if(p==='m02.return-heavy-sample')return ['return-other',null,'mixed'];
   if(west.length===1&&root===west[0])return ['west-other',null,'mixed'];
   return null;
 };
 const empty=()=>[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
 function add(box,x,y,z){
   box[0]=Math.min(box[0],x);box[1]=Math.min(box[1],y);box[2]=Math.min(box[2],z);
   box[3]=Math.max(box[3],x);box[4]=Math.max(box[4],y);box[5]=Math.max(box[5],z);
 }
 const point=c.position.clone(),matrix=c.matrix.clone(),local=c.matrix.clone();
 function bounds(o,b){
   const p=o.geometry.attributes.position,min=empty();
   for(let i=0;i<p.count;i++)add(min,p.getX(i),p.getY(i),p.getZ(i));
   for(let j=0;j<(o.isInstancedMesh?o.count:1);j++){
     if(o.isInstancedMesh){o.getMatrixAt(j,local);matrix.multiplyMatrices(o.matrixWorld,local)}else matrix.copy(o.matrixWorld);
     for(let k=0;k<8;k++){
       point.set(min[k&1?3:0],min[k&2?4:1],min[k&4?5:2]).applyMatrix4(matrix);add(b,point.x,point.y,point.z);
     }
   }
   if(!b.every(Number.isFinite))throw Error('non-finite bounds');
 }
 function predicate(o,kind){
   const m=o.material,p=o.geometry.attributes.position;
   for(let a=o;a&&a!==s;a=a.parent)if(a.userData.dynamic||a.isLOD||!a.visible)return false;
   return !!(o.isMesh&&!o.isSkinnedMesh&&!o.isBatchedMesh&&!o.children.length&&o.layers.mask===1&&
    o.onBeforeRender===base.onBeforeRender&&o.onAfterRender===base.onAfterRender&&!o.morphTargetInfluences&&!o.morphTexture&&
    p?.itemSize===3&&!Object.keys(o.geometry.morphAttributes).length&&
    (m?.isMeshBasicMaterial||m?.isMeshLambertMaterial)&&m.visible&&!m.transparent&&m.opacity===1&&m.depthTest&&m.depthWrite&&m.colorWrite&&
    m.depthFunc===3&&!m.alphaTest&&!m.alphaHash&&!m.wireframe&&!m.displacementMap&&!m.polygonOffset&&!m.map&&!m.alphaMap&&
    (!o.isInstancedMesh||o.instanceMatrix.usage===g.STATIC_DRAW)&&
    (!['static','reference'].includes(kind)||(!o.castShadow&&!o.receiveShadow)));
 }
 for(const o of ids.keys()){
   if(!o.isMesh&&!o.isSprite&&!o.isPoints&&!o.isLine)continue;
   let root=o;while(root.parent&&root.parent!==s)root=root.parent;
   const found=identify(o,root);if(!found)continue;
   const [family,key,kind]=found;
   const label=family+'/'+key;
   let idx=-1;
   if(key!==null){
     if(!bins.has(label)){bins.set(label,groups.length);groups.push({family,kind,ids:[],box:empty(),valid:true,cast:0,receive:0})}
     idx=bins.get(label);const a=groups[idx];a.ids.push(tag(o));a.cast+=+o.castShadow;a.receive+=+o.receiveShadow;
     a.valid&&=predicate(o,kind);bounds(o,a.box);
     members.set(o,[idx,o.matrixWorld.clone(),o.geometry,o.material,o.geometry.attributes.position.version,o.instanceMatrix?.version,o.count]);
   }
   families.set(o,[family,idx]);
 }
 function check(lane){
   for(const [o,[idx,mat,geo,m,pv,iv,n]] of members){
     const group=groups[idx];
     if(group.valid&&(!predicate(o,group.kind)||o.geometry!==geo||o.material!==m||!o.matrixWorld.equals(mat)||
        geo.attributes.position.version!==pv||o.instanceMatrix?.version!==iv||o.count!==n))lane.invalid.push(idx);
   }
 }
 // Positive w throughout the padded box. A linear fractional projection
 // attains its extrema at corners in that domain. Use the NEAREST depth
 // for the entire expanded screen rectangle and move it toward the eye.
 const project=(b,cam,target)=>{
   const [,,width,height,bits]=target,rect=empty();
   const view=cam.matrixWorldInverse,proj=cam.projectionMatrix;
   if(cam.near<.04||cam.near>.3||cam.far>1500||cam.reversedDepth||cam.parent||
      proj.elements[11]!==-1||proj.elements[15]!==0||bits!==24||
      r.capabilities.logarithmicDepthBuffer||r.localClippingEnabled||r.clippingPlanes.length||s.overrideMaterial||r.xr.enabled)return 'unsupported';
   const edge=.35;
   for(let i=0;i<8;i++){
     point.set(i&1?b[3]+edge:b[0]-edge,i&2?b[4]+edge:b[1]-edge,i&4?b[5]+edge:b[2]-edge).applyMatrix4(view);
     if(!(-point.z>=12&&-point.z<cam.far-1))return 'near-or-clipped';
     point.applyMatrix4(proj);add(rect,(point.x+1)*width/2,(point.y+1)*height/2,point.z);
   }
   const x=Math.floor(rect[0])-2,y=Math.floor(rect[1])-2,x1=Math.ceil(rect[3])+2,y1=Math.ceil(rect[4])+2;
   const z=Math.fround(rect[2]-128/16777215);
   if(!rect.every(Number.isFinite)||x<0||y<0||x1>width||y1>height||z<=-1||z>=1)return 'edge';
   return [x,y,x1-x,y1-y,z];
 };
 const raw=r.render,shadow=r.shadowMap.render,draw=r.renderBufferDirect,projection=c.updateProjectionMatrix;
 let lane=null,frame=null,queries=[];
 r.render=function(scene,cam,...args){
   if(!frame)return raw.call(this,scene,cam,...args);
   if(scene!==s||!cam.isPerspectiveCamera){
     const i=r.info.render,n=i.calls,t=i.triangles;
     try{return raw.call(this,scene,cam,...args)}finally{frame.post.draw+=i.calls-n;frame.post.tri+=i.triangles-t}
   }
   const target=r.getRenderTarget(),key=cam===c?'main':'mirror',prior=lane;
   if((key==='mirror')!==!!target)throw Error('camera/target');
   if(target)w.mirror=target;
   lane=frame[key];
   try{
     const value=raw.call(this,scene,cam,...args);
     lane.camera=[...cam.matrixWorld.elements,...cam.projectionMatrix.elements,cam.layers.mask,cam.near,cam.far];
     check(lane);
     const active=new Set(lane.rows.filter(a=>a[2]!==-1).map(a=>a[2]));
     for(const id of active){
       const grp=groups[id];
       const box=!grp.valid||lane.invalid.includes(id)?'guard':!lane.target?'no-terrain':project(grp.box,cam,lane.target);
       lane.boxes.push([id,box,null]);
     }
     if(w.depth)w.depth.probe(lane,queries,lane.boxes);
     return value;
   }finally{lane=prior}
 };
 r.shadowMap.render=function(...a){const prev=lane;if(frame)lane=frame.shadow;try{return shadow.apply(this,a)}finally{lane=prev}};
 r.renderBufferDirect=function(...a){
   if(!frame||!lane)return draw.apply(this,a);
   const [cam,sc,geo,m,o]=a,t=r.info.render,n=t.calls,tr=t.triangles;
   const it=families.get(o),isShadow=lane===frame.shadow;
   const terrain=!isShadow&&o.parent?.isLOD&&m.name==='valley-floor'&&o.material===m&&m.isMeshLambertMaterial&&m.visible&&
     !m.transparent&&m.opacity===1&&m.side===0&&m.depthTest&&m.depthWrite&&m.colorWrite&&!m.alphaTest&&!m.alphaHash&&!m.wireframe&&
     !m.polygonOffset&&!m.displacementMap&&m.depthFunc===3&&geo.index&&geo.drawRange.start===0&&geo.drawRange.count>=geo.index.count;
   const q=it&&w.depth&&(it[1]>=0||it[0]==='forge-pool')?g.createQuery():null;
   if(q)g.beginQuery(g.ANY_SAMPLES_PASSED,q);
   let v;
   try{
     v=terrain&&w.depth?w.depth.capture(lane,tag(o),()=>draw.apply(this,a)):draw.apply(this,a);
   }finally{if(q)g.endQuery(g.ANY_SAMPLES_PASSED)}
   const ct=t.calls-n,tri=t.triangles-tr;
   if(ct){
     lane.draw+=ct;lane.tri+=tri;
     if(terrain){lane.terrainCalls+=ct;lane.terrainTriangles+=tri}
     if(it){
       const row=[tag(o),it[0],it[1],ct,tri,o.isInstancedMesh?o.count:1,null,lane.draw];
       lane.rows.push(row);
       if(q)queries.push([q,row,6,'actual']);
     }
   }else if(q)g.deleteQuery(q);
   return v;
 };
 c.updateProjectionMatrix=function(...args){const v=projection.apply(this,args);if(w.pose){c.position.fromArray(w.pose.eye);c.lookAt(...w.pose.aim)}return v};
 const read=async target=>{
   const width=target?.width??g.drawingBufferWidth,height=target?.height??g.drawingBufferHeight,bytes=new Uint8Array(width*height*4);
   if(target)r.readRenderTargetPixels(target,0,0,width,height,bytes);else g.readPixels(0,0,width,height,g.RGBA,g.UNSIGNED_BYTE,bytes);
   if(g.getError()||g.isContextLost())throw Error('readback');
   let varied=0;for(let i=4;i<bytes.length;i+=4)if(bytes[i]!==bytes[0]||bytes[i+1]!==bytes[1]||bytes[i+2]!==bytes[2])varied++;
   if(!varied)throw Error('constant buffer');
   w.rawPixels[target===sun.shadow.map?'shadow':target?'mirror':'main']=bytes;
   return {width,height,varied,sha:await hash(bytes)};
 };
 w.step=async({tag,pose})=>{
   const make=()=>({draw:0,tri:0,terrainCalls:0,terrainTriangles:0,terrain:[],invalid:[],rows:[],boxes:[]});
   frame={tag,pose,post:{draw:0,tri:0},main:make(),mirror:make(),shadow:make()};w.pose=pose;w.mirror=null;
   if(!w.pending||w.pending!==w.run)throw Error('pending callback');
   await new Promise((ok,no)=>w.raw(()=>{try{
     const f=w.pending;w.pending=null;f(w.time+=100);
     frame.queryCount=queries.length;
     frame.syncReady=queries.filter(([q])=>g.getQueryParameter(q,g.QUERY_RESULT_AVAILABLE)).length;
     ok();
   }catch(e){no(e)}}));
   if(!w.pending||!frame.main.camera)throw Error('missing frame');
   const d=frame;frame=null;w.rawPixels={};
   d.images={main:await read(null),shadow:await read(sun.shadow.map)};
   if(w.mirror)d.images.mirror=await read(w.mirror);
   if(queries.length){
     for(let n=0;n<300&&queries.some(([q])=>!g.getQueryParameter(q,g.QUERY_RESULT_AVAILABLE));n++)await new Promise(w.raw);
     for(const [q,row,k] of queries){
       if(g.getQueryParameter(q,g.QUERY_RESULT_AVAILABLE))row[k]=+g.getQueryParameter(q,g.QUERY_RESULT);
       g.deleteQuery(q);
     }
     d.missing=queries.filter(([,a,k])=>a[k]===null).length;queries=[];
   }
   d.shadow.camera=[...sun.shadow.camera.matrixWorld.elements,...sun.shadow.camera.projectionMatrix.elements,sun.shadow.camera.layers.mask];
   const f=el.__p0Frames55().at(-1),a=el.c03ReadOnly,b=el.__p0SealedRead();
   d.trace=Object.fromEntries(['serial','draw','tri','steps','ownerSteps','solverCalls','active','pins','fallback','render','sim','frame'].map(k=>[k,f[k]]));
   d.actor=[a.p,a.grounded,a.colliders,b.total,b.active,b.buffers.every(Boolean),document.querySelector('#en').textContent.split(' ')[0]];
   d.settings=['quality','weather'].map(k=>document.getElementById(k).selectedIndex).concat(['flow','adaptive','shake','blur'].map(k=>document.getElementById(k).checked),document.getElementById('sun').value,r.getPixelRatio(),devicePixelRatio);
   d.input=w.real.splice(0);return d;
 };
 w.release=()=>{c.updateProjectionMatrix=projection;r.render=raw;r.shadowMap.render=shadow;r.renderBufferDirect=draw;w.depth?.restore()};
 return {gpu,nodes:ids.size,west:west.map(tag),shaft:shaft.map(tag),groups,monitored:families.size,empty:localStorage.getItem('windstars.save.2')===null,
    boot:el.__p0SealedRead().steps,offline:!navigator.onLine,depth:!!w.depth,fields:'id family group calls triangles instances passed passEndDraw'};
}
