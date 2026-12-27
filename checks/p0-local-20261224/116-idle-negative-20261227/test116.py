from driver import *
def test(mode,name,case='grass'):
 s,fs=stage()
 if case=='flight':
  n=external('FLIGHT')
  assert file(n)=='d347b441597f850850dbbb4db5ba7ab846084cfef2b1388dac1b2523309f6ac1'
  flight=n.read_text()
  s=s[:s.index("  tick(108,6);census107('steady');")]+flight[flight.index('// This block runs inside'):]
  if mode!='A':
   k="        if(id.endsWith('/cartography/m02-transfer-desk.ts')){"
   s=once(s,k,"        if(id.endsWith('/cartography/m02-unified-yard.local.ts')){once('        return !coach&&!pending&&!authorized&&!readyToDock', '        globalThis.__edge116=[rig.tick,Math.min(Math.hypot(x.x-p.x,x.z-p.z),Math.hypot(q.x-p.x,q.z-p.z))-(r+64),r+64];return !coach&&!pending&&!authorized&&!readyToDock');return s;}\n"+k)
   s=once(s,'    log105.push(sample);','    sample.edge116=globalThis.__edge116;log105.push(sample);')
 elif case=='near':
  n=N.parent/'brake-A'/'yard.mjs'
  assert file(n)=='8d43069a062756e11358542b5e3da933dbaa8fa89d7d66aec59365eaababfd14'
  s=n.read_text()
 else:
  a=s.index("  tick(108,6);census107('steady');")
  b=s.index("  label105='intrusion';")
  tail=s[s.rindex('} catch (e) {'):]
  route=s[a:b] if case in ('grass','lean') else (H/(case+'.js')).read_text()
  s=s[:a]+route+'\n  finish105();\n'+tail
 if case in ('earlier','closure'):
  anchor="        if(id.endsWith('/cartography/m02-transfer-desk.ts')){"
  s=once(s,anchor,"        if(id.endsWith('/src/physics.ts')){once('export class Physics {','globalThis.__r116=R;export class Physics {');return s;}\n"+anchor)
  s=once(s,'  phys = new Physics();','  const scratch116=new globalThis.__r116.ColliderSet();const earlier116=scratch116.raw.coSetTranslation;scratch116.free();phys = new Physics();')
 if case=='guards':
  s=once(s,'  phys = new Physics();','  phys = new Physics();const boundBeforeArm116=phys.world.colliders.raw.coSetTranslation.bind(phys.world.colliders.raw);')
 if case in ('events','guards'):
  anchor="        if(id.endsWith('/cartography/m02-transfer-desk.ts')){"
  s=once(s,anchor,'''        if(id.endsWith('/cartography/m02-loaded-lift-device.ts')){
          once(' const platform=mountRailLift',' (globalThis.__lifts116??=[]).push(ctl);const platform=mountRailLift');return s;
        }
'''+anchor)
 if case=='lean':
  s=once(s,'  const meter107=(await mod("world/p0-trace55")).traceFrames55(w,{},()=>true);','  const meter107={begin(){},totals(){return null}};')
  a=s.index('  const hits=w.intersectionWithShape;');b=s.index('  const perf=globalThis.__yard105_perf=',a);s=s[:a]+s[b:]
  k="          once('   const obstacle=Object.fromEntries'"
  s=once(s,k,"          once('     if(world.intersectionWithShape(p,f.q,new R.Cuboid(.19,.79,1.12)', '     __pm.count++;if(world.intersectionWithShape(p,f.q,new R.Cuboid(.19,.79,1.12)');\n"+k)
 root=S/'coach'
 if mode!='A':
  root=D/mode/'coach'
  actual=identity(inventory(root))
  receipt=json.loads((root.parent/'identity.json').read_bytes())
  assert actual==receipt['source']
  if mode=='on':
   s=once(s,'const flags = {','const flags = {PRIVATE_P0_NEGATIVE_116:"1",')
   s=once(s,'const allow={','const allow={"VITE_WS_PRIVATE_P0_NEGATIVE_116":"1",')
  s=once(s,SOURCE,actual)
  a=s.index(',changes:')+len(',changes:');b=s.index(',\n  scope: field',a)
  ch=json.loads(s[a:b]);ch.update(receipt['changes'])
  s=s[:a]+json.dumps(ch,separators=(',',':'))+s[b:]
 s=once(s,'const start=performance.now();try{return solve107.apply(this,a)}','const start=performance.now();perf.dt=a[1].dt;try{return solve107.apply(this,a)}')
 s=once(s,'log105.push(sample);pointer105=null;',"""assert.equal(perf.dt,Math.fround(1/60));assert.equal(w.timestep,perf.dt);
    sample.clear116=canvas.__negative116?.()??null;
    const props=phys.props.map(({body:b})=>[b.translation(),b.rotation(),b.linvel(),b.angvel(),b.isSleeping()]);
    const k=phys.controller,hits=[];
    for(let i=0;i<k.numComputedCollisions();i++){
      const q=k.computedCollision(i);
      hits.push([q?.collider?.handle,q?.toi,q?.normal1,q?.normal2,q?.witness1,q?.witness2]);
    }
    sample.contacts=hits.length;sample.props=sha(JSON.stringify(props));sample.hits=sha(JSON.stringify(hits));sample.actors=props.length;
    sample.solverState=canvas.__p0SolverRead();sample.guard=canvas.__p0Guard53();
    log105.push(sample);pointer105=null;
    if(report.ticks%120===0)console.error('step',report.ticks,perf.count,JSON.stringify(sample.clear116));""")
 launch(name,s,root)
if __name__=='__main__':test(*sys.argv[1:])
