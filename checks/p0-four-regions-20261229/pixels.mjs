// Same RAF, camera, simulation, old shadow and sky for every lane. Readbacks
// here are deliberately excluded from the separate timing runs.
import assert from 'node:assert/strict';
async function pair({label,paths}){
 const w=window.__regionsFour,r=w.r,g=r.getContext(),ctrl=r.__fourReturnRegions;
 const check=(x,why)=>{if(!x)throw Error(why)};
 const next=()=>new Promise(requestAnimationFrame);
 const equal=(a,b)=>a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]));
 const queues=new WeakMap(),roots=[],members=new Set(),layers=new Map(),worldLayers=new Set();
 let layerProto,oldLayer,sphereProto,oldObject;
 const census=sc=>{
   sc.traverse(o=>worldLayers.add(o.layers));
   for(const root of sc.children)if(root.name==='m02.return-heavy-sample'){
     roots.push(root);
     for(const o of root.children){
       members.add(o);layers.set(o.layers,o);
       check(o.visible&&!o.castShadow&&o.receiveShadow&&o.children.length===0,'fixture');
     }
   }
   check(roots.length===44&&members.size===6495,'root inventory');
   layerProto=Object.getPrototypeOf(sc.layers);oldLayer=layerProto.test;
   sphereProto=Object.getPrototypeOf(sun.shadow.getFrustum());oldObject=sphereProto.intersectsObject;
   layerProto.test=function(b){
     if(lane&&worldLayers.has(this)){lane.allLayers++;if(layers.has(this))lane.leaves++}
     return oldLayer.call(this,b);
   };
   sphereProto.intersectsObject=function(o){
     const ok=oldObject.call(this,o);
     if(lane&&members.has(o)){lane.checks++;if(!ok)lane.reject++}
     return ok;
   };
 };
 function witness(L,cam,geo,mat,o,calls,tri){
   let q=queues.get(L);
   if(!q){
     q={rows:[],camera:[...cam.matrixWorldInverse.elements,...cam.projectionMatrix.elements]};
     queues.set(L,q);
   }
   const row={o,geo,mat,calls,tri,world:o.matrixWorld.elements.slice(),start:geo.drawRange.start,count:geo.drawRange.count};
   if(o.isInstancedMesh){
     row.stream=o.instanceMatrix.array.slice(0,16*o.count);
     row.colors=o.instanceColor?.array.slice(0,3*o.count);
   }
   if(o.name.startsWith('p0-59/return/'))row.ix=geo.index.array.slice(row.start,row.start+row.count);
   q.rows.push(row);
 }
 function compareQueue(A,B){
   const a=queues.get(A),b=queues.get(B);
   check(a&&b&&equal(a.camera,b.camera),'view matrix');
   check(a.rows.length===b.rows.length,'draw sequence length');
   let instances=0,indices=0;
   for(let i=0;i<a.rows.length;i++){
     const p=a.rows[i],q=b.rows[i];
     for(const k of ['o','geo','mat','calls','tri','start','count'])
       check(Object.is(p[k],q[k]),'order '+i+' '+k);
     for(const k of ['world','stream','colors','ix'])check(equal(p[k]??[],q[k]??[]),'geometry '+i+' '+k);
     instances+=(q.stream?.length??0)/16;indices+=q.ix?.length??0;
   }
   return {same:a.rows.length,instances,indices};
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
 const card=()=>({calls:0,tri:0,water:0,allLayers:0,leaves:0,checks:0,reject:0,gl:[0,0,0,0],
   uniformMatrix3fv:0,uniformMatrix4fv:0,bufferData:0,bufferSubData:0,newBytes:0,updatedBytes:0});
 const sides=[...paths].map(path=>({path,...Object.fromEntries(lanes.map(x=>[x,card()]))}));
 const mainOrder=[0,1,2],mirrorOrder=[0,1,2];
 const keys=['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'],fns=keys.map(k=>g[k]);
 const watch=['uniformMatrix3fv','uniformMatrix4fv','bufferData','bufferSubData'];
 const original=watch.map(k=>g[k]);
 const render=r.render,shadow=r.shadowMap.render,draw=r.renderBufferDirect;
 let target,sun,lake,u,mainScene,mainCam,targets=[],side,lane,error,phase=0,index=-1;
 let view,viewMirror,yaw;
 // Check every scene transform across the production mirror/main boundary.
 const poses=new Map(),graph={nodes:0,auto:0,custom:0,byType:{},visibility:0,changed:0,sky:0,other:0};
 function record(sc){
   const proto=Object.getPrototypeOf(Object.getPrototypeOf(sc));
   sc.traverse(o=>{
     graph.nodes++;graph.auto+=+o.matrixAutoUpdate;
     graph.custom+=+(o.updateMatrixWorld!==proto.updateMatrixWorld||o.updateMatrix!==proto.updateMatrix);
     const type=o.isInstancedMesh?'InstancedMesh':o.type;
     graph.byType[type]=(graph.byType[type]||0)+1;
     poses.set(o,{local:o.matrix.elements.slice(),world:o.matrixWorld.elements.slice(),parent:o.parent,visible:o.visible});
   });
 }
 function compare(sc){
   const same=(p,t)=>p.every((v,i)=>Object.is(v,t[i]));
   let seen=0;
   sc.traverse(o=>{
     const v=poses.get(o);
     check(v&&v.parent===o.parent,'scene hierarchy');
     seen++;graph.visibility+=+(v.visible!==o.visible);
     if(!same(v.local,o.matrix.elements)||!same(v.world,o.matrixWorld.elements)){
       graph.changed++;
       if(o.parent===sc&&o.geometry?.parameters?.radius===740&&o.material?.isShaderMaterial)graph.sky++;
       else graph.other++;
     }
   });
   check(seen===graph.nodes,'scene population');poses.clear();
 }
 const select=i=>{
   index=i;side=sides[i];ctrl.active=side.path!=='A';
 };
 const take=(scene,cam,name)=>{
   const m=r.info.render,d=m.calls,t=m.triangles;
   lane=side[name];
   render.call(r,scene,cam);
   check(roots.every(q=>q.visible),'restore parents');
   const extra=name==='main'?side.shadow:null;
   check(m.calls-d===lane.calls+(extra?.calls??0),'GL calls '+name);
   check(m.triangles-t===lane.tri+(extra?.tri??0),'GL tri '+name);
   if(ctrl.active&&name!=='grade')lane.stats={...ctrl[name]};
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
       if(j<2)lane.uniformBytes=(lane.uniformBytes||0)+(a[4]||a[2].length-(a[3]||0))*4;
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
     if(lane&&lane.calls>calls)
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
         census(scene);
         const history=sun.shadow.map,prior=px(history);
         check(history.width===1536&&history.height===1536,'shadow size');
         targets=sides.map((_,i)=>i===1?target:target.clone());
         for(const j of mirrorOrder){
           select(j);r.setRenderTarget(targets[j]);
           take(scene,cam,'mirror');
           check(history===sun.shadow.map&&diff(px(history),prior).count===0,'old shadow');
         }
         viewMirror=cam.matrixWorldInverse.elements.slice();record(scene);
         r.setRenderTarget(target);
       }else if(phase===1){
         check(cam.isPerspectiveCamera&&!r.getRenderTarget()&&lake.visible&&r.shadowMap.autoUpdate,'main');
         mainScene=scene;mainCam=cam;main(mainOrder[0]);compare(scene);
         view=cam.matrixWorldInverse.elements.slice();yaw=cam.rotation.y;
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
   if(layerProto)layerProto.test=oldLayer;
   if(sphereProto)sphereProto.intersectsObject=oldObject;
   [...keys,...watch].forEach(k=>{delete g[k]});
   if(u&&target)u.reflection.value=target.texture;
   for(const t of targets)if(t!==target)t.dispose();
 }
 if(error)throw Error(error);
 const after=w.read();
 check(phase===3&&after.f.serial===before.f.serial+1&&after.safe&&!r.getRenderTarget()&&lake.visible&&r.shadowMap.autoUpdate,'one frame');
 const results={},drift={},hashes=[];
 for(let j=1;j<sides.length;j++)for(const key of lanes){
   const L=sides[j][key];
   try{L.audit=compareQueue(sides[0][key],L)}
   catch(e){L.auditError=String(e.message)}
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
 return {label,before,after,yaw,view,viewMirror,sides,results,drift,graph,mainOrder,mirrorOrder};
}
export async function run({page,cx,cy,save,metadata,opts}){
 const rows=[];
 const snap=async (label,x)=>{
   const row=await page.evaluate(pair,{label,paths:"ABA"});
   row.x=x;rows.push(row);save(label,row);
   assert(Math.abs(row.yaw+.005*x)<1e-6);assert.deepEqual(row.after.size,metadata.size);
   assert.deepEqual(row.after.settings,metadata.init.state.settings);
   assert(row.after.f.pins&&!row.after.f.fallback&&row.after.f.solverCalls===row.after.f.steps);
   console.log('Four visual',label,JSON.stringify(row.sides.map(s=>[s.calls,s.tri])),JSON.stringify(Object.values(row.results).map(p=>Object.values(p).map(d=>[d.count,d.max]))),JSON.stringify(row.sides[1].main.stats));
 };
 // Return to the initial heading after the timing sequence. No camera assignment.
 try{
   for(const x of [0,115,288]){
     await page.mouse.move(cx+x,cy);await snap('view'+x,x);
   }
 }finally{await page.mouse.up({button:'right'})}
 save('paired',rows);
 assert(rows.every(d=>d.sides.slice(1).every(s=>['main','mirror','shadow','grade'].every(k=>s[k].audit))),'draw sequence audit');
 assert(rows.every(d=>d.graph.other===0),'world matrix audit');
}
