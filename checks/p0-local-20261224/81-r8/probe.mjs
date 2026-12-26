// Disposable, in-memory observations only. No exports from the app, no result substitution.
export function add(edit,block,mode){
 function install(report,assert){
   const rows=report.trace81={},errors=report.errors81=[];
   const get=()=>rows[report.ticks+1]??={};
   let region='',occ='',cart=false,seen,distances,ref;
   const count=(key,n=1)=>{const row=get();row[key]=(row[key]??0)+n};
   function check(valid,where){if(!valid)errors.push([report.ticks+1,where])}
   const same=p=>ref&&p===ref.rig&&p.tick===ref.tick&&p.points.east===ref.east&&
     p.points.east.pin===ref.pin&&ref.east.stage===ref.stage&&ref.east.goal===ref.goal;
   return {
     start(name){check(!region,'nested region');region=name;count(name)},
     end(){check(!occ&&!cart,'incomplete region');region=''},
     enter(p,role){
       check(!cart&&role==='passenger','wrong cart');
       cart=true;seen=new Set();distances=new Set();
       const east=p.points.east;
       ref={rig:p,tick:p.tick,east,pin:east.pin,stage:east.stage,goal:east.goal};
       count('cart');check(p.tick===report.ticks+1,'generation');
     },
     leave(p){check(cart&&same(p)&&!occ,'cart identity');cart=false;ref=seen=distances=null},
     grant(s,p){if(!cart)return;check(same(p)&&Number.isFinite(s),'grant');count('grant');
       if(distances.has(s))count('repeatS');distances.add(s)},
     permit(){if(cart)count('permit')},
     feedback(k){if(k==='east'){count('feedback');if(cart)count('cartFeedback');if(region==='train')count('trainFeedback')}},
     begin(k){check(!occ,'nested occupancy');occ=k;if(k==='east'){
       count('east');count((region||'other')+'East');if(cart)count('cartEast');
     }},
     finish(k,hits){check(occ===k,'wrong turnout');
       if(k==='east'){count(hits?'positive':'empty');if(cart)count(hits?'cartPositive':'cartEmpty')}
       occ='';
     },
     read(name,args){
       if(occ==='east'){count('eastReads');count((region||'other')+'EastReads');if(cart)count('cartEastReads')}
       if(region==='train')count('trainReads');
       if(!cart)return;
       count('inside');
       const key=name==='castRayAndGetNormal'?'rays':name==='intersectionWithShape'?'boxes':name==='castShape'?'seams':'otherReads';
       count(key);
       // Ignore callback identity for an upper bound on geometric matches. Never reuse a result.
       const sig=name+JSON.stringify(args.slice(2));
       if(seen.has(sig))count('repeatGeometry');seen.add(sig);
     },
     changed(){if(cart)count('rebuildInCart')}
   };
 }
 const plugin="      name: 'pinned-r8-world',";
 const patches={};
 function change(file,a,b){(patches['/cartography/'+file+'.ts']??=[]).push([a,b])}
 const service='m02-coach-service.local',travel='m02-transfer-travel',fixture='m02-transfer-native-fixture';
 if(mode==='trace'){
   const A='globalThis.__obs81.';
   edit('const v = await createServer({','globalThis.__obs81=('+install.toString()+')(report,assert);\nconst v = await createServer({');
   edit("     if(k==='query')readDepth++;","     if(k==='query'){readDepth++;globalThis.__obs81.read(name,a)}else if(k==='tree')globalThis.__obs81.changed();");
   function span(file,key,name){change(file,key,A+'start("'+name+'");'+key+A+'end();')}
   span(service,'rig.prepareFixed(dt);','prepare');
   span(service,'const cmd=desk.step(rig.tick);','desk');
   change(service,'permitted++;train.step(dt);\n   if(train.cart.view().blockedBy','permitted++;'+A+'start("train");train.step(dt);'+A+'end();\n   if(train.cart.view().blockedBy');
   span(service,'   present();','ui');
   change(service,'const permission=()=>lease===rig.tick&&!hold&&fence();','const permission=()=>('+A+'permit(),lease===rig.tick&&!hold&&fence());');
   change(travel,'const before=cart.view();cart.step(h);const q=cart.view();','const before=cart.view();'+A+'enter(physical,role);try{cart.step(h)}finally{'+A+'leave(physical)}const q=cart.view();');
   change(travel,'if(!grant?.(s))return "unlocked";',A+'grant(s,physical);if(!grant?.(s))return "unlocked";');
   change(fixture,' function feedback(id:Key){',' function feedback(id:Key){'+A+'feedback(id);');
   change(fixture,' const occupied=(id:Key)=>{',' const occupied=(id:Key)=>{'+A+'begin(id);');
   change(fixture,'   return [...found];','   '+A+'finish(id,found.size);return [...found];');
   edit("  assert(report.end72);","  assert(report.end72);assert.deepEqual(report.errors81,[]);");
 }
 if(mode==='exit'){
   block("        function push72(name){","        report.end72=",`        click('stand');stepUntil('walking',()=>q().seat.phase==='walk'&&!rail.busy(),40,1);tick(12);
        assert(phys.capsule.isEnabled()&&phys.grounded&&q().coachFloor);
        walk('door-line',aisle,.065);walk('edge',edge.clone().addScaledVector(f,-.18),.062);
        assert(q().deck&&phys.grounded&&!q().coachFloor);retract('plate-refused',false);
        walk('safe',edge.clone().addScaledVector(f,-.92),.075);retract('plate-clear',true);
        assert(!q().door&&!q().lock&&!rail.busy()&&q().deck&&phys.grounded);
        assert.equal(rail.yardTransferSaveTarget(),undefined);
        mark('safe-exit',{legacy:keysOK()});
`);
 }
 if(!['trace','exit'].includes(mode))faults();
 if(Object.keys(patches).length)edit(plugin,plugin+`
      transform(source,id){
        for(const [suffix,replacements] of Object.entries(${JSON.stringify(patches)})){
          if(!id.endsWith(suffix))continue;
          for(const [a,b] of replacements){assert.equal(source.split(a).length,2,a);source=source.replace(a,()=>b)}
          return source;
        }
      },`);
 function faults(){
   const goal={pin:'moving-or-occupied-unproved-point',lease:'empty-motion',dynamic:'empty-motion'}[mode];
   const blocker=mode==='dynamic'?'unknown-physical-blocker':'unlocked';
   edit('const v = await createServer({','globalThis.__test81=report.test81={test:"'+mode+'",checks:0};\nconst v = await createServer({');
   if(mode==='lease'){
     // The first sample is authorised. Revoke the original live lease before the second.
     change(service,'const permission=()=>lease===rig.tick&&!hold&&fence();',`
       const permission=()=>{
         const log=globalThis.__test81;
         if(rig.tick===965&&++log.checks===2){log.wasGranted=lease===rig.tick;lease=-1}
         const ok=lease===rig.tick&&!hold&&fence();
         if(rig.tick===965){if(log.checks===1)log.first=ok;else if(!ok)log.denied=(log.denied||0)+1}
         return ok;
       };`);
   }else if(mode==='pin'){
     // Displace the physical lock before the normal dispatch snapshot. Do not override the read.
     const call='const cmd=desk.step(rig.tick);';
     change(service,call,`if(rig.tick===965){
       const pin=rig.points.east.pin,b=pin.parent(),p=pin.translation(),v=b.translation(),log=globalThis.__test81;
       b.setTranslation({x:v.x,y:v.y+.09,z:v.z},true);
       world.propagateModifiedBodyPositionsToColliders();world.updateSceneQueries();
       log.shift=pin.translation().y-p.y;log.live=pin.isValid()&&pin.isEnabled()&&!pin.isSensor();
     }
     `+call);
   }else{
     // A new unregistered dynamic body enters after the first successful sweep.
     // Leave it in place through the final motion check, then retire only that test body.
     const obstacle='const obstacle=world.intersectionWithShape(f.center,f.q,shape,undefined,undefined,undefined,undefined,external);';
     change(travel,obstacle,`const log=globalThis.__test81;
       if(physical.tick===965&&part===0&&++log.checks===2){
         const p=f.center;
         log.before=world.colliders.len();
         const extra=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x,p.y,p.z));
         globalThis.__extra81=extra;
         world.createCollider(R.ColliderDesc.ball(.17),extra);world.updateSceneQueries();
       }
       `+obstacle+`
       if(globalThis.__extra81&&obstacle?.parent()===globalThis.__extra81&&globalThis.__extra81.isDynamic())
          log.hits=(log.hits||0)+1;`);
     change(travel,'const before=cart.view();cart.step(h);const q=cart.view();',`
       const before=cart.view();cart.step(h);const q=cart.view();
       if(globalThis.__extra81){
         world.removeRigidBody(globalThis.__extra81);world.updateSceneQueries();globalThis.__extra81=null;
         globalThis.__test81.after=world.colliders.len();
       }`);
   }
   block('    if(q.hold){','    assert(q.id===site.contract.',`    if(q.hold){
      assert.equal(q.hold,'${goal}');assert(q.phase==='hold'&&!q.legs&&!q.door&&!q.lock&&q.seat.phase==='walk');
      assert.equal(q.s,prior.s);
      // The UI samples body.translation() before the solver. At the first hold
      // it must match the actual pose after step 964, not the prior UI frame.
      const actual=q.handles.slice(0,2).map(h=>w.bodies.get(h).translation());
      assert.deepEqual(actual,report.beforeBodies81);
      assert.deepEqual([q.body.x,q.body.y,q.body.z],[actual[1].x,actual[1].y,actual[1].z]);
      report.test81.stationary=(report.test81.stationary||0)+1;
    }else assert.equal(q.travel.lastFault,null);
`);
   edit("    if(q.hold)assert(mode72==='brake'&&q.hold==='user-stop',q.hold);","    if(q.hold)assert.equal(q.hold,'"+goal+"');");
   block("        stepUntil('empty call',","        report.end72=",`        tick(964-report.ticks,6);
        const before=q(),log=report.test81;assert(before.tick===964&&before.phase==='calling'&&before.v>2&&before.point==='through');
        report.beforeBodies81=before.handles.slice(0,2).map(h=>w.bodies.get(h).translation());
        tick(1);const now=q();tick(1);const then=q();tick(29);
        Object.assign(log,{reason:now.hold,prev:before.v,same:now.v,next:then.v,firstFault:now.travel.lastFault,
          lastFault:q().travel.lastFault,delta:q().s-before.s,pin:now.point,stopped:q().v,held:29,door:q().door,
          noBoard:button('deploy').disabled,canReset:!button('restart').disabled,unseated:q().seat.phase==='walk'&&q().seat.capsule});
        console.error('PROBE81',log);
        assert.equal(now.hold,'${goal}');
        assert.equal(q().travel.lastFault,'${blocker}');
        assert(log.stationary===31&&then.v===0&&q().v===0&&log.delta===0&&log.noBoard&&log.canReset&&log.unseated);
        ${mode==='pin'?"assert(log.shift>.089&&log.live&&log.pin===null&&log.firstFault===null);":
          mode==='lease'?"assert(log.first&&log.wasGranted&&log.denied>=2&&log.same===0);":
          "assert(log.before===log.after&&log.hits>=2&&log.same===0);"}
`);
 }

}

