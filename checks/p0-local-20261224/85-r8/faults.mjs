// Negative controls only. All mutations occur in a separate process.
// Neither the production bundle nor a positive control receives a transform.
export function add(edit,block,mode){
  const plugin="      name: 'pinned-r8-world',";
  const patches={};
  function patch(file,k,v){(patches['/cartography/m02-'+file+'.ts']??=[]).push([k,v])}
  edit('const v = await createServer({','globalThis.__negative85=report.negative85={mode:"'+mode+'",reads:0};\nconst v = await createServer({');
  // Load83 measurements are outside scored windows. No permission or hit is replaced.
  const travel="transfer-travel",service="coach-service.local";
  patch(travel," function load83(){",` function load83(){
    const t=performance.now();try{return loadOriginal85()}finally{
      (globalThis.__negative85.loads??=[]).push({ms:performance.now()-t,samples:metrics83.samples,tick:physical.tick})
    }
   }
   function loadOriginal85(){`);
  if(mode==="lease"){
    const k="const permission=()=>lease===rig.tick&&!hold&&fence();";
    patch(service,k,`const permission=()=>{
      const x=globalThis.__negative85;
      if(rig.tick===1685&&++x.reads===2){x.wasLive=lease===rig.tick;lease=-1}
      const result=lease===rig.tick&&!hold&&fence();
      if(rig.tick===1685){if(x.reads===1)x.first=result;else if(!result)x.denials=(x.denials||0)+1}
      return result;
    };`);
  }
  if(mode==="pin"){
    const k='if(!checkRoute()){stop("lost-east-lease");return;}';
    patch(service,k,`if(rig.tick===1685){
      const x=globalThis.__negative85,p=rig.points.east.pin,b=p.parent(),before=p.translation(),o=b.translation();
      b.setTranslation({x:o.x,y:o.y+.09,z:o.z},true);
      world.propagateModifiedBodyPositionsToColliders();world.updateSceneQueries();
      x.shift=p.translation().y-before.y;x.solid=p.isValid()&&p.isEnabled()&&!p.isSensor();
    }
    `+k);
  }
  if(mode==="dynamic"){
    const k='const obstacle=world.intersectionWithShape(f.center,f.q,shape,undefined,undefined,undefined,undefined,external);';
    patch(travel,k,`const x=globalThis.__negative85;
      if(physical.tick===1685&&part===0&&++x.reads===1){
        x.before=world.colliders.len();
        const u=f.center,b=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(u.x,u.y,u.z));
        globalThis.__extra85=b;world.createCollider(R.ColliderDesc.ball(.17),b);world.updateSceneQueries();
      }
      `+k+`
      if(globalThis.__extra85&&obstacle?.parent()===globalThis.__extra85&&globalThis.__extra85.isDynamic())x.hits=(x.hits||0)+1;`);
    const end='const before=cart.view();cart.step(h);const q=cart.view();';
    patch(travel,end,end+`
      if(globalThis.__extra85){
        world.removeRigidBody(globalThis.__extra85);world.updateSceneQueries();globalThis.__extra85=null;
        globalThis.__negative85.after=world.colliders.len();
      }`);
  }
  if(mode==="support"){
    const k='const r=physical.head(at(wheelAt),side);';
    patch(travel,k,`const x=globalThis.__negative85;
      if(physical.tick===1685&&++x.reads===1){
        const rail=railFrame(at(wheelAt)),o=rail.p.clone().addScaledVector(rail.right,side*.53);
        x.removed=0;
        for(const [handle,t] of physical.physical)if(t.group==="steel"){
          const c=world.colliders.get(handle);
          if(c?.isEnabled()&&c.intersectsShape(new R.Ball(.24),o.clone().addScaledVector(rail.u,.18),rail.q)){
            c.setEnabled(false);x.removed++;
          }
        }
        world.updateSceneQueries();
      }
      `+k);
  }
  edit(plugin,plugin+`
    transform(source,id){
      for(const [suffix,rows] of Object.entries(${JSON.stringify(patches)}))if(id.endsWith(suffix)){
        for(const [a,b] of rows){assert.equal(source.split(a).length,2,a);source=source.replace(a,()=>b)}
      }
      return source;
    },`);
  const editOnly=["geometry","unknown"].includes(mode);
  const goal=mode==="pin"?"lost-east-lease":"seated-motion";
  if(!editOnly){
    block('    if(q.hold){','    assert(q.id===site.contract.',`    if(q.hold){
      const x=report.negative85;assert.equal(q.hold,'${goal}');
      assert(q.phase==='hold'&&q.legs===1&&q.lock&&q.seat.phase==='seated'&&!q.seat.capsule&&!q.door&&q.s===prior.s);
      assert.deepEqual(q.handles.slice(0,2).map(h=>w.bodies.get(h).translation()),report.before85);
      x.stationary=(x.stationary||0)+1;
    }else assert.equal(q.travel.lastFault,null);
`);
    edit("    if(q.hold)assert(mode72==='brake'&&q.hold==='user-stop',q.hold);","    if(q.hold)assert.equal(q.hold,'"+goal+"');");
  }
  // Attribute only the guard's own nested queries in one unscored diagnostic tick.
  if(mode==="geometry"){
    edit("     if(k==='query')readDepth++;",`     if(k==='query')readDepth++;
     if(k==='query'&&report.ticks===1682){
       const stack=new Error().stack.split('\\n').slice(1).map(f=>f.trim().replace(/\\(.*?\\//,'('));
       const x=report.negative85;(x.stacks??=[]).push([name,stack]);
     }`);
  }
  const pre=`        tick(39);assert(q().tick===1684&&q().phase==='outbound'&&q().v>0&&q().lock&&p0().active===106&&!p0().fallback);
        const before=q(),x=report.negative85;
        report.before85=before.handles.slice(0,2).map(h=>w.bodies.get(h).translation());
        const unit=w.bodies.get(before.handles[1]),gate=unit.collider(15);
        x.previous=before.v;
`;
  const change=mode==="geometry"?`
        const h=gate.halfExtents();
        gate.setHalfExtents({...h,x:h.x+.01});x.increment=gate.halfExtents().x-h.x;
        assert(x.increment>.009&&p0().fallback==="dock55-unexpected-coSetHalfExtents"&&p0().active===7784);
        gate.setHalfExtents(h);assert.deepEqual(gate.halfExtents(),h);
`:mode==="unknown"?`
        const rapier=(await v.ssrLoadModule('@dimforge/rapier3d-compat')).default;
        const extra=w.createCollider(rapier.ColliderDesc.ball(.02).setTranslation(0,.66,.81),unit);
        x.size=unit.numColliders();assert(x.size===17&&extra.isValid()&&p0().fallback==="new-attachment"&&p0().active===7784);
        w.removeCollider(extra,true);w.updateSceneQueries();assert(!extra.isValid()&&unit.numColliders()===16);
`:"";
  const result=editOnly?`
        tick(8);assert(q().phase==='outbound'&&q().lock&&q().v>0&&!q().door&&q().seat.phase==='seated');
        x.retained=8;
`:`
        tick(1);const now=q();tick(1);const second=q();tick(29);
        Object.assign(x,{firstHold:now.hold,firstSpeed:now.v,nextSpeed:second.v,delta:q().s-before.s,
          fault:q().travel.lastFault,closed:!q().door,locked:q().lock,disabled:button('stand').disabled&&button('deploy').disabled,
          reset:!button('restart').disabled,firstPin:now.point});
        console.error('Negative85',x);
        assert(x.firstHold==='${goal}'&&x.stationary===31&&x.nextSpeed===0&&x.delta===0&&x.closed&&x.locked&&x.disabled&&x.reset);
        assert.equal(x.fault,'${mode==='dynamic'?'unknown-physical-blocker':mode==='support'?'unsupported-wheel':'unlocked'}');
        ${mode==='dynamic'?'assert(x.hits>=1&&x.before===x.after&&x.firstSpeed===0);':
          mode==='lease'?'assert(x.first&&x.wasLive&&x.denials>=1&&x.firstSpeed===0);':
          mode==='pin'?'assert(x.firstPin===null&&x.shift>.089&&x.solid);':'assert(x.removed>0&&x.firstSpeed===0);'}
`;
  block('        tick(257);','        report.end72=',pre+change+result+`
        assert(firstFallback?.tick===1685&&p0().active===7784&&p0().fallback&&keysOK()===8);
        x.fallback=p0().fallback;x.active=p0().active;
`);
}

