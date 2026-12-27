// Independent of timing. No RAF replacement, simulation rewind, or clock override.
export async function pixels({legacy}){
 const {r,s,c,sky,grade}=window.__ws119,el=r.domElement,g=r.getContext(),pid=window.__grassPointer;
 const assert=(x,n)=>{if(!x)throw Error(n)},next=()=>new Promise(requestAnimationFrame);
 const lake=s.getObjectByName('s4/lake-and-river'),m=lake.material,u=m.uniforms,sun=sky.sun;
 const target=u.reflection.value.renderTarget,old={reflect:sky.reflect,gate:sky.unused119,apply:grade.apply,render:r.render,draw:r.renderBufferDirect,set:r.setRenderTarget,shadow:r.shadowMap.render,world:s.updateMatrixWorld,clear:r.clear};
 const pointer=(y,x)=>el.dispatchEvent(new PointerEvent('pointermove',{pointerType:'mouse',pointerId:pid,buttons:2,bubbles:true,clientX:x,clientY:y}));
 const read=t=>{
   const w=t?.width??g.drawingBufferWidth,h=t?.height??g.drawingBufferHeight,b=new Uint8Array(w*h*4);
   if(t)r.readRenderTargetPixels(t,0,0,w,h,b);else g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,b);
   return b;
 };
 const hashes=[],queries=[],trips=[],hash=(o,k,b)=>hashes.push(crypto.subtle.digest('SHA-256',b).then(x=>{o[k]=Array.from(new Uint8Array(x),v=>v.toString(16).padStart(2,'0')).join('')}));
 const hashJSON=(o,k,v)=>hash(o,k,new TextEncoder().encode(JSON.stringify(v)));
 function diff(a,b,record=false){
   assert(a.length===b.length,'size');let n=0,peak=0,alpha=0,components=0;const raw=[];
   for(let i=0;i<a.length;i+=4){
     let high=0;
     for(let j=i;j<i+4;j++){
       const d=Math.abs(a[j]-b[j]);
       if(d){high=Math.max(high,d);components++;if(j%4===3)alpha++}
     }
     if(high){n++;peak=Math.max(peak,high);if(record&&raw.length<128)raw.push([i/4,...a.subarray(i,i+4),...b.subarray(i,i+4)])}
   }
   return {n,peak,alpha,components,...(record?{raw}:{} )};
 }
 const sample=(o,key,fn)=>{
   const q=g.createQuery();queries.push([o,key,q]);g.beginQuery(g.ANY_SAMPLES_PASSED,q);
   try{return fn()}finally{g.endQuery(g.ANY_SAMPLES_PASSED)}
 };
 const card=()=>({gl:[0,0,0,0],tri:0,calls:0,render:0,world:0,clears:0,binds:0,water:0,draws:[],frames:0});
 const glNames=['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'],glFns=glNames.map(k=>g[k]);
 const lanes=['mirror','main','shadow','grade'],paths=['A','B','A'];
 const guard=()=>{
   const f=el.__p0Frames55().at(-1),z=el.__p0SealedRead(),a=el.__p0Guard53(),p=el.c03ReadOnly;
   return {serial:f.serial,draw:f.draw,tri:f.tri,active:f.active,solver:f.solverCalls,steps:f.steps,owner:f.ownerSteps,
    safe:!z.fallback&&!a.fallbacks&&z.total===7784&&z.buffers.length===2&&z.buffers.every(Boolean)&&a.vehicles===5&&a.lifts===2&&p.grounded&&
      document.querySelector('#quality').selectedIndex===2&&!document.querySelector('#adaptive').checked,
    old:legacy.filter(([k,v])=>localStorage.getItem(k)===v).length};
 };
 const state=()=>[r.getRenderTarget()===null,r.getActiveCubeFace(),r.getActiveMipmapLevel(),r.shadowMap.enabled,r.shadowMap.type,
    r.shadowMap.autoUpdate,r.shadowMap.needsUpdate,r.autoClear,r.getScissorTest(),...g.getParameter(g.VIEWPORT),...g.getParameter(g.SCISSOR_BOX),
    sun.shadow.map.width,sun.shadow.map.height,sun.shadow.autoUpdate,sun.shadow.needsUpdate,lake.visible];
 const constants=()=>[el.__p0SealedRead().steps,u.time.value,u.day.value,u.rain.value,...c.position.toArray(),...c.quaternion.toArray(),...c.projectionMatrix.elements];
 function gaps(){
   const p=lake.geometry.attributes.position,ix=lake.geometry.index,mat=c.projectionMatrix.clone().multiply(c.matrixWorldInverse).multiply(lake.matrixWorld);
   const e=mat.elements,ds=[Infinity,Infinity,Infinity,Infinity];let base=Infinity;
   for(let j=0;j<ix.count;j++){
     const k=ix.getX(j),x=p.getX(k),y=p.getY(k),z=p.getZ(k);
     const v=a=>e[a]*x+e[a+4]*y+e[a+8]*z+e[a+12],X=v(0),Y=v(1),W=v(3);
     if(j<30)base=Math.min(base,-W-Y);else for(const [n,d] of [X-W,-X-W,Y-W,-Y-W].entries())ds[n]=Math.min(ds[n],d);
   }
   return [base,Math.max(...ds),ix.count];
 }
 await next();
 assert(el.hasPointerCapture(pid)&&old.gate&&target?.texture===u.reflection.value&&target.width===768&&target.height===480,'start');
 const targets=[target.clone(),target,target.clone()];
 let trip=null,side=null,L=null,slot=0,shading=false,replay=null;
 glNames.forEach((k,j)=>{g[k]=function(...a){
   if(L){L.gl[j]++;if(a[0]===g.TRIANGLES)L.tri+=(j%2?a[2]:a[1])*(j===3?a[3]:j===2?a[4]:1)/3}
   return glFns[j].apply(this,a)
 }});
 r.setRenderTarget=function(t,...args){
   if(shading&&t===target){L.binds++;t=targets[slot]}
   return old.set.call(this,t,...args)
 };
 s.updateMatrixWorld=function(...a){if(L)L.world++;return old.world.apply(this,a)};
 r.clear=function(...a){if(L)L.clears++;return old.clear.apply(this,a)};
 r.shadowMap.render=function(...a){
   const save=L;if(side&&L===side.main)L=side.shadow;
   try{return old.shadow.apply(this,a)}finally{L=save}
 };
 r.renderBufferDirect=function(...a){
   const [eye,sc,geo,mat,obj,group]=a;
   if(replay&&obj===lake){
     assert(mat===m&&eye===c,'replay camera');
     const changed=replay;replay=null;
     const tests=changed.indices.map(j=>'all(lessThanEqual(abs(ws119-vec2('+(j%768)+'.0,'+Math.floor(j/768)+'.0)),vec2(2.01)))').join('||');
     const key='vec3 reflected=texture2D(reflection,uv).rgb;';
     assert(m.fragmentShader.includes(key),'shader changed');
     // Padded by an extra texel beyond the bilinear kernel. Same depth,
     // screen coverage, channel, sediment, optical noise, VP, portal discards.
     const code='vec2 ws119=clamp(uv*vec2(768.,480.)-.5,vec2(0.),vec2(767.,479.));if(wsGate>0.5&&!('+tests+'))discard;\n';
     const branch={value:1};
     const probe=new m.constructor({uniforms:{...u,wsGate:branch},vertexShader:m.vertexShader,fragmentShader:'uniform float wsGate;\n'+m.fragmentShader.replace(key,code+key),
       side:m.side,transparent:m.transparent,forceSinglePass:m.forceSinglePass,depthTest:m.depthTest,depthFunc:m.depthFunc,depthWrite:false,colorWrite:false});
     try{
       sample(changed,'hit',()=>old.draw.call(this,eye,sc,geo,probe,obj,group));
       branch.value=0;probe.uniformsNeedUpdate=true;
       sample(changed,'control',()=>old.draw.call(this,eye,sc,geo,probe,obj,group));
     }finally{probe.dispose()}
   }
   if(!L)return old.draw.apply(this,a);
   const info=r.info.render,x=info.calls,y=info.triangles;
   const draw=()=>old.draw.apply(this,a);
   let out;
   if(obj===lake){
     L.water++;assert(u.reflection.value===targets[slot].texture&&L===side.main,'wrong mirror');
     out=sample(L,'samples',draw);
   }else out=draw();
   if(info.calls!==x){
     L.calls+=info.calls-x;L.draws.push([obj.id,geo.id,mat.id,info.calls-x,info.triangles-y,group?.materialIndex??-1,obj.count??1,mat.side,...obj.matrixWorld.elements]);
   }
   return out
 };
 r.render=function(sc,cam,...a){
   if(!trip||!side)return old.render.call(this,sc,cam,...a);
   const lane=sc===s?(cam===c?'main':'mirror'):'grade';L=side[lane];L.render++;
   const t=r.getRenderTarget(),prior=r.info.render.frame;
   if(lane==='mirror')assert(t===targets[slot]&&!lake.visible&&!r.shadowMap.autoUpdate,'mirror setup');
   else assert(!t&&lake.visible&&r.shadowMap.autoUpdate,'screen setup');
   const result=old.render.call(this,sc,cam,...a);
   L.frames+=r.info.render.frame-prior;
   hashJSON(L,'camera',[...cam.matrixWorld.elements,...cam.matrixWorldInverse.elements,...cam.projectionMatrix.elements,cam.layers.mask]);
   if(lane==='main'){side.shadow.px=read(sun.shadow.map);side.main.gaps=gaps()}
   if(lane!=='mirror')L.px=read(null);
   L=null;return result
 };
 function enter(j){slot=j;side=trip.sides[j];u.reflection.value=targets[j].texture}
 sky.reflect=function(...a){
   if(!trip)return old.reflect.apply(this,a);
   const start=constants(),history=sun.shadow.map,prior=read(history),before=read(target);
   trip.state=state();trip.step=start[0];trip.light=start.slice(1,4);trip.pitch=c.rotation.x;trip.yaw=c.rotation.y;hashJSON(trip,'pose',start);
   hash(trip,'priorMirror',before);hash(trip,'priorSun',prior);
   for(let j=0;j<3;j++){
     slot=j;side=trip.sides[j];L=side.mirror;shading=true;
     sky.unused119=j===1?old.gate:undefined;
     const priorFrame=r.info.render.frame;
     old.reflect.apply(this,a);
     shading=false;sky.unused119=old.gate;
     side.mirror.frameDelta=r.info.render.frame-priorFrame;
     side.mirror.px=read(targets[j]);hashJSON(side,'vp',u.vp.value.elements);
     side.ok=!r.getRenderTarget()&&r.shadowMap.autoUpdate&&lake.visible&&sun.shadow.map===history&&
      u.enabled.value===1&&u.reflection.value===target.texture&&JSON.stringify(constants())===JSON.stringify(start);
     side.state=state();side.sunDrift=diff(prior,read(history));L=null
   }
   trip.retained=diff(before,trip.sides[1].mirror.px);
   enter(0);
 };
 grade.apply=function(...a){
   if(!trip)return old.apply.apply(this,a);
   for(let j=0;j<3;j++){
     if(j){enter(j);r.render(s,c)}
     old.apply.apply(this,a);
   }
   side=null;L=null;u.reflection.value=target.texture;
   const changed=new Set();
   for(const lane of lanes){
     const cards=trip.sides.map(x=>x[lane]);
     const list=trip.compare[lane]=[];
     for(const [j,k] of [[0,1],[0,2],[1,2]]){
       const details=lane==='mirror'&&(cards[1].render||j===0&&k===2);
       const d=diff(cards[j].px,cards[k].px,details);list.push(d);
       if(details)for(const row of d.raw)changed.add(row[0]);
     }
     for(const v of cards){hash(v,'pixels',v.px);hashJSON(v,'order',v.draws);delete v.px;delete v.draws}
   }
   trip.extra=[0,0];
   if(trip.sides[1].mirror.render&&changed.size&&changed.size<=80){
     const q=r.info.render,x=q.calls,y=q.triangles;
     trip.witness=replay={indices:[...changed],pad:2.01};
     r.render(s,c);old.apply.apply(this,a);
     trip.extra=[q.calls-x,q.triangles-y];
     assert(!replay,'witness missing');
   }
   trip.stable=trip.step===el.__p0SealedRead().steps&&trip.light.every((x,j)=>x===[u.time.value,u.day.value,u.rain.value][j]);
   assert(!r.getRenderTarget()&&r.shadowMap.autoUpdate&&lake.visible&&u.reflection.value===target.texture,'end state');
 };
 const sequence=[['water',209,203],['away1',41,203],['away2',33,203],['away3',41,203],['return',174,203],['east',174,440],['back',174,203]];
 try{
   for(const [label,y,x] of sequence){
     pointer(y,x);
     trip={label,before:guard(),sides:paths.map(path=>({path,...Object.fromEntries(lanes.map(k=>[k,card()]))})),compare:{}};
     await next();
     const p=trip;trip=null;p.after=guard();p.error=g.getError();trips.push(p);
     console.log('119 pixels '+JSON.stringify([label,p.sides.map(o=>[o.mirror.render,o.mirror.calls,o.mirror.tri]),Object.values(p.compare).map(v=>v.map(x=>x.n)),p.sides[1].main.gaps,p.extra,p.error]));
   }
 }finally{
   sky.reflect=old.reflect;sky.unused119=old.gate;r.setRenderTarget=old.set;r.render=old.render;grade.apply=old.apply;
   r.renderBufferDirect=old.draw;r.shadowMap.render=old.shadow;s.updateMatrixWorld=old.world;r.clear=old.clear;
   glNames.forEach(k=>{delete g[k]});u.reflection.value=target.texture;targets[0].dispose();targets[2].dispose();
 }
 for(let n=0;n<8&&queries.some(([,,q])=>!g.getQueryParameter(q,g.QUERY_RESULT_AVAILABLE));n++)await next();
 for(const [o,key,q] of queries){o[key]=g.getQueryParameter(q,g.QUERY_RESULT_AVAILABLE)?g.getQueryParameter(q,g.QUERY_RESULT):null;g.deleteQuery(q)}
 await Promise.all(hashes);
 return {paths,lanes,trips,glNames,dimensions:[[768,480],[480,300],[1536,1536],[480,300]],alive:!g.isContextLost(),error:g.getError()};
}
