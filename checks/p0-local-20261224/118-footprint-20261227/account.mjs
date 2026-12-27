// Separate diagnostic. All three renders reuse the *same* auto-cleared
// mirror target. Record actual GL calls independently from Three's info.
// The original B result for main is intentionally not assessed by this probe.
export async function account(){
 const w=window.__ws118,{r,s,c}=w,g=r.getContext(),el=r.domElement;
 const pid=window.__grassPointer,next=()=>new Promise(requestAnimationFrame);
 const paths=['A','B','A'],rows=[],timing=[];
 const issue=(ok,name)=>{if(!ok)throw Error(name)};
 await next();issue(el.hasPointerCapture(pid)&&r.autoClear&&r.autoClearColor&&r.autoClearDepth,'pre');
 for(const [label,y] of [['away',41],['grass',174],['water',209]]){
  el.dispatchEvent(new PointerEvent('pointermove',{pointerId:pid,pointerType:'mouse',buttons:2,bubbles:true,clientX:203,clientY:y}));
  w.dispatch=(sc,cam,...args)=>{
   if(sc!==s||cam===c)return w.A.call(r,sc,cam,...args);
   const target=r.getRenderTarget(),water=s.getObjectByName('s4/lake-and-river');
   issue(target&&target.width===768&&target.height===480&&target.texture===water.material.uniforms.reflection.value,'target');
   const methods=['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'],base=methods.map(k=>g[k]);
   const direct=r.renderBufferDirect,z=el.__p0SealedRead().steps,info=r.info.render;
   let row,plan;const sides=[],images=[];
   try{
    methods.forEach((k,i)=>{g[k]=function(...a){
     row.gl[i]++;const v=base[i].apply(this,a);
     if(a[0]===g.TRIANGLES)row.glTri+=(i%2?a[2]:a[1])*(i===3?a[3]:i===2?a[4]:1)/3;
     return v;
    }});
    r.renderBufferDirect=function(...a){
     const [eye,world,geo,m,o]=a,prior=info.calls;row.direct++;
     const v=direct.apply(this,a);
     if(info.calls===prior){
      row.noDraw.push({mesh:o.type,geo:geo.type,mat:m.type,count:o.count??null,instance:geo.instanceCount??null,
       vertices:geo.attributes.position?.count??null,indices:geo.index?.count??null,range:[geo.drawRange.start,Number.isFinite(geo.drawRange.count)?geo.drawRange.count:null]});
     }
     return v;
    };
    for(const path of paths){
     const n=info.calls,u=info.triangles;
     row={path,direct:0,gl:[0,0,0,0],glTri:0,noDraw:[]};
     w[path].call(r,sc,cam,...args);
     if(path==='B')plan=w.B.__water118();
     issue(r.getRenderTarget()===target&&el.__p0SealedRead().steps===z,'state');
     row.draw=info.calls-n;row.tri=info.triangles-u;
     issue(row.gl.reduce((a,b)=>a+b,0)===row.draw&&row.tri===row.glTri,'count');
     const img=new Uint8Array(768*480*4);
     r.readRenderTargetPixels(target,0,0,768,480,img);images.push(img);
     sides.push(row);
    }
   }finally{r.renderBufferDirect=direct;methods.forEach(k=>{delete g[k]})}
   const compare=([a,b])=>{
    let inside=0,outside=0,peak=0;
    for(let k=0;k<images[a].length;k+=4){
     let d=0;for(let i=0;i<4;i++)d=Math.max(d,Math.abs(images[a][k+i]-images[b][k+i]));
     if(d&&k<4*768*plan.row)outside++;else if(d){inside++;peak=Math.max(peak,d)}
    }
    return {inside,outside,peak};
   };
   const diffs=[[0,1],[0,2],[1,2]].map(compare);
   issue(!g.getError()&&JSON.stringify(sides[0])===JSON.stringify(sides[2]),'repeat');
   rows.push({label,plan,sides,diffs});
   console.log('118 account '+JSON.stringify(rows.at(-1)));
  };
  try{await next()}finally{w.dispatch=null}
 }
 issue(rows.length===3,'pass count');
 return {rows,timing,alive:!g.isContextLost(),error:g.getError()};
}
