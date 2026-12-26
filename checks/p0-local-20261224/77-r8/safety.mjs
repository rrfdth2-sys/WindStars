// Disposable native runs only. No production code is instrumented during ABBA.
import assert from 'node:assert/strict';
export function safety(code,arm,lane){
 const edit=(a,b)=>{assert.equal(code.split(a).length,2,a);code=code.replace(a,()=>b)};
 const which=JSON.stringify(lane);
 edit("      name: 'pinned-r8-world',",`      name: 'pinned-r8-world',
      transform(s,id){
       if(id.endsWith('/cartography/m02-coach-service.local.ts'))return s.replace('const {phys,game,canvas}=host','globalThis.__site77={rig,site,R,drives,desk};const {phys,game,canvas}=host');
       if(id.endsWith('/cartography/m02-transfer-native-fixture.ts'))return s.replace('     points[id]!.update(h,','     globalThis.test77?.point(tick+1,id,blocks.map(x=>physical.get(x.handle).id));points[id]!.update(h,');
       if(id.endsWith('/cartography/m02-transfer-desk.ts'))return s.replace('   const owners={passenger:body("passenger",points),mine:body("mine",points)};', '   const owners={passenger:body("passenger",points),mine:body("mine",points)};globalThis.test77?.desk(tick,owners);');
      },`);
 edit('  const watch=q=>{',`  const testMode=${which},candidate=${arm==='B'},vhash=createHash('sha256'),dhash=createHash('sha256'),occHash=createHash('sha256');
  const check=report.check77={testMode,hiddenSteps:0,frames:0,desk:0,east:0,wells:0,peakM:0,wakeM:0,first:0,last:0,minPlayerM:100,minMineM:100,firstEast:0};
  globalThis.test77={
    point(t,k,ids){
      if(!globalThis.__site77)return;
      if(k==='east'&&ids.length){check.firstEast||=t;check.east++}
      if(k==='west')assert.equal(ids.length,0);
      occHash.update(JSON.stringify([t,k,ids]));
    },
    desk(t,owners){if(globalThis.__site77){check.desk++;dhash.update(JSON.stringify([t,owners]));}}
  };
  let wasHidden=false,prevBody;
  const watch=q=>{
    const {rig,R}=globalThis.__site77,v=rig.travel.passenger,node=rig.passengerVisual.root;
    const logical=v.shell.map(m=>m.position.clone()),hidden=q.path77===true;
    assert(v.group.every((b,i)=>b.isEnabled()===!hidden&&v.c[i].isEnabled()===!hidden));
    if(hidden){
      assert(candidate&&q.phase==='calling'&&q.s<=.44&&q.v<.85&&q.seat.phase==='walk'&&!q.lock&&q.deck&&q.point==='through');
      check.hiddenSteps++;check.first||=q.tick;check.last=q.tick;
      check.minPlayerM=Math.min(check.minPlayerM,...logical.map(p=>p.distanceTo(phys.capsule.translation())));
      check.minMineM=Math.min(check.minMineM,...logical.map(p=>p.distanceTo(rig.travel.mine.c[0].translation())));
      assert(check.minPlayerM>12);
    }
    if(!hidden){
      for(let i=0;i<2;i++){
        const hull=v.c[i],d=logical[i].distanceTo(hull.translation());assert(d<.0001);
        if(wasHidden){
          check.wake=q.tick;check.wakeM=Math.max(check.wakeM,d);
          const hit=w.intersectionWithShape(logical[i],v.shell[i].quaternion,new R.Ball(.03),undefined,undefined,undefined,undefined,x=>x===hull);
          assert.equal(hit,hull);check.wells++;
        }
      }
    }
    if(prevBody)for(let i=0;i<2;i++){const d=prevBody[i].distanceTo(logical[i]);assert(d<.07);check.peakM=Math.max(check.peakM,d)}
    const matrices=[];node.traverse(o=>{assert(o.matrixWorld.elements.every(Number.isFinite));matrices.push(o.matrixWorld.elements)});
    assert(node.visible&&matrices.length>50);check.nodes=matrices.length;
    vhash.update(JSON.stringify([q.tick,q.s,q.v,q.permitted,q.phase,q.point,q.travel.headChecks,q.travel.shapeChecks,matrices]));
    check.frames++;wasHidden=hidden;prevBody=logical;`);
 const h=code.indexOf("    if(q.hold){"),end=code.indexOf("    if(q.door)assert",h);assert(h>0&&end>h);
 edit(code.slice(h,end),`    assert(q.id===site.contract.vehicles.passenger&&q.tick===report.ticks);
    if(!handles){handles=q.handles;mine=q.mine}
    assert.deepEqual(q.handles,handles);assert.deepEqual(q.mine,mine);
    if(q.hold)assert(q.phase==='hold'&&!q.door&&!q.lock&&q.seat.phase==='walk'&&q.s===prior.s);
    else assert.equal(q.travel.lastFault,null);
`);
 const a=code.indexOf("        stepUntil('empty call'"),b=code.indexOf("      }\n    }\n  }\n  report.state67=",a);assert(a>0&&b>a);
 edit(code.slice(a,b),`        const {rig:fixture77,site:hub,R,drives}=globalThis.__site77;
        const rt=fixture77.travel.passenger;
        tick(45,6);const before=q();
        assert(before.tick===70&&before.v>.3&&before.phase==='calling'&&!!before.path77===candidate);
        if(testMode==='point'){
          tick(233,6);assert(q().tick===303);
          const k=fixture77.feedback('east');assert.equal(k.occupied.length,2);assert.equal(fixture77.request('east','store'),false);
          assert(fixture77.points.east.stage==='dock'&&fixture77.points.east.goal===0);check.both=k.occupied.length;check.throwRefused=true;
          tick(110,6);assert(!q().hold&&q().point==='through');if(candidate)assert(check.firstEast>check.wake&&check.wells===2);
        }else{
          if(testMode==='hazard'||testMode==='unknown'){
            const p=new V(...hub.lanes.surface.lane.at(testMode==='hazard'?2.5:14).position);
            p.y+=testMode==='hazard'?1.03:8;
            const c=w.createCollider(R.ColliderDesc.cuboid(.09,.08,.09).setTranslation(p.x,p.y,p.z));
            w.updateSceneQueries();assert(!fixture77.physical.has(c.handle)&&c.isEnabled()&&!c.isSensor());
            check.extra=w.colliders.len();assert.equal(check.extra,21794);
          }else if(testMode==='stop'){click('stop');assert(rt.c.every(c=>c.isEnabled()));}
          else if(testMode==='near'){
            // Pending controller target only. The real controller supplies the actual next position.
            const next=phys.body.nextTranslation(),at=rt.shell[0].position;
            const towards=new V().copy(next).lerp(at,.24);check.pending=at.distanceTo(towards);assert(check.pending<12);
            phys.body.setNextKinematicTranslation(towards);
          }else if(testMode==='pin')fixture77.points.east.pin.setEnabled(false);
          else if(testMode==='fault'){
            const front=rt.c[0],h=front.halfExtents();
            front.setHalfExtents({...h,x:h.x+.01});assert.equal(p0().active,7784);front.setHalfExtents(h);
          }
          tick(1);const after=q();assert(rt.c.every(c=>c.isEnabled())&&!after.path77);
          check.before=before.v;check.next=after.v;check.delta=after.s-before.s;check.grant=after.permitted-before.permitted;check.hold=after.hold;
          console.error("CHECK77",testMode,JSON.stringify(check));
          if(['hazard','stop','pin'].includes(testMode)){
            const reason={hazard:'route-blocked-or-storage-full',stop:'user-stop',pin:'moving-or-occupied-unproved-point'}[testMode];
            assert.equal(after.hold,reason);assert.equal(after.s,before.s);assert.equal(check.grant,0);
            tick(10);assert(q().v===0&&q().s===before.s&&!q().door&&button('deploy').disabled&&q().hold===reason);
          }else{assert(!after.hold&&after.v>0);tick(10);assert(!q().path77&&q().s>before.s&&!q().hold)}
          if(candidate)assert(check.wells===2&&check.wake===71);
        }
        check.matrices=vhash.digest('hex');check.owners=dhash.digest('hex');check.occupation=occHash.digest('hex');
        report.end72={legacy:keysOK(),phase:q().phase,lock:q().lock,door:q().door,hold:q().hold,ground:q().ground,active:p0().active,
          fallback:p0().fallback,buffer:canvas.__p0SealedRead().buffers,v:q().v,s:q().s,heads:q().travel.headChecks,shapes:q().travel.shapeChecks};
        assert.equal(report.end72.legacy,8);console.error("SUCCESS77",JSON.stringify(check));
`);
 return code;
}
