"""Native A/B on original controllers. All probes apply to the disposable test driver only."""
from pathlib import Path
import sys,hashlib,os,time,json,subprocess
if not __debug__:raise SystemExit('use assertions')
os.umask(0o077)
A,P,L,S,N,F,E=[Path(x).resolve() for x in sys.argv[1:8]]
H=Path(__file__).resolve().parent
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
for name,h in {'hooks.js':'606a23e7bd00b83398daca63db30b97c15542758e1c81b02120f9dd932902eb9','capture.js':'c2c7de5b67c97e4a2cfe805678851043efdd9caa3f0edc734a88081e54ce67b2','native-near.js':'056d2571d56011e4fb0ce49c7097984ef19a6108555eb25d770dc6422875996d','native-far.js':'9dc2c8ee4ec738067d3d9fa60c63c261705cfbab16e0d974e7432ac8528a418f'}.items():assert digest(P/name)==h
assert digest(A/'prepare.py')=='065de75d636dfc0be793040043fe6ae3df9d57a919022687d6f0b611edbf19bb'
assert digest(A/'entry.mjs')=='94bf15f8e1ef125a0e2f69dd053a3d6ecabb66cfdf09eb3e2ce8c9d09f16894f'
sys.path.insert(0,str(A))
from prepare import source,inventory,identity,file,save,put,verify,WEB,SOURCE
def one(s,a,b):
 assert s.count(a)==1,(a,s.count(a))
 return s.replace(a,b)
