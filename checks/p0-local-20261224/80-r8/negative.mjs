// Disposable negative fixtures only. Vite transforms are absent in A/B timing.
import assert from 'node:assert/strict';
export function instrument(edit,block,kind){
 assert(['shadow','missing','resize','obstacle','identity'].includes(kind));
 const shadow=kind==='shadow',collision=kind==='obstacle',identity=kind==='identity';
 const changes=[
  [' const probe:RailProbe=(a,b)=>{',` const probe:RailProbe=(a,b)=>{
     if(role==="passenger")globalThis.rig80=physical;`],
  ['          if(result===true){evidence.',`          if(result===true){
             const check=physical.head(pose,side),log=globalThis.audit80;
             log.verified++;
             if(!check||check.bridged||check.name!==pose.edgeId||check.errorM>.0004||check.normalY<.99999||b-a<.3)log.errors++;
             if(check){log.maxError=Math.max(check.errorM,log.maxError);log.minNormal=Math.min(check.normalY,log.minNormal);}
             evidence.`],
  ['          const r=result?result.hit:physical.head(pose,side);',`          const r=result?result.hit:physical.head(pose,side);
           if(physical.tick===303)globalThis.audit80.atPoint++;
           if(physical.tick>=1170&&physical.tick<=1204)globalThis.audit80.after++;
           if(globalThis.audit80.changed)globalThis.audit80.legacy++;
           if(!r)globalThis.audit80.misses++;`],
 ];
 if(!shadow&&!collision){
   const op=kind==='missing'?`
          const col=[];
          for(const [h,t] of tags){
            if(t.id!==r.tag.id||t.group!=="steel")continue;
            const member=world.getCollider(h),p=member.translation();
            if(Math.hypot(p.x-r.p.x,p.z-r.p.z)<.0005)col.push(member);
          }
          log.removed=col.length;
          for(const c of col)world.removeCollider(c,false);`
    :identity?`
          tags.set(r.c.handle,{...r.tag});log.replaced=tags.get(r.c.handle)!==r.tag;`
    :`
          const h=r.c.halfExtents();r.c.setHalfExtents({...h,y:h.y+.055});log.raised=r.c.halfExtents().y-h.y;`;
   const key='       if(!r||f.edgeId!==r.tag.id||!unchanged(r))';
   changes.push([key,`       const log=globalThis.audit80;
       if(physical.tick===1045&&r?.owner===route&&!log.changed){
          log.changed=physical.tick;log.beforeCount=set.len();log.prior=log.verified;
          ${op}
          world.updateSceneQueries();log.afterCount=set.len();log.revoked=!live;
       }
`+key]);
 }
 if(collision){
   changes.push(['       const obstacle=world.intersectionWithShape(f.center,f.q,shape,undefined,undefined,undefined,undefined,external);',`
       const log=globalThis.audit80;
       let intrusion;
       if(physical.tick===1045&&!log.changed&&fixed){
         log.changed=physical.tick;log.prior=log.verified;log.beforeCount=world.colliders.len();
         const p=f.center;
         intrusion=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x,p.y,p.z));
         world.createCollider(R.ColliderDesc.ball(.17),intrusion);
         world.updateSceneQueries();
       }
       const obstacle=world.intersectionWithShape(f.center,f.q,shape,undefined,undefined,undefined,undefined,external);
       if(intrusion){
         log.realContact=obstacle?.parent()===intrusion&&intrusion.isDynamic();
         world.removeRigidBody(intrusion);world.updateSceneQueries();log.afterCount=world.colliders.len();
       }`]);
 }
 if(shadow){
   const near='       if(!(Math.abs(d)<width/2-.032))return false;';
   const hit='       // The nominal tread lies inside this measured cuboid.';
   changes.push([near,'       if(!(Math.abs(d)<width/2-.032)){const a=globalThis.audit80;a.seam=(a.seam??0)+1;return false;}']);
   changes.push([hit,'       globalThis.expected80=r.c;'+hit]);
   changes[1][1]=changes[1][1].replace('log.verified++;','log.verified++;if(!globalThis.expected80||globalThis.expected80!==globalThis.observed80)log.errors++;else log.sameCollider=(log.sameCollider??0)+1;globalThis.expected80=null;');
 }
 const plugin="      name: 'pinned-r8-world',";
 edit(plugin,plugin+`
      transform(source,id){
        ${shadow?`if(id.endsWith('/cartography/m02-transfer-native-fixture.ts')){
          const key='    const hit=ray(p);';assert.equal(source.split(key).length,2);
          return source.replace(key,key+'globalThis.observed80=hit?.collider;');
        }`:''}
        if(!id.endsWith('/cartography/m02-transfer-travel.ts'))return;
        for(const [a,b] of ${JSON.stringify(changes)}){assert.equal(source.split(a).length,2);source=source.replace(a,()=>b)}
        return source;
      },`);
 edit('  const state67=createHash',`  const audit80=report.safety80=globalThis.audit80={kind:"${kind}",changed:0,legacy:0,verified:0,errors:0,minNormal:1,maxError:0,atPoint:0,after:0,misses:0};
  const state67=createHash`);
 edit("        stepUntil('empty call',",`        tick(278,6);assert.equal(q().tick,303);
        const device=globalThis.rig80,point80=device.feedback('east');
        audit80.occupied=point80.occupied.length;audit80.refused=!device.request('east','store');
        assert(audit80.occupied===2&&audit80.refused&&device.points.east.stage==='dock'&&device.points.east.goal===0);
        assert(audit80.atPoint===348&&audit80.verified===0);
        stepUntil('empty call',`);
 if(!identity&&!shadow){
   block("    if(q.hold){","    assert(q.id===site.contract.",`    if(q.hold){
      assert.equal(q.hold,'seated-motion');assert.equal(q.phase,'hold');assert(!q.door&&q.lock&&q.seat.phase==='seated');
    }else assert.equal(q.travel.lastFault,null);
`);
   edit("    if(q.hold)assert(mode72==='brake'&&q.hold==='user-stop',q.hold);","    if(q.hold)assert(q.hold==='seated-motion',q.hold);");
   block('        tick(257);','        report.end72=',`        tick(61);assert(q().tick===1044&&q().v>.8&&q().lock);
        const prev=q();tick(1);const failed=q();
        Object.assign(audit80,{reason:failed.hold,blocker:failed.travel.lastFault,previous:prev.v,next:failed.v,
          distance:failed.s-prev.s,locked:failed.lock,door:failed.door});
        console.error("FAULT80",audit80);
        assert(failed.hold==="seated-motion"&&failed.travel.lastFault==="${collision?'unknown-physical-blocker':'unsupported-wheel'}");
        tick(1);assert(q().v===0&&q().s===failed.s&&q().lock&&!q().door);
        audit80.stopped=q().v;
`);
 }
 edit('  assert(report.end72);',`  assert(report.end72);assert.equal(audit80.errors,0);
  console.error('audit80',audit80);
  ${shadow?'assert(audit80.verified===14704&&audit80.sameCollider===14704&&audit80.seam>0&&audit80.after===5460&&audit80.misses===0);':
  'assert(audit80.changed===1045&&audit80.prior===audit80.verified);'+
  (collision?'assert(audit80.realContact&&audit80.afterCount===audit80.beforeCount);':
  'assert(audit80.legacy>0&&audit80.revoked);'+
  (identity?'assert(audit80.replaced&&audit80.beforeCount===audit80.afterCount&&audit80.misses===0);':
  kind==='missing'?'assert(audit80.removed===3&&audit80.beforeCount-audit80.afterCount===3&&audit80.misses>0);':
  'assert(audit80.raised>.054&&audit80.beforeCount===audit80.afterCount&&audit80.misses>0);'))}`);
}

