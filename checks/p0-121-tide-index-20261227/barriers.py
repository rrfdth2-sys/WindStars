"""Add observation points to an otherwise intact native run. No refresh is bypassed."""
def adapt(code):
 def sub(a,b):
  nonlocal code
  assert code.count(a)==1,a
  code=code.replace(a,b)
 sub("    dryRail: () => goodWeather,","    dryRail: () => {globalThis.__inject121?.();return goodWeather},")
 sub("        if(!trace121)return;",r"""
        if(id.endsWith('/cartography/m02-lift-through.ts')){
          once('   else o.world.updateSceneQueries();','   else {globalThis.__sample121?.("before");o.world.updateSceneQueries();globalThis.__sample121?.("after");}');
          return s;
        }
        if(!trace121)return;""")
 sub("        if(id.endsWith('/cartography/m02-world-ride.ts')){",r"""
        if(id.endsWith('/cartography/m02-world-ride.ts')){
          once('    const t=shaft.inspectEmpty(a.s);','    globalThis.__before121?.();const t=shaft.inspectEmpty(a.s);')
          once('  function tickTide(dt:number){','  if(highCall)globalThis.__cast121=(s:number,v:number)=>{const dist=Math.max(1.25,Math.abs(v)*.35+v*v/(2*.90)+.85);const f=railFrame(lane.at(s)),b=railFrame(lane.at(s+dist/Math.ceil(dist/.26))),p=pos(f,true),vec=pos(b,true).sub(p);return [p,f.q,vec,bankBody,.022,1,true,undefined,undefined,undefined,undefined,emptySolid];};\n  function tickTide(dt:number){')
""")
 sub("  scope121='intervene';move121(center121);",r"""
  const extra121=[],mom121=()=>[...prev121(),canvas.__p0LocalRead().age];
  const ref121=w.colliders.raw.coSetTranslation,stamp121=w.colliders.len()
  globalThis.__before121=()=>{
    delete globalThis.__before121;
    globalThis.__inject121=()=>{
      delete globalThis.__inject121;
      const pre=mom121();
      earlier121.call(w.colliders.raw,plug121.handle,center121.x,center121.y,center121.z);
      const post=mom121();
      extra121.push({stage:'dryRail',pre,post,changedCount:stamp121!==w.colliders.len(),changedMethod:ref121!==w.colliders.raw.coSetTranslation,
        actual:[...new V().copy(plug121.translation()).toArray()],source:new Error().stack.split('\n').filter(x=>x.includes('/src/')).map(x=>x.split('/src/').at(-1)).slice(0,7)});
    };
  };
  globalThis.__sample121=(stage)=>{
    const a=globalThis.__cast121(vp,car()[2]),direct=plug121.intersectsShape(a[3],a[0],a[1]),pre=mom121(),result=w.castShape(...a),post=mom121();
    extra121.push({stage,pre,post,direct,hit:idx(result?.collider),xyz:a[0].toArray(),delta:a[2].toArray(),half:new V().copy(a[3].halfExtents).toArray()});
    if(stage==='after')delete globalThis.__sample121;
  };
  scope121='pending';
""")
 sub("report.ticks,'old-native-write'","report.ticks,'schedule-before-lift'")
 sub("  const tail=prev121();",r"""
  const tail=prev121();
  const shortN=events121.length;
  flush('precheck121.json',{extra:extra121,rows:rows121,head:beg121,tail,actions:held121});
  scope121='stand-test';
  const B121=globalThis.__r121,shape121=new B121.Capsule(.545,.289),at121=game.p.clone().addScaledVector(up,.92)
  const masked121=()=>idx(w.intersectionWithShape(at121,identity,shape121,undefined,undefined,phys.capsule))
  const query121=()=>({counts:mom121(),direct:plug121.intersectsShape(shape121,at121,identity),hit:masked121(),after:mom121()})
  const clear121=query121()
  earlier121.call(w.colliders.raw,plug121.handle,at121.x,at121.y,at121.z);
  const before121=query121(),stand121=phys.canStand(game.p),after121=query121();
  w.removeCollider(plug121,true);w.updateSceneQueries()
  const restored121=phys.canStand(game.p);
  const edge121={steps:report.ticks,oldTarget:idx(plug121),extra:extra121,clear:clear121,before:before121,canStand:stand121,after:after121,restored:restored121};
  flush('barriers.json',edge121);
""")
 sub("if(trace121)assert.equal(events121.length,tail[0]-beg121[0]);","if(trace121)assert.equal(shortN,tail[0]-beg121[0]);")
 sub("events:events121,head:beg121,tail,stacks","events:events121.slice(0,shortN),head:beg121,tail,stacks")
 sub("  report.state='SHORT_REMOTE_BLOCKED';",r"""
  assert(extra121.length===3&&extra121[0].stage==='dryRail')
  assert(!extra121[0].changedCount&&!extra121[0].changedMethod)
  assert.deepEqual(extra121[0].pre,extra121[0].post)
  assert(extra121[1].direct&&!extra121[1].hit&&extra121[2].hit===idx(plug121))
  assert(extra121[1].pre[0]===extra121[1].post[0]&&extra121[2].pre[0]===extra121[2].post[0]&&extra121[1].post[0]+1===extra121[2].pre[0])
  assert(!clear121.hit&&before121.direct&&!before121.hit&&!stand121&&after121.hit===idx(plug121)&&restored121);
  report.state='BARRIERS_REQUIRED';""")
 return code