def run(which,scene,name):
 assert which in ('A','B','off') and scene in ('far','near','ride','walk','brake','repeat')
 out=L/name
 out.mkdir()
 fs=source(S)
 for f,h in [('yard.mjs','0c7e3cf9d843d37bf99bd7296421ac3ef39a27a060c56e1323c90e921188ea83'),('host.ts','ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef'),('input.json','490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6')]:
  assert file(N/f)==h
 root=S/'coach' if which=='A' else L/('off' if which=='off' else 'on')/'coach'
 pkg=(L/'stock').resolve()
 verify(pkg,WEB)
 actual=identity(inventory(root))
 s=(N/'yard.mjs').read_text()
 s=one(s,'6306e2c92ceeb58afcafb48e907a004604f6ceb8d1e72b531671c0e893af7d56',WEB)
 s=one(s,SOURCE,actual)
 if which!='A':
  receipt=json.loads((root.parent/'candidate.json').read_bytes())
  assert actual==receipt['candidate']
  if which=='B':assert actual=='ed8c46cebb962f9b6a558c7f51a79f16c3a4c411f4107daa4fb7c477cdce67dc'
  a=s.index(',changes:')+len(',changes:'); b=s.index(',\n  scope: field',a);changes=json.loads(s[a:b])
  for k,(u,v) in receipt['changed'].items():changes[k]=v
  s=s[:a]+json.dumps(changes,separators=(',',':'))+s[b:]
  if which=='B':
   s=one(s,'const flags = {','const flags = {PRIVATE_P0_TRACK_107:"1",')
   s=one(s,'const allow={','const allow={"VITE_WS_PRIVATE_P0_TRACK_107":"1",')
 else:assert actual==SOURCE
 hooks=(P/'hooks.js').read_text()
 hooks=one(hooks,"        if(id.endsWith('/cartography/m02-transfer-desk.ts')){","""        if(id.endsWith('/cartography/m02-loaded-field-preview.ts')){
          once(' const solids=new Map<number,string>();',' const solids=globalThis.__track107loaded=new Map<number,string>();');return s;
        }
        if(id.endsWith('/cartography/m02-transfer-native-fixture.ts')){
          once(' const base=site.lanes.common.lane;', ' globalThis.__track107edges=outer;const base=site.lanes.common.lane;');return s;
        }
        if(id.endsWith('/cartography/m02-transfer-desk.ts')){""")
 if scene!='near':
  hooks=one(hooks,"        if(id.endsWith('/cartography/m02-transfer-desk.ts')){","""        if(id.endsWith('/world/p0-trace55.ts')){
          once('    begin(){reads=0;readMs=0}', '    totals(){return {count:reads,ms:readMs}},begin(){reads=0;readMs=0}');return s;
        }
        if(id.endsWith('/cartography/m02-transfer-desk.ts')){""")
 s=one(s,'  plugins: [','  plugins: [\n'+hooks+',')
 s=one(s,'const lane="ride";','const lane='+json.dumps('ride' if scene=='repeat' else scene)+';')
 if scene=='far':
  grass=(A/'entry.mjs').read_text()
  start=grass.index('const testSeed=');end=grass.index('const {chromium}',start)
  a=s.index('  if(lane!=="survey"');b=s.index('  const old = ',a)
  s=s[:a]+'  {\n'+grass[start:end]+'for(const [name,val] of legacy)localStorage.data.set(name,val);\n  }\n'+s[b:]
  s=one(s,'assert(initial&&old.length===8)','assert(initial===null&&old.length===8)')
 s=one(s,'  phys.world.forEachCollider(c=>{','  const originalColliders=[];phys.world.forEachCollider(c=>{originalColliders.push(c);')
 s=one(s,'  const w=phys.world,stepWorld=w.step;',"""  const w=phys.world,stepWorld=w.step;
  const hits=w.intersectionWithShape;
  w.intersectionWithShape=function(...args){if(perf.scan)perf.count++;return hits.apply(this,args)};
  const perf=globalThis.__yard105_perf={count:0,scan:false};""")
 s=one(s,'      lastInput=[io.read()',"""      Object.assign(perf,{count:0,scan:false,cmd:null,snapshot:null,interlock:0,obstacle:0,safety:0,native:0});
      lastInput=[io.read()""")
 s=one(s,'      observe();','      capture();observe();')
 t=s.index('// This block runs inside')
 tail=s[s.rindex('} catch (e) {'):]
 capture=(P/'capture.js').read_text()+'\n'+(H/'census.js').read_text()
 if scene in ('ride','repeat'):
  capture=one(capture,'const a=status();','''const coach=readout("m02Coach");
    if(coach){
      label105=coach.phase;
      assert(coach.receiver&&!coach.donor&&coach.shaft===null);
      log105.push({n:report.ticks,label:label105,dt:step,solves:worldSteps,active:s.active,fallback:s.fallback,g:g.fallbacks,
        pins:s.buffers,keys:old.length,counts:counts(),reads:s.queries,queries:perf.count,s:coach.s,v:coach.v,brake:coach.brake,
        seat:coach.seat.phase,lock:coach.lock,door:coach.door,ground:phys.grounded,
        ms:{step:dtWall,cpu:dtCPU,interlock:perf.interlock,obstacle:perf.obstacle,safety:perf.safety,native:perf.native}});
      return;
    }
    const a=status();''')
  routed=s[t:s.rindex('} catch (e) {')].replace("report.state='PASS_'+lane.toUpperCase();","report.evidence=scope.vehicles.passenger.evidence;finish105();")
 elif scene in ('near','walk','brake'):
  prefix=s[t:s.index('  const mineStart=status().mine;')]
  route=(P/'native-near.js').read_text() if scene=='near' else (H/'walk.js').read_text()
  if scene=='brake':
   route=(P/'native-near.js').read_text().replace('status().v>0,250','status().v>.65,300')
   route=one(route,"    label105='braking';tick(8,4);","    label105='braking';stepUntil('emergency stop',()=>status().v===0,90,4);tick(8,4);")
  routed=prefix+"    census107('platform');\n"+route+'\n  }\n}\n'
 else:
  routed=(P/'native-far.js').read_text()
  routed=routed[:routed.index("  label105='pin-fault'")]+"  finish105();\n"
  routed=one(routed,"  tick(108,6);","  tick(108,6);census107('steady');")
 s=s[:t]+capture+'\n'+routed+'\n'+tail
 if scene!='near':
  s=one(s,'  const hits=w.intersectionWithShape;',"""  const meter107=(await mod("world/p0-trace55")).traceFrames55(w,{},()=>true);
  const hits=w.intersectionWithShape;""")
  s=one(s,'      const cpu0=process.threadCpuUsage()', '      meter107.begin();const cpu0=process.threadCpuUsage()')
  s=one(s,'      capture();observe();','      capture();log105.at(-1).qp=meter107.totals();observe();')
 if scene in ('far','walk','brake','repeat'):
  s=one(s,'  const hits=w.intersectionWithShape;',"""  const pipeline107=w.physicsPipeline,solve107=pipeline107.step;
  pipeline107.step=function(...a){const start=performance.now();try{return solve107.apply(this,a)}
    finally{perf.solver=performance.now()-start;perf.calls++}};
  const hits=w.intersectionWithShape;""")
  s=one(s,'      meter107.begin();','      perf.calls=0;meter107.begin();')
  s=one(s,'log105.at(-1).qp=meter107.totals();','log105.at(-1).qp=meter107.totals();assert.equal(perf.calls,1);log105.at(-1).ms.solver=perf.solver;')
 put(out/'yard.mjs',s.encode())
 for f in ('input.json','host.ts'):put(out/f,(N/f).read_bytes())
 env={'HOME':str(out),'PATH':os.environ['PATH'],'LANG':'C.UTF-8','GOMAXPROCS':'2','OPENBLAS_NUM_THREADS':'1','OMP_NUM_THREADS':'1'}
 argv=['nice','-n','14','node',str(out/'yard.mjs'),str(root),str(pkg/'web'),str(F/'field-habitat-v1/districts.json'),str(F/'flora.json'),str(E)]
 start=time.monotonic()
 with (out/'log').open('xb') as f:
  p=subprocess.run(argv,stdout=f,stderr=f,cwd=root,env=env)
 print(name,p.returncode,(out/'log').read_text()[-1100:],flush=True)
 p.check_returncode()
 assert identity(inventory(root))==actual and source(S)==fs
 rec=json.loads((out/'complete.local.json').read_bytes())
 assert rec['state']=='MEASURED' and rec['probe']['quality']==2
 save(out/'run.json',dict(source=actual,driver=file(out/'yard.mjs'),observations=file(out/'readings.json'),entry=WEB,variant=which,scene=scene,seconds=round(time.monotonic()-start,2),status=rec['state'],ticks=rec['ticks'],legacy=rec['legacyInput'],test=rec['test']))
if __name__=='__main__':run(*sys.argv[8:11])
