// One offline R8-96 session. Record the actual render path and calls, no screenshots.
export function prime({stock}){
 const ui=window.__THREE_DEVTOOLS__=new EventTarget();
 const w=window.__ws112={sites:new WeakMap()};
 ui.addEventListener('observe',ev=>{
   const s=ev.detail;
   if(s.isWebGLRenderer&&s.domElement.id==='world')w.r=s;
   if(stock&&s.isScene&&!w.proto){
     // Diagnostic only. Record user-code attachment sites, preserving original add().
     const p=w.proto=Object.getPrototypeOf(Object.getPrototypeOf(s)),add=w.add=p.add;
     p.add=function(...args){
       if(args.length===1&&args[0]?.isMesh){
         const x=args[0];
         const frames=String(new Error().stack).split('\n').map(x=>x.match(/assets\/([^:/]+\.js):(\d+):(\d+)/)).filter(x=>x&&!x[1].startsWith('three-'));
         if(frames.length)w.sites.set(x,frames.slice(0,4).map(a=>a.slice(1).join(':')));
       }
       return add.apply(this,args);
     };
   }
 });
}

export async function census({legacy}){
 const w=window.__ws112,r=w.r,c=r.domElement,gl=r.getContext(),next=()=>new Promise(requestAnimationFrame);
 const check=(v,s)=>{if(!v)throw Error(s)};
 if(w.proto)w.proto.add=w.add;
 const meta={},refs=new Map(),ref=o=>{if(!refs.has(o))refs.set(o,refs.size+1);return refs.get(o)};
 const last=new Map(),found=new Set(),frames=[],mat={},geo={};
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
       opaque:!src?.transparent,custom:o.hasOwnProperty('onBeforeRender')||o.hasOwnProperty('onAfterRender'),parent:ref(o.parent)};
   }
   for(const a of [m,src])if(a&&!mat[ref(a)])mat[ref(a)]={type:a.type,name:a.name,transparent:a.transparent,side:a.side,alphaTest:a.alphaTest,opacity:a.opacity,texture:!!a.map,vertexColors:a.vertexColors,depthWrite:a.depthWrite,color:a.color?.getHexString()};
   if(!geo[mg])geo[mg]={type:g.type,index:g.index?.count,position:g.attributes.position?.count,groups:g.groups?.length};
   const shape=JSON.stringify([o.matrixWorld.elements,mg,ref(src),src?.version,o.instanceMatrix?.version,o.instanceColor?.version,o.count]);
   if(last.has(k)&&last.get(k)!==shape)found.add(k);
   last.set(k,shape);
   t.rows.push([k,mg,mm,n,info.triangles-tri,o.count??1,m.side,group?.materialIndex??-1]);
   return ret;
 };
 const key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
 const pid=window.__grassPointer;
 const pointer=(x,y)=>c.dispatchEvent(new PointerEvent('pointermove',{pointerId:pid,pointerType:'mouse',buttons:2,bubbles:true,clientX:x,clientY:y}));
 try{
   await next();check(Number.isInteger(pid)&&c.hasPointerCapture(pid),'pointer');
   for(const label of ['spawn','forward','turn','return']){
     if(label==='forward')key('KeyW',true);
     if(label==='turn'){key('KeyW',false);pointer(252,179)}
     if(label==='return')pointer(203,174);
     data={};await next();const lanes=data;data=null;
     const f=c.__p0Frames55().at(-1),s=c.__p0SealedRead(),p=c.c03ReadOnly,g=c.__p0Guard53(),y=JSON.parse(c.dataset.m02UnifiedYard);
     const row={label,lanes,frame:Object.fromEntries(['serial','draw','tri','steps','ownerSteps','solverCalls','pins','active','fallback'].map(k=>[k,f[k]])),pose:p.p,ground:p.grounded,
       old:legacy.filter(([k,v])=>localStorage.getItem(k)===v).length,quality:document.querySelector('#quality').selectedIndex,
       guard:s.buffers.length===2&&s.buffers.every(Boolean)&&s.total===7784&&g.vehicles===5&&g.lifts===2&&!s.fallback&&!g.fallbacks&&y.receiver.closed&&!y.receiver.authority&&y.receiver.bufferSolid&&y.receiver.bufferEnabled};
     frames.push(row);
     console.log('112 '+label+' '+JSON.stringify([f.draw,f.tri,Object.fromEntries(Object.entries(lanes).map(([k,t])=>[k,t.rows.length]))]));
   }
 }finally{r.renderBufferDirect=draw;r.shadowMap.render=shadow;key('KeyW',false)}
 return {meta,geo,mat,changed:[...found],frames,alive:!gl.isContextLost(),error:gl.getError()};
}
