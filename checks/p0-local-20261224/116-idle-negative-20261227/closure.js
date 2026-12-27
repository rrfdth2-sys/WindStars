  // Compatibility test. A tool kept the engine's method before the game
  // created its world, then applies two ordinary edits to a registered body.
  tick(108,6);
  const boxes116=scope.sections83.filter(x=>x.zone==='platform').flatMap(x=>x.list);
  const p116=boxes116[boxes116.length>>1].p;
  const c116=w.createCollider(R.ColliderDesc.ball(.12).setTranslation(p116.x,p116.y+95,p116.z));
  label105='registered-far';tick(4,6);
  assert(!log105.at(-1).h.obstacle.platform);
  const move116=delta=>{
    earlier116.call(w.colliders.raw,c116.handle,p116.x,p116.y+delta,p116.z);
    w.updateSceneQueries();assert(Math.abs(c116.translation().y-p116.y-delta)<.0001);
  };
  label105='previous-api';move116(0);tick(3,6);
  label105='rewrite-public';c116.setTranslation(p116);w.updateSceneQueries();tick(1,6);
  assert(log105.at(-1).h.obstacle.platform);
  label105='removed';w.removeCollider(c116,true);w.updateSceneQueries();tick(3,6);
  const d116=w.createCollider(R.ColliderDesc.ball(.12).setTranslation(p116.x,p116.y+95,p116.z));
  label105='registered-far-2';tick(4,6);
  // Observe the normal physics step with no explicit scene-query refresh.
  label105='old-method-no-refresh';
  earlier116.call(w.colliders.raw,d116.handle,p116.x,p116.y,p116.z);
  tick(6,6);
  label105='exit-again';w.removeCollider(d116,true);w.updateSceneQueries();tick(4,6);
  // Extra native body is a test fixture, not a member of Physics.props.
  // Do not alter the game's existing long-range prop sleep policy.
  const drop116=w.createRigidBody(R.RigidBodyDesc.dynamic().setCanSleep(false)
    .setTranslation(p116.x,p116.y+5,p116.z).setLinvel(0,-2,0));
  w.createCollider(R.ColliderDesc.ball(.13),drop116);
  w.updateSceneQueries();
  label105='free-drop';
  for(let i=0;i<72;i++){
    tick(1,6);
    const z=log105.at(-1);z.height=drop116.translation().y-p116.y;
  }
  label105='drop-removed';w.removeRigidBody(drop116);w.updateSceneQueries();tick(3,6);
