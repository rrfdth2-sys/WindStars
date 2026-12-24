import {auditProjection} from "./p0-projection.mjs";
// Audit only. CPU wall time surrounds only the game's reflection + primary dispatch.
// GPU timer results (if supported) are collected asynchronously. Never label readback as GPU time.
export function measurePair(scene,camera,r,read,compare,main){
  const gl=r.getContext(),info=r.info.render,pair=scene.__m03Pair,target=scene.__m03Target;
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  check(pair&&target&&scene.__m03Dome&&scene.matrixWorldAutoUpdate,'missing Q1 reflection');
  const water=()=>{
    const pixels=new Uint8Array(target.width*target.height*4);
    r.readRenderTargetPixels(target,0,0,target.width,target.height,pixels);
    check(pixels.some((v,i)=>i%4!==3&&v),'empty water');return pixels;
  };
  const shadow=scene.__m03Sun.shadow.map;
  const depth=()=>{
    const pixels=new Uint8Array(shadow.width*shadow.height*4);
    r.readRenderTargetPixels(shadow,0,0,shadow.width,shadow.height,pixels);
    check(pixels.some(v=>v!==pixels[0]),'empty shadow map');return pixels;
  };
  const packed=(a,b)=>{
    const d=compare(a,b);let alpha=0;
    for(let i=3;i<a.length;i+=4)alpha+=+(a[i]!==b[i]);
    return {...d,alpha};
  };
  const originalWater=water(),originalShadow=depth(),q=camera.quaternion.clone();
  const yard=scene.getObjectByName("m02.ridge-tide.exchange.physical-lab");
  const draw=(on)=>{
    let proof,updates=0;
    const saved=scene.onBeforeRender,update=scene.updateMatrixWorld,calls=info.calls,tri=info.triangles;
    scene.updateMatrixWorld=function(...args){updates++;return update.apply(this,args)};
    scene.onBeforeRender=function(...args){
      if(r.getRenderTarget()!==target)return saved.apply(this,args);
      const input=yard.children.filter(o=>o.visible);
      saved.apply(this,args);
      const hidden=input.filter(o=>!o.visible);
      const view=Array.from(gl.getParameter(gl.VIEWPORT));
      proof={...auditProjection(args[2],hidden,view),camera:args[2].position.toArray(),
        samplesGL:gl.getParameter(gl.SAMPLES),buffers:gl.getParameter(gl.SAMPLE_BUFFERS),targetSamples:target.samples,
        subpixelBits:gl.getParameter(gl.SUBPIXEL_BITS),fov:args[2].fov,cast: hidden.filter(o=>o.castShadow||o.receiveShadow).length};
    };
    try{pair(on)}finally{scene.onBeforeRender=saved;delete scene.updateMatrixWorld}
    check(scene.updateMatrixWorld===update&&r.getRenderTarget()===null&&scene.matrixWorldAutoUpdate,'state leak');
    check(proof&&updates===1,'expected e47e999 matrix reuse');
    return {count:{calls:info.calls-calls,tri:info.triangles-tri},proof,updates,pixels:read(),water:water(),shadow:depth()};
  };
  const compareViews=(base,actual)=>({control:base.count,candidate:actual.count,off:base.proof,on:actual.proof,
    image:compare(base.pixels,actual.pixels),reflection:compare(base.water,actual.water),shadow:packed(base.shadow,actual.shadow)});
  const base=draw(false),live=draw(true);
  const result={offCount:base.updates,onCount:live.updates,viewport:[gl.drawingBufferWidth,gl.drawingBufferHeight],
    target:[target.width,target.height],shadowSize:[shadow.width,shadow.height],front:compareViews(base,live),
    real:compare(main,base.pixels),realShadow:packed(originalShadow,base.shadow),realReflection:compare(originalWater,base.water),
    warmup:4,rows:[]};
  const fence=new Uint8Array(4);
  const finish=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,fence);
  for(const enabled of [false,true,true,false]){pair(enabled);finish()}
  const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const gpuReady=!!ext&&!gl.getParameter(ext.GPU_DISJOINT_EXT)&&!gl.getQuery(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY);
  const pending=[];
  for(let block=0;block<10;block++){
    // Reverse the order each block. Both variants occupy each position equally often.
    for(const enabled of (block%2?[true,false,false,true]:[false,true,true,false])){
      const calls=info.calls,tri=info.triangles,query=gpuReady?gl.createQuery():null;
      if(query)gl.beginQuery(ext.TIME_ELAPSED_EXT,query);
      const t=performance.now();
      pair(enabled);
      const end=performance.now();
      if(query){gl.endQuery(ext.TIME_ELAPSED_EXT);pending.push(query)}
      finish();
      const after=performance.now();
      result.rows.push({block,enabled,cpu:end-t,throughReadback:after-t,calls:info.calls-calls,tri:info.triangles-tri});
    }
  }
  const clean=()=>pending.forEach(handle=>gl.deleteQuery(handle));
  scene.__m03Gpu=new Promise(resolve=>{
    const since=performance.now();
    function done(status,values){clean();resolve({status,ms:values})}
    function poll(){
      if(!ext)return done('NOT RUN: EXT_disjoint_timer_query_webgl2 unavailable');
      if(!gpuReady||pending.length!==result.rows.length)return done('NOT RUN: timer unavailable');
      if(gl.isContextLost()||gl.getParameter(ext.GPU_DISJOINT_EXT))return done('HOLD: disjoint');
      if(!pending.every(handle=>gl.getQueryParameter(handle,gl.QUERY_RESULT_AVAILABLE))){
        if(performance.now()-since>3600)return done('HOLD: timer pending');
        setTimeout(poll,20);return;
      }
      const ms=pending.map(h=>gl.getQueryParameter(h,gl.QUERY_RESULT)/1e6);
      if(!ms.every(n=>Number.isFinite(n)&&n>0))return done('HOLD: invalid timer');
      done('MEASURED',ms);
    }
    setTimeout(poll,0);
  });
  // Candidate goes FIRST immediately after each turn. No tick or physics step.
  try{
    camera.rotateY(Math.PI);
    const turned=draw(true);
    result.turn=compareViews(draw(false),turned);
    result.turnChanged=compare(main,turned.pixels).different;
  }finally{camera.quaternion.copy(q)}
  const back=draw(true);
  result.back=compareViews(base,back);
  check(gl.getError()===gl.NO_ERROR,'GL error');
  return result;
}
