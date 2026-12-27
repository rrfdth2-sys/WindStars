  tick(108,6);
  const raw=w.colliders.raw,oldSetter116=raw.coSetShape;
  label105='replaced-hook';raw.coSetShape=function(...a){return oldSetter116.apply(this,a)};tick(1,6);
  label105='restored-hook';raw.coSetShape=oldSetter116;tick(3,6);
  label105='new-blocker';const c116=intrude105();tick(1,6);assert(log105.at(-1).h.obstacle.platform);
  label105='removed-blocker';w.removeCollider(c116,true);tick(3,6);
