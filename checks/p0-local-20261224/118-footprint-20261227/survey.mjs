export function prime(){
 const ui=window.__THREE_DEVTOOLS__=new EventTarget();
 ui.addEventListener('observe',e=>{if(e.detail.isWebGLRenderer&&e.detail.domElement.id==='world')window.__ws118=e.detail});
}
export async function census({legacy}){
 const r=window.__ws118,c=r.domElement,g=r.getContext(),draw=r.renderBufferDirect,shadow=r.shadowMap.render,frames=[];
 const next=()=>new Promise(requestAnimationFrame),pid=window.__grassPointer;
 const assert=(v,s)=>{if(!v)throw Error(s)};
 const pointer=(x,y)=>c.dispatchEvent(new PointerEvent('pointermove',{pointerId:pid,pointerType:'mouse',buttons:2,bubbles:true,clientX:x,clientY:y}));
 const fields=['serial','draw','tri','frame','render','sim','steps','solverCalls','pins','active','fallback'];
 const queries=[],cuts=[.20,.25,.30,.32,.34,.36,.37,.38,.39,.40,.42,.45,.48,.50,.55,.60,.65,.70,.75,.80,.85,.90,.95];
 let water=null,world=null,info=null,F=null,pass=false;
 const sha=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),v=>v.toString(16).padStart(2,'0')).join('');
 r.shadowMap.render=function(...a){pass=true;try{return shadow.apply(this,a)}finally{pass=false}};
 r.renderBufferDirect=function(...a){
   const [cam,sc,geo,m,o,group]=a,t=r.getRenderTarget(),i=r.info.render,prior=[i.calls,i.triangles];
   if(!F)return draw.apply(this,a);
   const k=pass?'shadow':cam.isOrthographicCamera?'grade':t?'reflection':'main',L=F[k]??={calls:0,tri:0};
   if(k==='reflection'&&!L.V){
     L.V=cam.matrixWorldInverse.elements.slice();L.P=cam.projectionMatrix.elements.slice();L.size=[t.width,t.height];L.sampler=[t.texture.wrapS,t.texture.wrapT,t.texture.minFilter,t.texture.magFilter,t.texture.generateMipmaps,t.texture.anisotropy,t.samples];world=sc;
   }
   if(k==='main'&&!L.V){L.V=cam.matrixWorldInverse.elements.slice();L.P=cam.projectionMatrix.elements.slice();L.eye=cam.position.toArray();L.euler=cam.rotation.toArray()}
   const lake=o.name==='s4/lake-and-river';
   if(lake){water=o;const q=g.createQuery();queries.push([q,F]);g.beginQuery(g.ANY_SAMPLES_PASSED,q)}
   const ret=draw.apply(this,a);
   if(lake)g.endQuery(g.ANY_SAMPLES_PASSED);
   L.calls+=i.calls-prior[0];L.tri+=i.triangles-prior[1];
   if(k==='reflection'&&i.calls!==prior[0]&&o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&!o.isBatchedMesh&&!o.morphTargetInfluences&&!m.transparent&&!m.displacementMap&&(m.isMeshLambertMaterial||m.isMeshStandardMaterial||m.isMeshBasicMaterial)&&!geo.isInstancedBufferGeometry){
     const p=geo.attributes.position,M=o.modelViewMatrix.elements,P=L.P;
     let max=-Infinity;
     if(!p||p.count>4096)return ret;
     for(let n=0;n<p.count;n++){
       const x=p.getX(n),y=p.getY(n),z=p.getZ(n),Y=M[1]*x+M[5]*y+M[9]*z+M[13],d=-M[2]*x-M[6]*y-M[10]*z-M[14];
       max=Math.max(max,d>2?.5+.5*P[5]*Y/d:Infinity);
     }
     for(const h of cuts)if(max+.006<h)F.cuts[h]=(F.cuts[h]||0)+1;
   }
   return ret;
 };
 try{
   await next();assert(c.hasPointerCapture(pid),'capture');
   for(const [label,x,y] of [['grass',203,174],['water',203,209],['lift',203,80],['edge',203,50],['away',203,41],['sky',203,14],['east',440,174],['south',831,174],['back',203,174]]){
     pointer(x,y);F={label,cuts:{}};await next();
     const f=c.__p0Frames55().at(-1),a=F;F=null;
     a.frame=Object.fromEntries(fields.map(k=>[k,f[k]]));a.old=legacy.filter(([k,v])=>localStorage.getItem(k)===v).length;
     const z=c.__p0SealedRead(),guard=c.__p0Guard53();
     a.safe=z.buffers.length===2&&z.buffers.every(Boolean)&&z.total===7784&&guard.vehicles===5&&guard.lifts===2&&!z.fallback&&!guard.fallbacks;
     if(!info){
       const geo=water.geometry,v=geo.attributes.position,ix=geo.index,base=geo.userData.s4.baseTriangles,mat=water.material,u=mat.uniforms;
       const bounds=(p,q)=>{const lo=[Infinity,Infinity,Infinity],hi=lo.map(n=>-n);for(let i=p*3;i<q*3;i++)for(let j=0;j<3;j++){const f=v.array[3*ix.getX(i)+j];lo[j]=Math.min(lo[j],f);hi[j]=Math.max(hi[j],f)}return {lo,hi}};
       let consumers=0,mirrors=0,objects=0;world.traverse(o=>{objects++;for(const m of [].concat(o.material??[])){if(m.uniforms?.reflection)mirrors++;for(const e of Object.values(m.uniforms??{}))if(e.value===u.reflection.value)consumers++}});
       info={type:geo.type,...geo.userData.s4,base:bounds(0,base),reach:bounds(base,ix.count/3),indexCount:ix.count,consumers,mirrors,objects,vertex:await sha(new TextEncoder().encode(mat.vertexShader)),fragment:await sha(new TextEncoder().encode(mat.fragmentShader)),positions:await sha(v.array),indices:await sha(ix.array),attributes:Object.keys(geo.attributes),precision:g.getShaderPrecisionFormat(g.FRAGMENT_SHADER,g.HIGH_FLOAT).precision,model:water.matrixWorld.elements.slice()};
       console.log('118 mesh '+JSON.stringify(info));
     }
     frames.push(a);console.log('118 '+label+' '+JSON.stringify([a.reflection?.calls,a.main.eye,a.main.euler,a.cuts]));
   }
 }finally{r.renderBufferDirect=draw;r.shadowMap.render=shadow}
 const b=new Uint8Array(4);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,b);
 for(let n=0;n<8&&queries.some(([q])=>!g.getQueryParameter(q,g.QUERY_RESULT_AVAILABLE));n++)await next();
 for(const [q,f] of queries){f.any=g.getQueryParameter(q,g.QUERY_RESULT_AVAILABLE)?g.getQueryParameter(q,g.QUERY_RESULT):null;g.deleteQuery(q)}
 return {info,frames,alive:!g.isContextLost(),error:g.getError()};
}
