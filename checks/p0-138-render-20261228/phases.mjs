// External observer only. Never replace game modules, touch time or wrap GL commands.
export function install(side){
 const w=window.__probe138,r=w.r,info=r.info.render;
 const detailed=side==='detail',control=side==='control',objects=new WeakMap();
 let previousMap=null,previousMatrix=null,objectId=0;
 const state=o=>{
   let s=objects.get(o);
   if(!s){
     const kind=o.isSkinnedMesh?'skinned':o.isInstancedMesh?'instance':
       o.geometry.type==='BoxGeometry'?'box':o.geometry.index?'indexed':
       o.geometry.attributes.color?'color':'plain';
     s={kind,id:++objectId,last:0,world:null};objects.set(o,s);
   }
   return s;
 };
 w.begin138=()=>{
   const base=r.render,sm=r.shadowMap;
   w.frames=[];
   let seq=0,t=null,world=null;
   const mark=name=>performance.mark('render138.'+seq+'.'+name);
   const count=()=>[info.calls,info.triangles];
   const diff=a=>[info.calls-a[0],info.triangles-a[1]];
   function observe(scene,cam,lane,call){
     const list=r.renderLists.get(scene,0),original=scene.updateMatrixWorld;
     const {init,finish,sort}=list,shadow=sm.render;
     const m=x=>mark(lane+'.'+x);
     const row=t[lane+'Data']={};
     scene.updateMatrixWorld=function(...a){
       m('matrix');try{return original.apply(this,a)}finally{m('matEnd')}
     };
     list.init=function(...a){
       const result=init.apply(this,a);m('project');return result
     };
     list.finish=function(...a){m('projectEnd');return finish.apply(this,a)};
     list.sort=function(...a){
       m('sort');try{return sort.apply(this,a)}finally{m('sortEnd')}
     };
     sm.render=function(lights,...rest){
       const n=count(),direct=r.renderBufferDirect;
       row.list=[list.opaque.length,list.transmissive.length,list.transparent.length];
       row.flags=[sm.enabled,sm.autoUpdate,sm.needsUpdate,sm.type,lights.length];
       const light=lights[0]?.shadow;
       if(light)row.flags.push(light.autoUpdate,light.needsUpdate);
       if(detailed&&lane==='main'){
         const records=t.details=[],sampled=new Set(),pairs=new Map();
         let large=0;
         // Only during shadowMap.render. Sparse marks bracket groups of 64, plus
         // wall timestamps around each Three-level submission. No GL/driver queries.
         r.renderBufferDirect=function(c,s,g,mat,o,group){
           const i=records.length,obj=state(o),prior=obj.last;
           if(!(i%64))m('batch'+i);
           const moved=prior===seq-1&&obj.world!==null&&!o.matrixWorld.equals(obj.world);
           if(prior!==seq){
             if(!obj.world)obj.world=o.matrixWorld.clone();else obj.world.copy(o.matrixWorld);
             obj.last=seq;
           }
           const bones=o.skeleton?.boneMatrices;
           let posed=null;
           if(bones){
             if(prior===seq-1&&obj.bones)posed=bones.some((x,j)=>x!==obj.bones[j]);
             if(!obj.bones)obj.bones=bones.slice();else obj.bones.set(bones);
           }
           const stamp=!sampled.has(obj.kind)||((g.index?.count??g.attributes.position.count)>=90000&&large++<8);
           const seen=pairs.get(o)??new Set(),repeat=seen.has(group);
           seen.add(group);pairs.set(o,seen);
           if(stamp){sampled.add(obj.kind);m('draw'+i)}
           const calls=info.calls,tri=info.triangles;
           const start=performance.now();
           try{return direct.call(this,c,s,g,mat,o,group)}
           finally{
             const end=performance.now();if(stamp)m('done'+i);
             records.push([obj.id,obj.kind,info.calls-calls,info.triangles-tri,
               start,end,!!moved,prior===seq-1,mat.isMeshDepthMaterial===true,!!group,repeat,posed,stamp]);
           }
         };
       }
       row.epoch=m('shadow').startTime;
       try{return shadow.call(this,lights,...rest)}
       finally{
         m('shadowEnd');
         if(detailed&&lane==='main')r.renderBufferDirect=direct;
         row.work=diff(n);
         if(lane==='main'){
           t.shadow=row.work;
           if(light){
             row.map=[light.map?.width,light.map?.height,light.map===previousMap];
             row.lightMoved=previousMatrix===null?null:!light.matrix.equals(previousMatrix);
             previousMap=light.map;previousMatrix=light.matrix.clone();
           }
         }
       }
     };
     try{return call()}
     finally{
       scene.updateMatrixWorld=original;list.init=init;list.finish=finish;list.sort=sort;sm.render=shadow;
     }
   }
   r.render=function(scene,cam,...rest){
     const target=r.getRenderTarget();
     const lane=cam.isOrthographicCamera?'grade':target?'mirror':'main';
     if(lane==='mirror'){
       if(t)throw Error('unexpected recursion');
       world=scene;t={seq:++seq,order:[],target:[target.width,target.height]};
     }
     if(!t)return base.call(this,scene,cam,...rest);
     mark(lane+'.start');
     t.order.push(lane);
     if(lane==='main'){
       t.sameWorld=world===scene;t.yaw=cam.rotation.y;t.pitch=cam.rotation.x;
     }
     const before=count();
     const call=()=>base.call(this,scene,cam,...rest);
     try{
       if(control||lane==='grade')return call();
       return observe(scene,cam,lane,call);
     }finally{
       mark(lane+'.end');
       t[lane]=diff(before);
       if(lane==='grade'){w.frames.push(t);t=null}
     }
   };
   return {side,sort:r.sortObjects,xr:r.xr.enabled,autoReset:r.info.autoReset};
 };
}
