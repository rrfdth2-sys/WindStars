// Isolated diagnostic. Duplicate only original submitted terrain draws into private GL
// attachments while their original program, uniforms, indices and VAO are still current.
// No reads of earlier frames. No original attachment is written by the duplicate.
export function terrainProbe(){
 const w=window.__ws96,g=w.r.getContext();
 const get=k=>g.getParameter(k),noError=where=>{const e=g.getError();if(e||g.isContextLost())throw Error(where+' WebGL '+e)};
 const compile=(kind,body)=>{
   const shader=g.createShader(kind);g.shaderSource(shader,body);g.compileShader(shader);
   if(!g.getShaderParameter(shader,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(shader));
   return shader;
 };
 const vs=compile(g.VERTEX_SHADER,`#version 300 es
 uniform highp float behind;
 void main(){
  highp vec2 p=vec2(gl_VertexID==1?3.0:-1.0,gl_VertexID==2?3.0:-1.0);
  gl_Position=vec4(p,behind,1.0);
 }`),fs=compile(g.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 out vec4 c;
 void main(){c=vec4(1.0);}`);
 const program=g.createProgram();g.attachShader(program,vs);g.attachShader(program,fs);g.linkProgram(program);
 if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program));
 const u=g.getUniformLocation(program,'behind'),vao=g.createVertexArray(),resources=new Map();
 const enabled=(k,v)=>v?g.enable(k):g.disable(k);
 const bind=f=>g.bindFramebuffer(g.DRAW_FRAMEBUFFER,f);
 function prepare(lane){
   const [x,y,width,height]=get(g.VIEWPORT),bits=get(g.DEPTH_BITS),samples=get(g.SAMPLES);
   const fb=get(g.DRAW_FRAMEBUFFER_BINDING),renderbuffer=get(g.RENDERBUFFER_BINDING);
   const old=[get(g.DEPTH_WRITEMASK),get(g.DEPTH_CLEAR_VALUE),g.isEnabled(g.SCISSOR_TEST)];
   const key=[width,height,bits,samples].join(',');
   lane.target=[x,y,width,height,bits,samples];
   if(x||y||bits!==24||!(width>0&&height>0)||get(g.DEPTH_RANGE).join()!=='0,1')throw Error('target '+lane.target);
   let a=resources.get(key);
   try{
     if(!a){
       a={f:g.createFramebuffer(),d:g.createRenderbuffer(),c:g.createRenderbuffer(),width,height};bind(a.f);
       for(const [buf,format,attachment] of [[a.c,g.RGBA8,g.COLOR_ATTACHMENT0],[a.d,g.DEPTH_COMPONENT24,g.DEPTH_ATTACHMENT]]){
         g.bindRenderbuffer(g.RENDERBUFFER,buf);
         if(samples)g.renderbufferStorageMultisample(g.RENDERBUFFER,samples,format,width,height);
         else g.renderbufferStorage(g.RENDERBUFFER,format,width,height);
         g.framebufferRenderbuffer(g.DRAW_FRAMEBUFFER,attachment,g.RENDERBUFFER,buf);
       }
       if(g.checkFramebufferStatus(g.DRAW_FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE||
         get(g.DEPTH_BITS)!==bits||get(g.SAMPLES)!==samples)throw Error('mismatched framebuffer');
       resources.set(key,a);
     }else bind(a.f);
     g.disable(g.SCISSOR_TEST);g.depthMask(true);g.clearDepth(1);g.clear(g.DEPTH_BUFFER_BIT);
   }finally{
     g.depthMask(old[0]);g.clearDepth(old[1]);enabled(g.SCISSOR_TEST,old[2]);
     g.bindRenderbuffer(g.RENDERBUFFER,renderbuffer);bind(fb);
   }
   noError('private framebuffer');lane.fbo=a;lane.source=fb;
 }
 const raw=g.drawElements;
 let current=null;
 g.drawElements=function(...args){
   const v=raw.apply(this,args);
   if(current){
     const k=current;
     if(get(g.DRAW_FRAMEBUFFER_BINDING)!==k.source||!g.isEnabled(g.DEPTH_TEST)||!get(g.DEPTH_WRITEMASK)||
        get(g.DEPTH_FUNC)!==g.LEQUAL||g.isEnabled(g.SCISSOR_TEST)||g.isEnabled(g.POLYGON_OFFSET_FILL)||
        !get(g.COLOR_WRITEMASK).every(Boolean)||get(g.VIEWPORT).join()!==k.target.slice(0,4).join()||
        args[0]!==g.TRIANGLES||args[1]%3||args[3]!==0)throw Error('terrain GL state');
     bind(k.fbo.f);
     try{raw.apply(this,args);k.terrain.push([k.tile,args[1]/3])}finally{bind(k.source)}
   }
   return v;
 };
 function capture(lane,tile,run){
   if(!lane.fbo)prepare(lane);
   current=lane;lane.tile=tile;
   try{return run()}finally{current=null;delete lane.tile}
 }
 function probe(lane,queries,boxes){
   const a=lane.fbo;
   if(!a){lane.unavailable='no valid terrain submitted';return}
   const state=[g.DEPTH_TEST,g.SCISSOR_TEST,g.CULL_FACE,g.STENCIL_TEST,g.BLEND,g.POLYGON_OFFSET_FILL,g.SAMPLE_ALPHA_TO_COVERAGE,g.SAMPLE_COVERAGE,g.RASTERIZER_DISCARD].map(k=>[k,g.isEnabled(k)]);
   const prev=get(g.CURRENT_PROGRAM),array=get(g.VERTEX_ARRAY_BINDING),rect=get(g.SCISSOR_BOX),vp=get(g.VIEWPORT);
   const cm=get(g.COLOR_WRITEMASK),dm=get(g.DEPTH_WRITEMASK),df=get(g.DEPTH_FUNC),fb=get(g.DRAW_FRAMEBUFFER_BINDING);
   const issue=(row,k,[x,y,width,height,ndc])=>{
     const q=g.createQuery();if(!q)throw Error('no query');
     g.scissor(x,y,width,height);g.uniform1f(u,ndc);g.beginQuery(g.ANY_SAMPLES_PASSED,q);
     g.drawArrays(g.TRIANGLES,0,3);g.endQuery(g.ANY_SAMPLES_PASSED);
     queries.push([q,row,k,'rect']);row[k]=null;
   };
   try{
     bind(a.f);g.useProgram(program);g.bindVertexArray(vao);g.viewport(0,0,a.width,a.height);
     for(const [k] of state)enabled(k,k===g.DEPTH_TEST||k===g.SCISSOR_TEST);
     g.colorMask(false,false,false,false);g.depthMask(false);
     const control=[0,0,Math.min(a.width,4),Math.min(a.height,4),0];
     lane.controls=[];
     g.depthFunc(g.ALWAYS);issue(lane.controls,0,control);
     g.depthFunc(g.NEVER);issue(lane.controls,1,control);
     g.depthFunc(g.LEQUAL);
     for(const row of boxes)if(Array.isArray(row[1]))issue(row,2,row[1]);
   }finally{
     g.useProgram(prev);g.bindVertexArray(array);g.viewport(...vp);g.scissor(...rect);
     g.colorMask(...cm);g.depthMask(dm);g.depthFunc(df);
     for(const [k,v] of state)enabled(k,v);bind(fb);
     delete lane.fbo;delete lane.source;
   }
   noError('rectangle queries');
 }
 w.depth={capture,probe,restore:()=>{
   g.drawElements=raw;
   for(const {c,d,f} of resources.values()){g.deleteRenderbuffer(c);g.deleteRenderbuffer(d);g.deleteFramebuffer(f)}
   g.deleteProgram(program);g.deleteShader(vs);g.deleteShader(fs);g.deleteVertexArray(vao);noError('release');
 }};
 noError('setup');
}
