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
  const originalWater=water(),q=camera.quaternion.clone();
  const snap=()=>{
    const list=[];
    scene.traverse(o=>list.push(o));
    const m=new Float64Array(16*list.length);
    for(let i=0;i<list.length;i++)m.set(list[i].matrixWorld.elements,i*16);
    return {list,m};
  };
  const diff=(a,b)=>{
    let changed=0,exceptDome=0;
    check(a.list.length===b.list.length,'graph size');
    for(let i=0;i<a.list.length;i++){
      check(a.list[i]===b.list[i],'graph order');
      for(let k=16*i;k<16*(i+1);k++)if(!Object.is(a.m[k],b.m[k])){
        changed++;if(a.list[i]!==scene.__m03Dome)exceptDome++;break;
      }
    }
    return {nodes:a.list.length,changed,exceptDome};
  };
  const draw=(on)=>{
    const calls=info.calls,tri=info.triangles;
    pair(on);
    check(scene.matrixWorldAutoUpdate&&r.getRenderTarget()===null,'state leak');
    return {count:{calls:info.calls-calls,tri:info.triangles-tri},pixels:read(),water:water()};
  };
  const compareViews=(base,actual)=>({control:base.count,candidate:actual.count,
    image:compare(base.pixels,actual.pixels),reflection:compare(base.water,actual.water)});
  // Count full scene passes and compare every matrix. Remove the hook before timing.
  const update=scene.updateMatrixWorld;
  let passes=[],base,live,offCount,onCount,between,equal;
  try{
    scene.updateMatrixWorld=function(...args){update.apply(this,args);passes.push(snap())};
    base=draw(false);offCount=passes.length;check(offCount===2,'expected 2 passes');
    between=diff(passes[0],passes[1]);const end=passes[1];passes=[];
    live=draw(true);onCount=passes.length;equal=diff(end,snap());
  }finally{delete scene.updateMatrixWorld;passes=[]}
  check(scene.updateMatrixWorld===update,'restore hook');
  const result={offCount,onCount,between,equal,viewport:[gl.drawingBufferWidth,gl.drawingBufferHeight],
    target:[target.width,target.height],front:compareViews(base,live),real:compare(main,base.pixels),
    realReflection:compare(originalWater,base.water),warmup:4,rows:[]};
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
