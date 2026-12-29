// Baseline only. Read after the original Three draw, without a scene edit.
import assert from 'node:assert/strict';
export async function run({page,cx,cy,save}){
 await page.evaluate(()=>{
   const w=window.__p132Four,r=w.r,sm=r.shadowMap,render=r.render,direct=r.renderBufferDirect,shadow=sm.render;
   const info=r.info.render,target='m02.return.foothill.s43.turnout';
   let capture=false,t,root,active='',index,models=new Map(),geos=new Map(),ord=0;
   function key(map,v){if(!map.has(v))map.set(v,map.size);return map.get(v)}
   function groups(o){
     let h=o;
     while(h.parent?.parent)h=h.parent;
     if(h.name===target)return 's43';
     if(h.name==='m02.ridge-tide'||h.name==='m02.lift-field.manual')return 'lift';
     if(h.name==='m02.ridge-tide.exchange.physical-lab')return 'yard';
     if(o.name.startsWith('cc0/'))return 'CC0';
     if(o.name.startsWith('p0-59/'))return 'p059';
     return o.isInstancedMesh?'instance':o.isSprite?'sprite':o.geometry?.type==='BoxGeometry'?'otherBox':'other';
   }
   function survey(o){
     return o.children.map(q=>({material:key(models,q.material),geometry:key(geos,q.geometry),
       ordinary:q.type==='Mesh'&&!q.isInstancedMesh&&q.geometry?.type==='BoxGeometry'&&q.material?.isMeshLambertMaterial===true,
       host:q.parent===o&&q.children.length===0,front:q.material.side===0&&!q.material.transparent&&q.material.opacity===1&&!q.material.wireframe,
       depth:q.material.depthTest&&q.material.depthWrite,caster:q.castShadow,receiver:q.receiveShadow,visible:q.visible,
       layer:q.layers.mask,order:q.renderOrder,culled:q.frustumCulled,local:q.matrix.elements.slice(),world:q.matrixWorld.elements.slice()}))
   }
   w.snap=x=>new Promise((res,rej)=>{
     if(capture)return rej(Error('busy'));
     capture=true;t={x,lanes:{},order:[]};ord=0;
     const next=()=>{
       if(t.order.length===0){requestAnimationFrame(next);return}
       capture=false;
       if(t.order.join(',')!=='mirror,main,grade')return rej(Error('pass mismatch '+t.order));
       t.state=w.read();t.objects=survey(root);t.parent=root.matrixWorld.elements;
       res(t);
     };
     requestAnimationFrame(next);
   });
   r.render=function(sc,cam){
     if(!capture)return render.apply(this,arguments);
     const n=cam.isPerspectiveCamera?(r.getRenderTarget()?'mirror':'main'):'grade';
     if(n==='mirror'){
       root=sc.children.find(o=>o.name===target);
       if(!root)throw Error('absent target');
       index=new Map(root.children.map((o,i)=>[o,i]));
     }
     t.order.push(n);const d=info.calls,k=info.triangles;
     const lane=t.lanes[n]={groups:{},rows:[],calls:0,tri:0};
     active=n;const result=render.apply(this,arguments);active='';
     if(cam.isPerspectiveCamera)lane.pv=cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse).elements;
     lane.calls=info.calls-d-(n==='main'?t.lanes.shadow.calls:0);
     lane.tri=info.triangles-k-(n==='main'?t.lanes.shadow.tri:0);
     return result;
   };
   sm.render=function(){
      if(!capture||active!=='main')return shadow.apply(this,arguments);
      const d=info.calls,k=info.triangles,l=t.lanes.shadow={groups:{},rows:[]};
      active='shadow';const a=shadow.apply(this,arguments);
      active='main';l.calls=info.calls-d;l.tri=info.triangles-k;return a;
   };
   r.renderBufferDirect=function(cam,sc,geo,mat,o){
     if(!capture||!active)return direct.apply(this,arguments);
     const d=info.calls,k=info.triangles;
     const result=direct.apply(this,arguments),dc=info.calls-d,dt=info.triangles-k;
     if(dc){
       const l=t.lanes[active],group=groups(o),a=l.groups[group]??=[0,0];a[0]+=dc;a[1]+=dt;
       if(group==='s43')l.rows.push([index.get(o),key(models,mat),key(geos,geo),ord,dc,dt]);
       ord+=dc;
     }
     return result;
   };
   w.stop=()=>{r.render=render;r.renderBufferDirect=direct;sm.render=shadow};
 });
 const sample=async x=>{
   const d=await page.evaluate(x=>window.__p132Four.snap(x),x);
   save('sample'+x,d);
   const f=d.state.f;
   assert(f.pins&&d.state.safe&&!f.fallback&&f.solverCalls===f.steps);
   assert.equal(f.draw,Object.values(d.lanes).reduce((s,l)=>s+l.calls,0));
   assert.equal(f.tri,Object.values(d.lanes).reduce((s,l)=>s+l.tri,0));
   console.log('Four stock',x,f.serial,f.draw,f.tri,d.objects.length,d.lanes.mirror.rows.length,d.lanes.main.rows.length,d.lanes.shadow.rows.length);
 };
 try{
    await sample(0);
    await page.mouse.move(cx,cy);await page.mouse.down({button:'right'});
    try{for(const x of [147,196,245,294]){await page.mouse.move(cx+x,cy);await sample(x)}}
    finally{await page.mouse.up({button:'right'})}
 }finally{await page.evaluate(()=>window.__p132Four.stop())}
}
