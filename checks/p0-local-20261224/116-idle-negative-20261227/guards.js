  tick(108,6);
  const segment116=(k,n=1)=>{label105=k;tick(n,6);return log105.at(-1)};
  const groups116=scope.sections83.filter(x=>x.zone==='platform').flatMap(x=>x.list);
  const spot116=groups116[groups116.length>>1].p;
  const o116=native.physical;native.physical=new Map(o116);
  segment116('swap-map',2);native.physical=o116;segment116('reset-map',3);
  const one116=scope.positions[94];scope.positions[94]={...one116,p:[...one116.p]};
  scope.positions[94].p[1]+=1;segment116('moved-tile',2);
  scope.positions[94]=one116;segment116('revert-tile',3);
  assert.equal(globalThis.__lifts116.length,2);
  for(const [i,ctl] of globalThis.__lifts116.entries()){
    const view=ctl.view;
    ctl.view=()=>({...view(),phase:'transfer',v:.05,dy:.05/60});segment116('lift-active-'+i,2);
    ctl.view=()=>({...view(),phase:'fault'});segment116('lift-fault-'+i,2);
    ctl.view=view;segment116('lift-reset-'+i,3);
  }
  const c116=w.createCollider(R.ColliderDesc.ball(.08).setTranslation(spot116.x,spot116.y+85,spot116.z));
  segment116('sphere-far',4);
  boundBeforeArm116(c116.handle,spot116.x,spot116.y,spot116.z);w.updateSceneQueries();
  assert(segment116('prebound-raw').h.obstacle.platform);
  w.removeCollider(c116,true);segment116('raw-cleared',4);
  const group=segment116;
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
