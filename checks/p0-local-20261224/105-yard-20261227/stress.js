  // Real stationary and moving foreign solids. The native collider count
  // remains constant across an entry, a replacement and a resized object.
  label105='outside';const rows105=scope.sections83.flatMap(x=>x.list.map(row=>({...row,zone:x.zone})));
  const selected105=rows105.find(x=>x.zone==='platform'),p105=selected105.p;
  const sky105={x:p105.x,y:p105.y+88,z:p105.z};
  const ball105=w.createCollider(scope.R.ColliderDesc.ball(.08).setTranslation(sky105.x,sky105.y,sky105.z));tick(3);
  const roster105=w.colliders.len();
  for(const zone of ['platform','west','east','mine-store','passenger-store','shaft','surface']){
    const list=rows105.filter(x=>x.zone===zone),dest=list[list.length>>1].p;
    label105='entry-'+zone;ball105.setTranslation(dest);tick(1);
    assert(log105.at(-1).h.obstacle[zone]&&w.colliders.len()===roster105,zone);
    label105='exit-'+zone;ball105.setTranslation(sky105);tick(3);
    assert(!log105.at(-3).h.obstacle[zone]);
  }
  label105='replacement';w.removeCollider(ball105,true);const new105=intrude105();tick(1);
  assert(w.colliders.len()===roster105&&log105.at(-1).h.obstacle.platform);
  label105='sensor';new105.setSensor(true);tick(1);assert(!log105.at(-1).h.obstacle.platform);
  label105='solid';new105.setSensor(false);tick(1);assert(log105.at(-1).h.obstacle.platform);
  label105='disable';new105.setEnabled(false);tick(3);assert(!log105.at(-1).h.obstacle.platform);
  label105='enable';new105.setEnabled(true);tick(1);assert(log105.at(-1).h.obstacle.platform);
  label105='size-before';new105.setTranslation({x:p105.x,y:p105.y+2.2,z:p105.z});tick(3);
  assert(!log105.at(-1).h.obstacle.platform);
  label105='size-grown';new105.setHalfExtents({x:.14,y:2.3,z:.14});tick(1);assert(log105.at(-1).h.obstacle.platform);
  label105='size-cleared';w.removeCollider(new105,true);tick(3);
  for(const side of ['store','through']){
    label105='point-'+side;assert(scope.native.request('east',side));tick(1);
    assert(log105.at(-1).h.points.east.moving);
    until('physical point '+side,()=>{const x=log105.at(-1).h.points.east;return x.set===side&&!x.moving&&x.pin===side&&x.runningHeadProved},150,6);
    label105='held-'+side;tick(4);
  }

