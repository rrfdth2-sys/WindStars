// Same RAF, camera, simulation, old shadow and sky for every lane. Readbacks
// here are deliberately excluded from the separate timing runs.
import assert from 'node:assert/strict';
async function pair({label,paths}){
 const w=window.__probe136,r=w.r,g=r.getContext(),ctrl=w.control;
 const check=(x,why)=>{if(!x)throw Error(why)};
 const next=()=>new Promise(requestAnimationFrame);
 // The A path is the expanded stream, matched separately to hashes from the
 // untouched launcher. Same objects, materials, render order, camera and lights.
 const queues=new WeakMap();
 function witness(L,cam,geo,mat,o,calls,tri){
   const item=ctrl.byObject.get(o);
   if(!item)return;
   check(o.castShadow&&o.receiveShadow&&calls===1&&o.frustumCulled,'batch flags');
   check(geo===(ctrl.active?item.g:item.flat),'geometry source');
   check(tri*3===item.info.corners,'triangle count');
   if(!queues.has(L))queues.set(L,[]);
   queues.get(L).push({o,geo,mat,id:item.id,tri,view:cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse)});
 }
 function verifySource(base,L){
   const x=queues.get(base)??[],y=queues.get(L)??[];
   check(x.length===y.length,'draw count');
   let words=0,tri=0,indexed=0;
   const ids=[];
   for(let i=0;i<x.length;i++){
     const a=x[i],b=y[i];
     check(a.o===b.o&&a.mat===b.mat&&a.id===b.id&&a.tri===b.tri,'material/order');
     check(a.view.equals(b.view)&&!a.geo.index,'camera or original');
     const idx=b.geo.index?.array;
     if(idx)indexed++;
     for(const k of ['position','normal','color']){
       const v=a.geo.attributes[k].array,u=b.geo.attributes[k].array;
       const raw=new Uint32Array(v.buffer,v.byteOffset,v.length);
       const alt=new Uint32Array(u.buffer,u.byteOffset,u.length);
       check((idx?.length??u.length/3)*3===v.length,'format');
       for(let j=0;j<v.length/3;j++){
         const l=3*j,h=idx?3*idx[j]:l;
         if(raw[l]!==alt[h]||raw[l+1]!==alt[h+1]||raw[l+2]!==alt[h+2])throw Error('triangle data');
       }
       words+=v.length;
     }
     ids.push(a.id);tri+=a.tri;
   }
   return {draws:x.length,words,tri,indexed,ids};
 }
 const px=t=>{
   const width=t?.width??g.drawingBufferWidth,height=t?.height??g.drawingBufferHeight;
   const b=new Uint8Array(width*height*4);
   if(t)r.readRenderTargetPixels(t,0,0,width,height,b);
   else g.readPixels(0,0,width,height,g.RGBA,g.UNSIGNED_BYTE,b);
   check(g.getError()===g.NO_ERROR,'read pixels');
   return b;
 };
 const diff=(a,b)=>{
   check(a.length===b.length,'shape');
   let count=0,max=0,over1=0,sum=0,alpha=0,components=0;
   for(let i=0;i<a.length;i+=4){
     let d=0;
     for(let j=i;j<i+4;j++){
       const v=Math.abs(a[j]-b[j]);if(!v)continue;
       if(v>d)d=v;
       sum+=v;components++;if(j%4===3)alpha++;
     }
     if(d){count++;if(d>max)max=d;if(d>1)over1++}
   }
   return {count,components,max,over1,alpha,sum};
 };
 // How far does the B sample fall outside the interval spanned by the
 // two same-frame A renders? Preserve both direct comparisons as well.
 const envelope=(a,b,c)=>{
   let pixels=0,components=0,max=0,over1=0,sum=0,stable=0;
   for(let i=0;i<a.length;i+=4){
     let peak=0;
     for(let k=i;k<i+4;k++){
       const x=Math.max(0,Math.min(a[k],c[k])-b[k],b[k]-Math.max(a[k],c[k]));
       if(x){components++;sum+=x;if(a[k]===c[k])stable++;if(x>peak)peak=x}
     }
     if(peak){pixels++;if(peak>1)over1++;if(peak>max)max=peak}
   }
   return {pixels,components,max,over1,sum,stable};
 };
 const lanes=['mirror','main','shadow','grade'];
 const card=()=>({calls:0,tri:0,water:0,gl:[0,0,0,0],
   uniformMatrix3fv:0,uniformMatrix4fv:0,bufferData:0,bufferSubData:0,newBytes:0,updatedBytes:0});
 const sides=[...paths].map(path=>({path,...Object.fromEntries(lanes.map(x=>[x,card()]))}));
 const mainOrder=sides.map((_,i)=>i),mirrorOrder=mainOrder.slice();
 const keys=['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'],fns=keys.map(k=>g[k]);
 const watch=['uniformMatrix3fv','uniformMatrix4fv','bufferData','bufferSubData'];
 const original=watch.map(k=>g[k]);
 const render=r.render,shadow=r.shadowMap.render,draw=r.renderBufferDirect;
 let target,sun,lake,u,mainScene,mainCam,targets=[],side,lane,error,phase=0,index=-1;
 let view,viewMirror;
 const select=i=>{
   index=i;side=sides[i];ctrl.active=side.path!=='A';
 };
 const take=(scene,cam,name)=>{
   const m=r.info.render,d=m.calls,t=m.triangles;
   lane=side[name];
   render.call(r,scene,cam);
   const extra=name==='main'?side.shadow:null;
   check(m.calls-d===lane.calls+(extra?.calls??0),'GL calls '+name);
   check(m.triangles-t===lane.tri+(extra?.tri??0),'GL tri '+name);

   lane.px=px(r.getRenderTarget());
   if(extra)extra.px=px(sun.shadow.map);
   lane=null;
 };
 const main=i=>{
   select(i);u.reflection.value=targets[i].texture;
   take(mainScene,mainCam,'main');
   check(side.main.water===1&&side.mirror.water===0,'water or shadows');
 };
 await next();const before=w.read();
 try{
   watch.forEach((k,j)=>g[k]=function(...a){
     if(lane){
       lane[k]++;
       if(j>=2){
         const v=j===2?a[1]:a[2];
         const len=typeof v==='number'?v:v==null?0:
           (a[4]||Math.max(0,(v.length??v.byteLength)-(a[3]||0)))*(v.BYTES_PER_ELEMENT||1);
         lane[j===2?'newBytes':'updatedBytes']+=len;
       }
     }
     return original[j].apply(this,a);
   });
   keys.forEach((k,j)=>g[k]=function(...a){
     if(lane){
       lane.calls++;lane.gl[j]++;
       if(a[0]===g.TRIANGLES)lane.tri+=(j%2?a[2]:a[1])*(j===3?a[3]:j===2?a[4]:1)/3;
     }
     return fns[j].apply(this,a);
   });
   r.renderBufferDirect=function(cam,scene,geo,mat,o,group){
     const calls=lane?.calls,tri=lane?.tri;
     if(lane){
       if(o===lake){
         check(lane===side.main&&u.reflection.value===targets[index].texture&&u.enabled.value===1,'reflection source');
         lane.water++;
       }

     }
     const value=draw.call(this,cam,scene,geo,mat,o,group);
     if(lane&&lane.calls>calls&&(lane===side.mirror||lane===side.main||lane===side.shadow))
       witness(lane,cam,geo,mat,o,lane.calls-calls,lane.tri-tri);
     return value;
   };
   r.shadowMap.render=function(...args){
     const saved=lane;
     if(side&&lane===side.main)lane=side.shadow;
     try{return shadow.apply(this,args)}finally{lane=saved}
   };
   r.render=function(scene,cam){
     if(error)return render.call(this,scene,cam);
     try{
       if(phase===0){
         target=r.getRenderTarget();
         check(cam.isPerspectiveCamera&&target&&target.width===768&&target.height===480,'mirror');
         sun=scene.children.find(o=>o.isDirectionalLight&&o.castShadow);
         lake=scene.getObjectByName('s4/lake-and-river');u=lake.material.uniforms;
         check(!r.shadowMap.autoUpdate&&!lake.visible&&u.reflection.value===target.texture,'setup');
         const history=sun.shadow.map,prior=px(history);
         check(history.width===1536&&history.height===1536,'shadow size');
         targets=sides.map((_,i)=>i===1?target:target.clone());
         for(const j of mirrorOrder){
           select(j);r.setRenderTarget(targets[j]);
           take(scene,cam,'mirror');
           check(history===sun.shadow.map&&diff(px(history),prior).count===0,'old shadow');
         }
         viewMirror=cam.matrixWorldInverse.elements.slice();
         r.setRenderTarget(target);
       }else if(phase===1){
         check(cam.isPerspectiveCamera&&!r.getRenderTarget()&&lake.visible&&r.shadowMap.autoUpdate,'main');
         mainScene=scene;mainCam=cam;main(mainOrder[0]);
         view=cam.matrixWorldInverse.elements.slice();
       }else if(phase===2){
         check(cam.isOrthographicCamera&&!r.getRenderTarget(),'grade');
         const tex=scene.children[0].material.uniforms.image.value;
         for(const i of mainOrder){
           if(i!==mainOrder[0]){main(i);r.copyFramebufferToTexture(tex)}
           check(view.every((v,j)=>Object.is(mainCam.matrixWorldInverse.elements[j],v)),'camera');
           take(scene,cam,'grade');
         }
         u.reflection.value=target.texture;
       }else throw Error('extra pass');
       phase++;
     }catch(e){
       error=String(e.stack||e);lane=null;
       if(target){r.setRenderTarget(phase===0?target:null);u.reflection.value=target.texture}
       return render.call(this,scene,cam);
     }
   };
   await next();
 }finally{
   r.render=render;r.renderBufferDirect=draw;r.shadowMap.render=shadow;ctrl.active=true;
   [...keys,...watch].forEach(k=>{delete g[k]});
   if(u&&target)u.reflection.value=target.texture;
   for(const t of targets)if(t!==target)t.dispose();
 }
 if(error)throw Error(error);
 const after=w.read();
 check(phase===3&&after.f.serial===before.f.serial+1&&after.safe&&!r.getRenderTarget()&&lake.visible&&r.shadowMap.autoUpdate,'one frame');
 const results={},drift={},hashes=[],screens=[];
 for(const s of sides.slice(0,2)){
   const width=g.drawingBufferWidth,height=g.drawingBufferHeight;
   const c=document.createElement('canvas');c.width=width;c.height=height;
   const ctx=c.getContext('2d'),p=ctx.createImageData(width,height);
   for(let i=0;i<height;i++)p.data.set(s.grade.px.subarray(4*i*width,4*(i+1)*width),4*(height-1-i)*width);
   ctx.putImageData(p,0,0);screens.push(c.toDataURL('image/png').split(',')[1]);
 }
 for(let j=1;j<sides.length;j++)for(const key of ['main','mirror','shadow']){
   const L=sides[j][key];
   try{L.audit=verifySource(sides[0][key],L)}
   catch(e){L.auditError=String(e.message);console.log('136 stream mismatch '+label+' '+j+' '+key+' '+e.message)}
 }
 for(const name of lanes){
   const cards=sides.map(s=>s[name]);
   const pairs={};
   for(let i=0;i<cards.length;i++)for(let j=i+1;j<cards.length;j++){
     pairs[paths[i]+i+paths[j]+j]=diff(cards[i].px,cards[j].px);
   }
   results[name]=pairs;
   drift[name]=envelope(cards[0].px,cards[paths.indexOf("B")].px,cards.at(-1).px);
   for(const L of cards){
     hashes.push(crypto.subtle.digest('SHA-256',L.px).then(bytes=>{
       L.hash=Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
     }));
     L.pixels=L.px.length/4;delete L.px;
   }
 }
 for(const key of ['calls','tri']){
   let total=0;
   for(const s of sides)total+=s[key]=lanes.reduce((a,k)=>a+s[k][key],0);
   check(after.f[key==='calls'?'draw':'tri']===total,'frame meter '+key);
 }
 await Promise.all(hashes);
 return {label,before,after,screens,view,viewMirror,sides,results,drift,mainOrder,mirrorOrder};
}
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
export async function run({page,cx,cy,save,metadata,opts,dir}){
 const poses=opts[0]?.split(',')??['spawn','east','walk'];
 const warm=await page.evaluate(async()=>{
   const w=window.__probe136,r=w.r;
   for(let i=0;i<15&&r.domElement.__p0Warm59?.().state==='active';i++)await new Promise(requestAnimationFrame);
   const info=w.inventory136(),byObject=new WeakMap();
   // Temporary expanded copies exist only during this separate image session.
   for(const cell of w.cells){
     cell.flat=cell.g.index?cell.g.toNonIndexed():cell.g;
     byObject.set(cell.o,cell);
   }
   let active=true;
   w.control={byObject,get active(){return active},set active(v){
     for(const item of w.cells)item.o.geometry=v?item.g:item.flat;
     active=v;
   }};
   return info;
 });
 assert(warm.cells.some(x=>x.index>0));save('warm',warm);
 save('hashes',await page.evaluate(()=>window.__probe136.hash136()));
 const rows=[];
 const snap=async label=>{
   if(!poses.includes(label))return;
   const row=await page.evaluate(pair,{label,paths:'ABA'});
   for(const [i,png] of row.screens.entries())
     writeFileSync(join(dir,label+'-'+('AB'[i])+'.png'),Buffer.from(png,'base64'),{flag:'wx'});
   delete row.screens;save(label,row);rows.push(row);
   assert.deepEqual(row.after.size,metadata.size);
   if(label==='walk')assert.equal(row.after.input.key,1);
   if(label==='east')assert.equal(row.after.input.move,poses.includes('yaw')?2:1);assert.deepEqual(row.after.settings,metadata.init.state.settings);
   assert(row.after.f.pins&&!row.after.f.fallback&&row.after.f.solverCalls===row.after.f.steps&&row.after.safe);
   assert(row.sides.slice(1).every(s=>s.main.audit&&s.mirror.audit&&s.shadow.audit));
   assert(row.sides[1].main.audit.draws+row.sides[1].mirror.audit.draws>0);
   console.log('136 ABA',label,JSON.stringify(row.sides.map(s=>[s.calls,s.tri])),JSON.stringify(Object.values(row.results).map(p=>Object.values(p).map(d=>[d.count,d.max]))));
 };
 await snap('spawn');
 if(poses.length>1||poses[0]!=='spawn'){
   await page.mouse.move(cx,cy);await page.mouse.down({button:'right'});
   try{
     for(const [label,x] of [['yaw',49],['east',245],['back',0]])if(poses.includes(label)||label==='back'&&poses.includes('walk')){
       await page.mouse.move(cx+x,cy);await snap(label);
     }
   }finally{await page.mouse.up({button:'right'})}
 }
 if(poses.includes('walk')){
   await page.keyboard.down('w');
   try{await snap('walk')}finally{await page.keyboard.up('w')}
 }
 await page.evaluate(()=>{
   const w=window.__probe136;
   w.control.active=true;
   for(const c of w.cells)if(c.flat!==c.g)c.flat.dispose();
 });
 assert.equal(rows.length,poses.length);save('paired',rows);
}
