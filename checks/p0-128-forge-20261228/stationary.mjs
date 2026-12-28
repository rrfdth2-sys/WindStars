// Called synchronously after the real seams and before any cap may be released.
// Read only. No extra body, controller, solver or mutation in the test world.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
export function survey({R,T,p,world:w,objects,roots,closed,routeTrack,measured,railFrame,readbacks,witnessReturningWheels},write){
 assert.equal(p.sha,'33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868');
 assert(p.welded&&!p.traffic&&readbacks.length===29&&readbacks.every(e=>e.proved&&e.negativeWhenMissingMate));
 assert(closed.length===22&&new Set(closed).size===22);
 const sha=rows=>createHash('sha256').update(JSON.stringify(rows)).digest('hex');
 const draw=createHash('sha256'),visible=new Set(),exact=new Set([...closed,...p.compiled.flatMap(s=>s.heads)]);
 for(const end of [p.compiled[0],p.compiled.at(-1)])for(const member of end.groups.flat())exact.add(member.id);
 for(const root of roots){
   assert(root.visible&&root.name==='m02.return-heavy-sample');
   for(const m of root.children){
     assert(m.isMesh&&m.visible&&m.receiveShadow&&m.material.isMeshLambertMaterial&&!visible.has(m.name));
     visible.add(m.name);
     draw.update(JSON.stringify([m.name,m.matrix.elements,m.material.color.toArray(),m.material.side,m.castShadow,m.receiveShadow,m.frustumCulled]));
     for(const a of [m.geometry.index,m.geometry.attributes.position,m.geometry.attributes.normal])draw.update(a.array);
   }
 }
 assert.equal(visible.size,6439);
 const faces=[],separate=[],solids=new Set(),hist={};
 for(const [name,c]of objects){
   assert(c.isValid()&&c.isEnabled()&&!c.isSensor()&&!c.parent()&&c.shapeType()===R.ShapeType.TriMesh);
   assert(w.getCollider(c.handle)===c&&!solids.has(c.handle));solids.add(c.handle);
   const v=c.vertices(),i=c.indices(),q=c.rotation(),d=c.translation(),o=[d.x,d.y,d.z];
   assert(!q.x&&!q.y&&!q.z&&Math.abs(q.w)===1);
   if(exact.has(name))separate.push([name,o,sha(v),sha(i)]);
   const vertex=j=>[0,1,2].map(k=>Math.fround(v[3*j+k]+o[k]));
   if(name.startsWith('m02.civil.')){
     const n=i.length/36;
     assert(Number.isInteger(n)&&n>=2&&n<=16&&v.length===n*24);
     hist[n]=(hist[n]??0)+1;
   }else assert(visible.has(name));
   for(let z=0;z<i.length;z+=3)faces.push(JSON.stringify([...vertex(i[z]),...vertex(i[z+1]),...vertex(i[z+2])]));
 }
 assert.equal(separate.length,exact.size);
 for(const c of routeTrack)assert(solids.has(c.handle));
 assert.equal(faces.length,79908);
 const plane=new T.Vector3(0,1,0),down=new T.Vector3(0,-1,0),rot={x:0,y:0,z:0,w:1};
 const capsule=new R.Capsule(.56,.30);
 const hits=[],wheels=[],bad=[],stride=.12;
 let valid=0,sampled=0,peak=0;
 const n=Math.ceil(p.metres/.02);
 for(let i=0;i<=n;i++){
   const x=p.metres*i/n,t=witnessReturningWheels(x);
   wheels.push([t.ready,t.samples,t.maxM]);
   if(!t.ready)bad.push([i,t.samples,t.maxM]);
   sampled+=t.samples;if(t.ready)valid++;
   peak=Math.max(peak,t.maxM);
 }
 // At regular distances try a real player-sized native capsule at seven
 // offsets. Keep the original structure exclusion filter on both runs.
 const k=Math.ceil(p.metres/stride);
 for(let i=0;i<k;i++){
   const f=railFrame(measured.at((i+.5)*p.metres/k));
   for(const off of [-1,-.53,-.27,0,.27,.53,1]){
     const a=f.p.clone().addScaledVector(f.right,off).addScaledVector(plane,1.35);
     const hit=w.castShape(a,rot,down,capsule,0,1.25,true,undefined,undefined,undefined,undefined,c=>solids.has(c.handle));
     hits.push(hit?[hit.time_of_impact,hit.normal1.y,off]:null);
   }
 }
 const summary={sha:p.sha,len:p.metres,visual:draw.digest('hex'),meshes:visible.size,sections:p.compiled.length,
   caps:closed.length,heads:routeTrack.size,protected:exact.size,protectedHash:sha(separate),seams:readbacks.length,
   objects:objects.size,triangleHash:sha(faces.sort()),faces:faces.length,hist,stations:n+1,valid,sampled,peak,wheels:sha(wheels),
   rejects:bad.length,firstReject:bad[0]??null,footCount:hits.length,empty:hits.filter(x=>!x).length,footHash:sha(hits)};
 write('civil.local.json',{summary,hits,bad});
}
