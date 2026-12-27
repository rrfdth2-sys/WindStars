  // Change fixtures solely inside a throwaway world after several proved negatives.
  tick(108,6);
  const group=(k,n=1)=>{label105=k;tick(n,6);return log105.at(-1)};
  const center=z=>{const cells=scope.sections83.filter(s=>s.zone===z).flatMap(s=>s.list);return cells[cells.length>>1].p};
  const a116=center('platform'),far116={x:a116.x,y:a116.y+100,z:a116.z};
  const nearby116={x:a116.x,y:a116.y+3,z:a116.z};
  const knownClear=(k,n=3)=>{const row=group(k,n);assert(!row.h.obstacle.platform,k);return row};
  const hit=(k,z='platform')=>{const row=group(k);assert(row.h.obstacle[z],k);return row};
  const raw=w.colliders.raw,proto=Object.getPrototypeOf(raw);
  // Additional dynamic changes use a real existing prop. Its native motion,
  // including steps with no subsequent writes, is tested inside the margin.
  const prop116=phys.props.find(q=>q.body.collider(0).shapeType()===R.ShapeType.Ball).body;
  const p0=prop116.translation(),v0=prop116.linvel(),q0=prop116.rotation(),u0=prop116.angvel();
  function shift116(p,v){
    prop116.setTranslation(p,true);prop116.setLinvel(v,true);
    w.propagateModifiedBodyPositionsToColliders();w.updateSceneQueries();
  }
  const zero116={x:0,y:0,z:0};
  shift116({x:a116.x,y:a116.y+10,z:a116.z},zero116);
  knownClear('dynamic-approach',4);
  shift116(a116,zero116);hit('dynamic-contact');
  prop116.setRotation(q0,true);prop116.setAngvel(u0,true);shift116(p0,v0);
  knownClear('dynamic-exit');
  const qty=w.colliders.len(),foreign=w.createCollider(R.ColliderDesc.ball(.08).setTranslation(far116.x,far116.y,far116.z));
  knownClear('registered');
  for(const z of ['platform','west','east','shaft','surface','passenger-store','mine-store']){
    foreign.setTranslation(center(z));hit('entered-'+z,z);
    assert.equal(w.colliders.len(),qty+1);
    foreign.setTranslation(far116);knownClear('exited-'+z);
  }
  foreign.setTranslation(nearby116);knownClear('static-approach');
  foreign.setTranslation(far116);knownClear('static-reset');
  // Direct prototype invocation skips an instance method, but must not skip
  // the mutation witness. Rebuild the real index on both sides for this case.
  proto.coSetTranslation.call(raw,foreign.handle,a116.x,a116.y,a116.z);w.updateSceneQueries();hit('prototype-entry');
  foreign.setTranslation(far116);knownClear('prototype-reset');
  const oldHandle=foreign.handle;
  w.removeCollider(foreign,true);const replacement=intrude105();assert.notEqual(oldHandle,replacement.handle);
  assert.equal(w.colliders.len(),qty+1);hit('same-count-swap');
  replacement.setSensor(true);knownClear('sensor-on');
  replacement.setSensor(false);hit('sensor-off');
  replacement.setEnabled(false);knownClear('disabled');
  replacement.setEnabled(true);hit('enabled');
  replacement.setTranslation(nearby116);knownClear('small');
  replacement.setHalfExtents({x:.3,y:3.2,z:.3});hit('resize');
  replacement.setRotation({x:0,y:0,z:Math.SQRT1_2,w:Math.SQRT1_2});knownClear('rotate');
  replacement.setTranslation(far116);knownClear('size-restored');
  replacement.setCollisionGroups(0x00010001);knownClear('filter-change');
  replacement.setCollisionGroups(0xffffffff);knownClear('filter-reset');
  w.removeCollider(replacement,true);knownClear('deleted');
  const tag=native.physical.get(native.travel.passenger.c[0].handle);
  const origGroup=tag.group;tag.group='intrusion';
  hit('owner-in-place','surface');tag.group=origGroup;knownClear('owner-reset');
  const ownKey=native.travel.mine.c[0].handle,prev=native.physical.get(ownKey);
  native.physical.set(ownKey,{...prev,group:'intrusion'});hit('owner-replace','mine-store');
  native.physical.set(ownKey,prev);knownClear('owner-revert');
  const initialPhysical=native.physical;native.physical=new Map(initialPhysical);
  knownClear('map-reference',2);native.physical=initialPhysical;knownClear('map-restored');
  const oldRow=scope.positions[143];
  scope.positions[143]={...oldRow,p:[...oldRow.p]};scope.positions[143].p[1]+=3;
  knownClear('sample-moved',2);scope.positions[143]=oldRow;knownClear('sample-restored');
  // These are synthetic observer failures. Never claim an actual lift journey.
  assert.equal(globalThis.__lifts116.length,2);
  for(const [i,ctl] of globalThis.__lifts116.entries()){
    const view=ctl.view;
    ctl.view=()=>({...view(),phase:'transfer',v:.05,dy:.05/60});knownClear('lift-active-'+i,2);
    ctl.view=()=>({...view(),phase:'fault'});knownClear('lift-fault-'+i,2);
    ctl.view=view;knownClear('lift-reset-'+i);
  }
  for(const side of ['store','through']){
    assert(scope.native.request('east',side));const row=group('point-'+side);
    assert(row.h.points.east.moving);
    until('physical point '+side,()=>{const x=log105.at(-1).h.points.east;return x.set===side&&!x.moving&&x.pin===side&&x.runningHeadProved},150,6);
    group('held-'+side,4);
  }
  const pin116=scope.native.points.east.pin;pin116.setEnabled(false);
  assert(!group('pin-fault').h.points.east.valid);
  pin116.setEnabled(true);group('pin-restored',2);
  const car116=scope.native.travel.mine.c[0];car116.setEnabled(false);
  assert.equal(group('car-fault').cmd.kind,'brake-both');
  car116.setEnabled(true);group('car-returned',2);
