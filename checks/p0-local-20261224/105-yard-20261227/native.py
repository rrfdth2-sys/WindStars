"""Use the verified R8 native world driver in isolated folders. Instrument only execution copies."""
import sys,os,hashlib,json,subprocess,shutil,time
from pathlib import Path
if not __debug__:raise SystemExit('use Python assertions')
os.umask(0o077)
A,L,S,N,F,E=[Path(x).resolve() for x in sys.argv[1:7]]
sys.path.insert(0,str(A))
from prepare import source,inventory,identity,file,sha,save,put,verify,WEB,SOURCE
H=Path(__file__).resolve().parent
def one(s,a,b):
 assert s.count(a)==1,(a,s.count(a))
 return s.replace(a,b)
def run(which,scene,name):
 assert which in ('A','B') and scene in ('far','near','off')
 out=L/name
 out.mkdir()
 fs=source(S)
 assert file(N/'yard.mjs')=='0c7e3cf9d843d37bf99bd7296421ac3ef39a27a060c56e1323c90e921188ea83'
 assert file(N/'host.ts')=='ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef'
 assert file(N/'input.json')=='490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6'
 root=S/'coach' if which=='A' else L/('off' if scene=='off' else 'on')/'coach'
 pkg=L/'stock'
 verify(pkg,WEB)
 actual=identity(inventory(root))
 if which=='B':
  receipt=json.loads((root.parent/'candidate.json').read_bytes())
  assert actual==receipt['candidate']
 else:assert actual==SOURCE
 s=(N/'yard.mjs').read_text()
 s=one(s,'6306e2c92ceeb58afcafb48e907a004604f6ceb8d1e72b531671c0e893af7d56',WEB)
 s=one(s,SOURCE,actual)
 if which=='B':
  a=s.index(',changes:')+len(',changes:'); b=s.index(',\n  scope: field',a);changes=json.loads(s[a:b])
  for k,(u,v) in receipt['changed'].items():changes[k]=v
  s=s[:a]+json.dumps(changes,separators=(',',':'))+s[b:]
  if scene!='off':
   s=one(s,'const flags = {','const flags = {PRIVATE_P0_IDLE_105:"1",')
   s=one(s,'const allow={','const allow={"VITE_WS_PRIVATE_P0_IDLE_105":"1",')
 s=one(s,'  plugins: [','  plugins: [\n'+(H/'hooks.js').read_text()+',')
 s=one(s,'const lane="ride";','const lane='+json.dumps(scene)+';')
 if scene!='near':
  grass=(A/'entry.mjs').read_text()
  start=grass.index('const testSeed=');end=grass.index('const {chromium}',start)
  a=s.index('  if(lane!=="survey"');b=s.index('  const old = ',a)
  s=s[:a]+'  {\n'+grass[start:end]+'for(const [name,val] of legacy)localStorage.data.set(name,val);\n  }\n'+s[b:]
  s=one(s,'assert(initial&&old.length===8)','assert(initial===null&&old.length===8)')
 s=one(s,'  const w=phys.world,stepWorld=w.step;',"""  const w=phys.world,stepWorld=w.step;
  const hits=w.intersectionWithShape;
  w.intersectionWithShape=function(...args){if(perf.scan)perf.count++;return hits.apply(this,args)};
  const perf=globalThis.__yard105_perf={count:0,scan:false};""")
 s=one(s,'      lastInput=[io.read()',"""      Object.assign(perf,{count:0,scan:false,cmd:null,snapshot:null,interlock:0,obstacle:0,safety:0,native:0});
      lastInput=[io.read()""")
 s=one(s,'      observe();','      capture();observe();')
 t=s.index('// This block runs inside')
 tail=s[s.rindex('} catch (e) {'):]
 if scene=='near':
  prefix=s[t:s.index('  const mineStart=status().mine;')]
  routed=prefix+(H/'native-near.js').read_text()+'\n  }\n}\n'
 else:
  routed=(H/'native-far.js').read_text()
  if name.startswith('stress-'):
   routed=one(routed,"  label105='pin-fault';",(H/'stress.js').read_text()+"  label105='pin-fault';")
 s=s[:t]+(H/'capture.js').read_text()+'\n'+routed+'\n'+tail
 put(out/'yard.mjs',s.encode())
 for f in ('input.json','host.ts'):put(out/f,(N/f).read_bytes())
 env={'HOME':str(out),'PATH':os.environ['PATH'],'LANG':'C.UTF-8','GOMAXPROCS':'2','OPENBLAS_NUM_THREADS':'1','OMP_NUM_THREADS':'1'}
 argv=['nice','-n','12','node',str(out/'yard.mjs'),str(root),str(pkg/'web'),str(F/'field-habitat-v1/districts.json'),str(F/'flora.json'),str(E)]
 start=time.monotonic()
 with (out/'log').open('xb') as f:
  p=subprocess.run(argv,stdout=f,stderr=f,cwd=root,env=env)
 print(name,p.returncode,(out/'log').read_text()[-1100:],flush=True)
 p.check_returncode()
 assert identity(inventory(root))==actual and source(S)==fs
 rec=json.loads((out/'complete.local.json').read_bytes())
 assert rec['state']=='MEASURED'
 save(out/'run.json',dict(source=actual,driver=file(out/'yard.mjs'),observations=file(out/'readings.json'),entry=WEB,variant=which,scene=scene,seconds=round(time.monotonic()-start,2),status=rec['state'],ticks=rec['ticks'],legacy=rec['legacyInput'],test=rec['test']))
if __name__=='__main__':run(*sys.argv[7:10])

