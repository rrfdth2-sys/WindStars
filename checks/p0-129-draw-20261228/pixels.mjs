// Same RAF, camera, simulation, old shadow and sky for every lane. Readbacks
// here are deliberately excluded from the separate timing runs.
import assert from 'node:assert/strict';
async function pair({label,paths}){
 const w=window.__draw129,r=w.r,g=r.getContext(),ctrl=r.__p0Draw129;
 const check=(x,why)=>{if(!x)throw Error(why)};
 const next=()=>new Promise(requestAnimationFrame);
 // Keep private references in this call only. Compare actual GL submissions
 // expanded in original order, without relying on the candidate's registry.
 const queues=new WeakMap(),cameras=new WeakMap();
 // Coarse source labels only. Never export the live roots or object names.
 function family(o,g){
   if(o.isInstancedMesh){
     if(o.name.startsWith('cc0/'))return 'CC0';
     if(o.name.startsWith('mine-lanterns/')||o.parent?.name.startsWith('mine-lanterns/'))return 'lantern';
     if(o.name.startsWith('m02.'))return 'M02';
     return 'otherInstance';
   }
   if(o.isSprite)return 'sprite';
   if(g.type!=='BoxGeometry')return 'other';
   let top=o;
   while(top.parent?.parent)top=top.parent;
   if(top.name==='m02.return.foothill.s43.turnout')return 'S43Box';
   if(top.name==='m02.ridge-tide'||top.name==='m02.lift-field.manual')return 'liftBox';
   if(top.name==='m02.ridge-tide.exchange.physical-lab')return 'yardBox';
   return 'otherBox';
 }
 function witness(L,cam,geo,mat,o,calls=1,tri=0){
   let q=queues.get(L);
   if(!q){
     q=[];queues.set(L,q);
     cameras.set(L,cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse));
   }
   const proxy=o.name.startsWith('p0-129/'),submit={calls,tri,family:proxy?'proxy':family(o,geo)};
   if(o.isInstancedMesh&&(proxy||/^(cc0\/|mine-lanterns\/|m02\.)/.test(o.name)||o.parent?.name.startsWith('mine-lanterns/'))){
     const transform=o.instanceMatrix.array.slice(0,16*o.count),colors=o.instanceColor?.array.slice(0,3*o.count);
     for(let i=0;i<o.count;i++)q.push({o,geo,mat,kind:1,transform,colors,i,submit});
   }else if(proxy){
     const row=geo.attributes.wsWorld129,b=row.data;
     for(let i=0;i<geo.instanceCount;i++){
       const x=row.offset+b.stride*i;
       q.push({o,geo,mat,kind:2,transform:b.array.slice(x,x+41),i,submit});
     }
   }else{
     const transform=o.isMesh&&!o.isInstancedMesh?new Float32Array([...o.matrixWorld.elements,...o.modelViewMatrix.elements,...o.normalMatrix.elements]):null;
     q.push({o,geo,mat,kind:0,transform,submit});
   }
 }
 function exact(a,ia,b,ib,n){
   if(!a||!b||a.length<ia+n||b.length<ib+n)return false;
   for(let i=0;i<n;i++)if(!Object.is(a[ia+i],b[ib+i]))return false;
   return true;
 }
 function geometry(a,b){
   const same=(x,y)=>x===y||x&&y&&x.array.constructor===y.array.constructor&&x.itemSize===y.itemSize&&
     x.normalized===y.normalized&&x.gpuType===y.gpuType&&x.array.length===y.array.length&&exact(x.array,0,y.array,0,x.array.length);
   return same(a.index,b.index)&&['position','normal','uv'].every(k=>same(a.attributes[k],b.attributes[k]));
 }
 // Independent clip-space proof. A common rejecting plane must cover ALL
 // source vertices and both extrema of the shader's correlated X/Z sway.
 function outside(a,vp){
   check(a.o.name.startsWith('cc0/'),'removed non-CC0 stream item');
   const e=vp.clone().multiply(a.o.matrixWorld).multiply(a.o.matrixWorld.clone().fromArray(a.transform,16*a.i)).elements;
   const p=a.geo.attributes.position;
   const wind=/^windstars-(canopy|foliage)-pigment$/.test(a.mat.customProgramCacheKey());
   let mask=63;
   const dx=e[0]+.31*e[8],dy=e[1]+.31*e[9],dz=e[2]+.31*e[10],dw=e[3]+.31*e[11];
   for(let i=0;i<p.count;i++){
     const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=wind?.018*Math.max(0,y):0;
     const X=x*e[0]+y*e[4]+z*e[8]+e[12],Y=x*e[1]+y*e[5]+z*e[9]+e[13],
           Z=x*e[2]+y*e[6]+z*e[10]+e[14],W=x*e[3]+y*e[7]+z*e[11]+e[15];
     if(!(W+X+Math.abs(dw+dx)*r<0))mask&=~1;
     if(!(W-X+Math.abs(dw-dx)*r<0))mask&=~2;
     if(!(W+Y+Math.abs(dw+dy)*r<0))mask&=~4;
     if(!(W-Y+Math.abs(dw-dy)*r<0))mask&=~8;
     if(!(W+Z+Math.abs(dw+dz)*r<0))mask&=~16;
     if(!(W-Z+Math.abs(dw-dz)*r<0))mask&=~32;
     check(mask,'unproved viewport rejection');
   }
   return p.count;
 }
 function verifySource(base,L){
   const xs=queues.get(base),ys=queues.get(L),vp=cameras.get(base);
   check(vp.equals(cameras.get(L)),'different camera');
   let i=0,j=0,stable=0,ordinary=0,instances=0,rejected=0,vertices=0,components=0,colors=0,identicalCopies=0;
   const groups={},owners=new Map();
   let mixed=0;
   for(const a of xs){
     const name=a.submit.family,tot=groups[name]??=[0,0,0,0];
     if(!a.i){tot[0]+=a.submit.calls;tot[2]+=a.submit.tri}
     const b=ys[j];
     if(a.kind===1){
       const direct=b?.geo===a.geo;
       const same=direct||b?.kind===1&&a.geo.type===b.geo.type&&
         Object.keys(a.geo.attributes).length===3&&Object.keys(b.geo.attributes).length===3&&
         a.geo.drawRange.start===b.geo.drawRange.start&&a.geo.drawRange.count===b.geo.drawRange.count&&
         geometry(a.geo,b.geo);
       const transform=b?.kind===1&&exact(a.transform,16*a.i,b.transform,16*b.i,16);
       const color=b?.kind===1&&(a.colors?b.colors&&exact(a.colors,3*a.i,b.colors,3*b.i,3):!b.colors);
       if(!same||b?.mat!==a.mat||!transform||!color){
         check(a.o.name.startsWith('cc0/'),'native mismatch at '+i+' '+JSON.stringify({
           kind:b?.kind,direct,same,mat:b?.mat===a.mat,transform,color,type:a.geo.type,bType:b?.geo.type,
           mine:!!a.o.parent?.name.startsWith('mine-lanterns/'),m02:a.o.name.startsWith('m02.')}));
         vertices+=outside(a,vp);rejected++;i++;continue;
       }
       if(!direct)identicalCopies++;
       check(a.o.matrixWorld.equals(b.o.matrixWorld)&&a.o.receiveShadow===b.o.receiveShadow,'native transform');
       instances++;components+=16;if(a.colors)colors+=3;
     }else if(b?.kind===2){
       check(a.kind===0&&a.transform&&exact(a.transform,0,b.transform,0,41),'ordinary transform at '+i);
       check(a.o.receiveShadow===b.o.receiveShadow&&geometry(a.geo,b.geo),'geometry at '+i);
       check(b.mat.customProgramCacheKey()===a.mat.customProgramCacheKey()+'|ws129'&&
         a.mat.color.equals(b.mat.color)&&b.mat.type===a.mat.type&&a.mat.side===b.mat.side&&
         (!a.mat.emissive||a.mat.emissive.equals(b.mat.emissive))&&
         ['roughness','metalness','emissiveIntensity','transparent','opacity','depthWrite','depthTest','depthFunc','fog',
          'flatShading','toneMapped','dithering','alphaTest','map','normalMap','roughnessMap','metalnessMap','emissiveMap',
          'aoMap','lightMap','specularMap','envMap','alphaMap','bumpMap','displacementMap'].every(k=>Object.is(a.mat[k],b.mat[k])),
         'material at '+i);
       ordinary++;components+=41;
     }else{
       check(b&&b.kind===0&&a.o===b.o&&a.geo===b.geo&&a.mat===b.mat,'order at '+i);
       if(a.transform)check(exact(a.transform,0,b.transform,0,41),'unbatched transform at '+i);
       stable++;
     }
     if(!b.i){tot[1]+=b.submit.calls;tot[3]+=b.submit.tri;owners.set(b.submit,name)}
     else if(owners.get(b.submit)!==name)mixed++;
     i++;j++;
   }
   // Reject accounting inconsistencies against the independent GL hooks.
   const totals=[0,1,2,3].map(k=>Object.values(groups).reduce((n,v)=>n+v[k],0));
   if(base.calls!=null)check([base.calls,L.calls,base.tri,L.tri].every((n,k)=>n===totals[k]),'source attribution');
   check(j===ys.length&&rejected===(L.stats?.cut??0),'stream length');
   return {stable,ordinary,instances,rejected,vertices,components,colors,identicalCopies,groups,mixed};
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
 const card=()=>({calls:0,tri:0,water:0,proxy:0,gl:[0,0,0,0],
   uniformMatrix3fv:0,uniformMatrix4fv:0,bufferData:0,bufferSubData:0,newBytes:0,updatedBytes:0});
 const sides=[...paths].map(path=>({path,...Object.fromEntries(lanes.map(x=>[x,card()]))}));
 // When paired updates are enabled, run physical B mirror last and B
 // screen first. Its one-shot matrix reuse must cross the actual sky call.
 const mainOrder=sides.map((_,i)=>i),mirrorOrder=mainOrder.slice();
 if(ctrl.pair){check(paths[1]==='B','paired path');mainOrder.splice(1,1);mainOrder.unshift(1);mirrorOrder.splice(1,1);mirrorOrder.push(1)}
 const keys=['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'],fns=keys.map(k=>g[k]);
 const watch=['uniformMatrix3fv','uniformMatrix4fv','bufferData','bufferSubData'];
 const original=watch.map(k=>g[k]);
 const render=r.render,shadow=r.shadowMap.render,draw=r.renderBufferDirect;
 let target,sun,lake,u,mainScene,mainCam,targets=[],side,lane,error,phase=0,index=-1;
 let view,viewMirror;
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
   index=i;side=sides[i];ctrl.active=side.path!=='A';ctrl.fine=side.path==='B';
 };
 const take=(scene,cam,name)=>{
   const m=r.info.render,d=m.calls,t=m.triangles;
   lane=side[name];
   render.call(r,scene,cam);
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
   check(side.main.water===1&&side.mirror.water===0&&side.shadow.proxy===0,'water or shadows');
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
       if(o.name.startsWith('p0-129/'))lane.proxy++;
     }
     const value=draw.call(this,cam,scene,geo,mat,o,group);
     if(lane&&lane.calls>calls&&(lane===side.mirror||lane===side.main))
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
         viewMirror=cam.matrixWorldInverse.elements.slice();record(scene);
         r.setRenderTarget(target);
       }else if(phase===1){
         check(cam.isPerspectiveCamera&&!r.getRenderTarget()&&lake.visible&&r.shadowMap.autoUpdate,'main');
         mainScene=scene;mainCam=cam;main(mainOrder[0]);compare(scene);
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
   r.render=render;r.renderBufferDirect=draw;r.shadowMap.render=shadow;ctrl.active=true;ctrl.fine=true;
   [...keys,...watch].forEach(k=>{delete g[k]});
   if(u&&target)u.reflection.value=target.texture;
   for(const t of targets)if(t!==target)t.dispose();
 }
 if(error)throw Error(error);
 const after=w.read();
 check(phase===3&&after.f.serial===before.f.serial+1&&after.safe&&!r.getRenderTarget()&&lake.visible&&r.shadowMap.autoUpdate,'one frame');
 const results={},drift={},hashes=[];
 for(let j=1;j<sides.length;j++)for(const key of ['main','mirror']){
   const L=sides[j][key];
   try{L.audit=verifySource(sides[0][key],L)}
   catch(e){L.auditError=String(e.message);console.log('129 stream mismatch '+label+' '+j+' '+key+' '+e.message)}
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
 return {label,before,after,view,viewMirror,sides,results,drift,graph,mainOrder,mirrorOrder};
}
export async function run({page,cx,cy,save,metadata,opts}){
 const [paths='ABA',poses='spawn,yaw,east,walk']=opts;
 assert(/^A[ABC]+A$/.test(paths)&&paths.includes('B')&&paths.length<=5);
 const rows=[];
 const snap=async label=>{
   if(!poses.split(',').includes(label))return;
   const row=await page.evaluate(pair,{label,paths});
   rows.push(row);save(label,row);
   assert.deepEqual(row.after.size,metadata.size);assert.deepEqual(row.after.settings,metadata.init.state.settings);
   assert(row.after.f.pins&&!row.after.f.fallback&&row.after.f.solverCalls===row.after.f.steps);
   console.log('129 pixel',label,JSON.stringify(row.sides.map(s=>[s.calls,s.tri])),JSON.stringify(Object.values(row.results).map(p=>Object.values(p).map(d=>[d.count,d.max]))));
 };
 await snap('spawn');
 if(/yaw|east|back|west|ridge/.test(poses)){
   await page.mouse.move(cx,cy);await page.mouse.down({button:'right'});
   try{
     await page.mouse.move(cx+64,cy+3);await snap('yaw');
     await page.mouse.move(cx+294,cy);await snap('east');
     if(poses.includes('west')){await page.mouse.move(cx-256,cy);await snap('west')}
     if(poses.includes('ridge')){await page.mouse.move(cx+116,cy+78);await snap('ridge')}
     await page.mouse.move(cx,cy);await snap('back');
   }finally{await page.mouse.up({button:'right'})}
 }
 if(poses.includes('walk')){
   await page.keyboard.down('w');
   try{await snap('walk')}finally{await page.keyboard.up('w')}
 }
 save('paired',rows);
 assert(rows.every(d=>d.sides.slice(1).every(s=>s.main.audit&&s.mirror.audit)),'draw sequence audit');
 assert(rows.every(d=>d.graph.other===0&&(d.mainOrder[0]!==1||d.sides[1].main.stats.paired===1)),'world matrix audit');
 assert(rows.every(d=>d.mainOrder[0]!==1||d.sides.slice(1).every(s=>!s.main.audit.identicalCopies&&!s.mirror.audit.identicalCopies)),'live instance geometry identity');
}
