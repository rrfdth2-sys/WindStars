  tick(108,6);
  const pointer=(type,x,y)=>{
    pointer105=[type,x,y];
    io.canvas['on'+type]({type,pointerId:1,pointerType:'mouse',clientX:x,clientY:y,button:2,preventDefault:noop});
  };
  pointer('pointerdown',203,174);
  for(const [name,frames] of [['idle',8],['walk',12],['turn',8],['stop',8]]){
    label105=name;
    if(name==='walk')io.keyboard('KeyW',true);
    if(name==='turn')io.keyboard('KeyW',false);
    for(let i=0;i<frames;i++){
      if(name==='turn')pointer('pointermove',203+26*(i+1),174+2*(i+1));
      tick(6,6);
    }
  }
  pointer('pointerup',411,190);
  console.error('sample',log105.at(-1).out,log105.at(-1).h?.obstacle,log105.at(-1).queries);
  label105='repeat';tick(216,6);
  label105='intrusion';const foreign=intrude105();tick(2);
  assert(log105.at(-2).h.obstacle.platform);
  label105='removed';w.removeCollider(foreign,true);tick(2);
  assert(!log105.at(-2).h.obstacle.platform);
  label105='new-handle';const replacement=intrude105('east');tick(2);
  assert(log105.at(-2).h.obstacle.east);
  label105='withdraw';w.removeCollider(replacement,true);tick(2);
  label105='pin-fault';const pin=scope.native.points.east.pin;pin.setEnabled(false);tick(1);
  assert(!log105.at(-1).h.points.east.valid);
  label105='restored';pin.setEnabled(true);tick(2);
  label105='unavailable';const car=scope.native.travel.mine.c[0];car.setEnabled(false);tick(1);
  assert.equal(log105.at(-1).cmd.kind,'brake-both');
  label105='live';car.setEnabled(true);tick(2);
  finish105();
