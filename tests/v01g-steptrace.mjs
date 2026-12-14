import R from "@dimforge/rapier3d-compat";
export function attachFoottrace(debug,homes,trace) {
 const {phys,p}=debug;
 const {world:w,controller:k}=phys;
 const homesList=homes.map(({probe,plot})=>({probe,id:plot.id}));
 const target=homesList.find(x=>x.id==="cw-loft").probe;
 const refs = new Map();
 for (const {probe,id} of homesList)
   probe.colliders.forEach((c,i)=>refs.set(c.handle,id+":"+(probe.anchors.collision_boxes[i]?.tag??("extra."+i))));
 const name=c=>c?(refs.get(c.handle)??("other:"+c.shapeType()))+"#"+String(c.handle):null;
 const vec=p=>[p.x,p.y,p.z];
 const foot=()=>{const q=w.castRay(new R.Ray(p.clone().set(p.x,p.y+.62,p.z),{x:0,y:-1,z:0}),1.3,true,undefined,undefined,phys.capsule);
   return {which:name(q?.collider),sy:q?p.y+.62-q.timeOfImpact:null};}
 const history=[];
 trace.floor={rows:[],targets:target.colliders.map(c=>({name:name(c),t:vec(c.translation()),q:c.rotation(),e:vec(c.halfExtents())})),anomalies:[]};
 const move=phys.move.bind(phys);
 phys.move=(pos,v,...args)=>{
   const before=pos.clone(),request=vec(v),phase=target.state().phase,info=pos.x>=323.5&&pos.x<=328?foot():null,r=move(pos,v,...args);
   if(pos.x<323.5||pos.x>328||pos.z<103||pos.z>109)return r;
   const floor=target.entry.y,rel=target.toLocal(pos),hit=foot();
   const contacts=[];
   for(let n=0;n<k.numComputedCollisions();n++){const h=k.computedCollision(n);
     if(h)contacts.push({id:name(h.collider),normal:vec(h.normal1),point:vec(h.witness1),distance:h.toi});}
   const o={i:trace.steps+1,phase,info,a:vec(before),p:vec(pos),local:vec(rel),req:request,moved:vec(r),grounded:phys.grounded,dy:rel.y-floor,...hit,contacts};
   const prior=trace.floor.rows.at(-1),extreme=rel.z<target.entry.z-.4&&Math.abs(rel.y-floor)>.04;
   if(!prior||Math.abs(prior.dy-o.dy)>.003||prior.which!==o.which||o.i-prior.i>1000)trace.floor.rows.push(o);
   if(extreme&&trace.floor.anomalies.length===0){
     trace.floor.anomalies.push(...history,o);
     trace.floor.assertions=target.colliders.map(c=>[name(c),w.getCollider(c.handle)===c]);
     const solid=target.colliders[0];
     trace.floor.plinth={basis:solid.rotation(),centre:solid.translation(),size:solid.halfExtents(),range:solid.contactCollider(phys.capsule,.2)};
   }else if(trace.floor.anomalies.length>0&&trace.floor.anomalies.length<26)trace.floor.anomalies.push(o);
   history.push(o);if(history.length>12)history.shift();
   return r;
 };
}
