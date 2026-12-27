// Untouched 96 launcher, no skip, direct inspection of both actual scenes.
export function prime(){
 const ui=window.__THREE_DEVTOOLS__=new EventTarget();
 ui.addEventListener('observe',e=>{if(e.detail.isWebGLRenderer&&e.detail.domElement.id==='world')window.__ws119=e.detail});
}
export async function census({legacy}){
 const r=window.__ws119,el=r.domElement,g=r.getContext(),raw=r.render,pid=window.__grassPointer;
 const next=()=>new Promise(requestAnimationFrame),frames=[],scenes=new Set(),queries=[];
 let target,cam,s,row;
 await next();if(!el.hasPointerCapture(pid))throw Error('pointer');
 const before=r.renderBufferDirect;
 r.renderBufferDirect=function(...a){
   if(a[4].name!=='s4/lake-and-river')return before.apply(this,a);
   const q=g.createQuery();queries.push([q,row]);g.beginQuery(g.ANY_SAMPLES_PASSED,q);
   try{return before.apply(this,a)}finally{g.endQuery(g.ANY_SAMPLES_PASSED)}
 };
 r.render=function(scene,c){
   const t=r.getRenderTarget(),info=r.info.render,x=info.calls,y=info.triangles;
   const name=t?'mirror':c.isOrthographicCamera?'post':'main';
   scenes.add(scene);if(t)target=t;
   if(name==='main'){s=scene;cam=c}
   const time=performance.now();
   try{return raw.call(this,scene,c)}
   finally{row[name]=[info.calls-x,info.triangles-y,performance.now()-time]}
 };
 try{
   for(const [label,y] of [['grass',174],['edge',50],['away1',41],['away2',41],['away3',41],['tilt',27],['back',174]]){
     el.dispatchEvent(new PointerEvent('pointermove',{pointerType:'mouse',pointerId:pid,buttons:2,bubbles:true,clientX:203,clientY:y}));
     row={label};await next();const f=el.__p0Frames55().at(-1);
     Object.assign(row,{pitch:cam.rotation.x,warm:el.__p0Warm59?.().state??'none',steps:f.steps,solve:f.solverCalls,active:f.active,old:legacy.filter(([k,v])=>localStorage.getItem(k)===v).length});
     frames.push(row);console.log('119 base '+JSON.stringify(row));
   }
 }finally{r.render=raw;r.renderBufferDirect=before}
 const lake=s.getObjectByName('s4/lake-and-river'),tex=target.texture,records=[];
 for(const scene of scenes){
   const mats=new Set(),types={},readers=[],hooks=new Set(),loaded=new Set(),observed=new Set(),props=new Set();let objects=0,casts=0;
   function visit(v,p,u){
     if(v===tex||v===target||v?.isTexture&&v.source===tex.source){readers.push([u,p]);return}
     if(!v||typeof v!=='object'||ArrayBuffer.isView(v)||v.isTexture||v.isObject3D||v.isMaterial||v.isBufferGeometry||observed.has(v))return;
     observed.add(v);for(const k in v)visit(v[k],p+'.'+k,u);
   }
   scene.traverse(o=>{
     objects++;const u=o===lake?'lake':'other';
     for(const key of ['material','customDepthMaterial','customDistanceMaterial','overrideMaterial']){
       const slot=o[key];if(!slot)continue;
       for(const m of Array.isArray(slot)?slot:[slot]){
         if(m===lake.material)casts++;
         if(mats.has(m))continue;mats.add(m);hooks.add(m.onBeforeCompile);types[m.type]=(types[m.type]||0)+1;
         for(const k in m){if(m[k]?.isTexture)props.add(k);visit(m[k],key+'.'+k,u)}
         if(r.properties.has(m)){const linked=r.properties.get(m).uniforms;if(linked){loaded.add(m);observed.clear();visit(linked,'linked',u)}}
       }
     }
     for(const k of ['background','environment','map','morphTexture','skeleton','shadow'])visit(o[k],k,u);
   });
   records.push({scene:s===scene?'main':'post',objects,types,materials:mats.size,compiled:loaded.size,propertyKeys:[...props].sort(),hooks:hooks.size,casts,readers});
 }
 const b=new Uint8Array(4);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,b);
 for(let n=0;n<6&&queries.some(([q])=>!g.getQueryParameter(q,g.QUERY_RESULT_AVAILABLE));n++)await next();
 for(const [q,f] of queries){f.samples=g.getQueryParameter(q,g.QUERY_RESULT_AVAILABLE)?g.getQueryParameter(q,g.QUERY_RESULT):null;g.deleteQuery(q)}
 console.log('119 census '+JSON.stringify(records));
 const hash=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),x=>x.toString(16).padStart(2,'0')).join('');
 const info={positions:await hash(lake.geometry.attributes.position.array),indices:await hash(lake.geometry.index.array),vertex:await hash(new TextEncoder().encode(lake.material.vertexShader)),fragment:await hash(new TextEncoder().encode(lake.material.fragmentShader))};
 return {frames,records,info,mirror:[target.width,target.height],sun:s.children.find(o=>o.isDirectionalLight&&o.castShadow).shadow.mapSize.toArray(),alive:!g.isContextLost(),error:g.getError()};
}
