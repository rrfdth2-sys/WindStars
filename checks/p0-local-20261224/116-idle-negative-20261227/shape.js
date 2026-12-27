  tick(108,6);
  const c116=scope.sections83.filter(x=>x.zone==='platform').flatMap(x=>x.list);
  const p116=c116[Math.floor(c116.length/2)].p;
  const object116=w.createCollider(R.ColliderDesc.cuboid(.14,.17,.14).setTranslation(p116.x,p116.y+58,p116.z));
  label105='shape-far';tick(4,6);
  assert(!log105.at(-1).h.obstacle.platform);
  // A large replacement outgrows its previous tree entry. Record the
  // same-tick and post-solve answers separately without hiding stale reads.
  label105='shape-unsynced';object116.setShape(new R.Ball(58.5));tick(1,6);
  label105='shape-postsolve';tick(1,6);assert(log105.at(-1).h.obstacle.platform);
  label105='shape-small';object116.setShape(new R.Ball(.08));w.updateSceneQueries();tick(2,6);
  assert(!log105.at(-1).h.obstacle.platform);
  label105='shape-synced';object116.setShape(new R.Ball(58.5));w.updateSceneQueries();tick(1,6);
  assert(log105.at(-1).h.obstacle.platform);
  label105='shape-removed';w.removeCollider(object116,true);w.updateSceneQueries();tick(2,6);
  assert(!log105.at(-1).h.obstacle.platform);
