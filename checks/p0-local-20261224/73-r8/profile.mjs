function attachProbe(w,report,canvas){
 const stats={},hits=new Map(); let generation=0,query='';
 const raw=w.colliders.raw, bs=w.bodies.raw;
 const stage=()=>report.ticks+1;
 const watch=()=>[708,800,965,1090,1200,1352,1658,1711,1800,1860,1903].includes(stage());
 function stack(){
  return new Error().stack.split('\n').filter(x=>x.includes('/src/')).map(x=>x.split(' at ')[1].replace(/[^ (]*\/src\//g,'')).slice(0,4).join(' <- ');
 }
 for(const [owner,names] of [[raw,['createCollider','remove','coSetShape','coSetEnabled','coSetTranslation','coSetRotation','coSetHalfExtents','coSetTranslationWrtParent','coSetRotationWrtParent']],[bs,['rbSetTranslation','rbSetEnabled','rbSetRotation','rbSetBodyType','rbSetNextKinematicTranslation','rbSetNextKinematicRotation']],[w.physicsPipeline,['step']]]){
   for(const k of names){
    const orig=owner[k];if(!orig)continue;
    owner[k]=function(...a){
      if(watch()&&!query){(stats[stage()]??={})['write:'+k]=((stats[stage()]??={})['write:'+k]??0)+1;generation++}
      return orig.apply(this,a)
    };
   }
 }
 const qp=w.queryPipeline;
 for(const k of ['update','castRayAndGetNormal','castRay','castShape','intersectionWithShape','intersectionsWithShape','collidersWithAabbIntersectingAabb']){
  const prev=qp[k];
  qp[k]=function(...a){
   if(!watch())return prev.apply(this,a);
   const frame=stats[stage()]??={}, old=query;
   const caller=stack(),key=k+' '+caller;
   const row=frame[key]??={n:0,h:0,rep:0,ms:0,trees:0,names:[],variants:0};
   if(k==='update'){
    row.names.push(query||'standalone');
   }
   else query=key;
   let sig='';
   if(['intersectionWithShape','castRayAndGetNormal','castRay','castShape'].includes(k)){
      sig=JSON.stringify([stage(),generation,key,...a.slice(2,5)]);
      if(hits.has(sig))row.rep++;
   }
   const before=canvas.__p0SealedRead().fullIndexes;
   const at=performance.now(),r=prev.apply(this,a);
   row.ms+=performance.now()-at;row.n++;row.trees+=canvas.__p0SealedRead().fullIndexes-before;
   if(r){row.h++;if(row.names.length<3)row.names.push(r.handle??r.collider?.handle)}
   if(sig){const v=JSON.stringify([r?.handle??r?.collider?.handle,r?.normal,r?.timeOfImpact]);if(hits.has(sig)&&hits.get(sig)!==v)row.variants++;hits.set(sig,v)}
   query=old;return r;
  }
 }
 globalThis.__inspect73=()=>{if(watch())console.error('PROFILE',stage(),JSON.stringify(stats[stage()]))};
 report.probe73=stats;
}
export {attachProbe};
