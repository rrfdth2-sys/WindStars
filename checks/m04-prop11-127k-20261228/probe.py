"""A narrow append-only observation on the 397ac4d tea walk host. No game state injection."""
from pathlib import Path
import json,shutil,sys,os,hashlib,subprocess
assert __debug__
here=Path(__file__).resolve().parent
tea=here.parent/'m04-quay-127k-20261228'
prior='839c49a1a71ab1a818a5dc03d752d61ef85e645fce4a49cc5de691c0e5e5bab1'
base='572114b3de2a4056110772acecb389cb04c9700f63aa1541c565640d00f81c85'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def rootsha(d):
 files=sorted(str(p.relative_to(d)) for t in d.iterdir() if t.name!='node_modules' for p in ([t] if t.is_file() else t.rglob('*')) if p.is_file())
 assert len(files) in (854,856)
 h=hashlib.sha256()
 for f in files:h.update(f.encode()+b'\0'+(d/f).read_bytes()+b'\0')
 return h.hexdigest()
def run(host,cand,old,raw,seed,prev,dest,kind):
 os.umask(0o077)
 assert not dest.exists()
 for k,v in {'yard.mjs':'f369653c996f3996966d05f9f912010e103e51f1a13e08b30aed0982d38d1ba7','host.ts':'ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef','input.json':'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6'}.items():
  assert sha(host/k)==v
 assert sha(prev/'hold-input.json')=='913485dd7e6bd0c0dfb23897201dc106e8cbf591ee15f9ad2d2c20a85abe0fe9'
 assert sha(prev/'play.mjs')=='61a10595350d8336f9d7124b667e62b4b9a70671b3a9246ee8870672e114f040'
 assert len(os.sched_getaffinity(0))==1 and os.getpriority(os.PRIO_PROCESS,0)==19 and os.sched_getscheduler(0)==os.SCHED_IDLE
 root=cand/'coach';digest=rootsha(root)
 assert digest==json.loads((cand/'result.json').read_text())['source']
 if kind=='survey':assert digest==prior
 else:assert digest==json.loads((here/'stage.json').read_text())['candidate']
 src=(host/'yard.mjs').read_text()
 def one(a,b):
  nonlocal src
  assert src.count(a)==1,a
  src=src.replace(a,b)
 one('source:"'+prior+'"','source:"'+digest+'"')
 one('  const zone = valley(scene, phys, hall, far, collection);','  const zone = valley(scene, phys, hall, far, collection);\n'+(here/'survey.mjs').read_text())
 if kind!='survey':one('valley(scene, phys, hall, far, collection);','valley(scene, phys, hall, far, collection, initial);')
 one('  phys.stream(game.p);phys.world.updateSceneQueries();scene.updateMatrixWorld(true);','  phys.stream(game.p);phys.world.updateSceneQueries();scene.updateMatrixWorld(true);\n  surveyProp11()')
 script=(prev/'play.mjs').read_text()
 assert script.strip() in src
 if kind=='survey':
  one(script.strip(),'tick(24)\nreport.state="SURVEY"')
 else:
  assert kind in ('fast','normal','push')
  if kind=='push':
   one('const destination=[0,(await mod("land")).ground(0,115),115];','const destination=[45.32,3.2,75];')
   one('region:"windstars.base.site.meadow",layer:"L0",xyz:[0,0,0]','region:"windstars.base.site.quay",layer:"L0",xyz:[7.32,0,-11]')
   one('Joint K at original meadow.', 'Quay save under intended stone.')
   one('new Adventure(scene, phys, zone, noop)','new Adventure(scene, phys, zone, text=>messages.push([report.ticks+1,text]))')
  one('      snap121();','      snap121();sample11();')
  one(script.strip(),(here/'sample.mjs').read_text()+'\n'+((here/'push.mjs').read_text() if kind=='push' else script.strip()))
  if kind=='fast':one('Number(q[3])>6','Number(q[3])>4')
 assert src.count('game.warp(')==1 and 'game.warp=()=>assert.fail' in src and 'phys.warp=()=>assert.fail' in src
 for a in ('__inject','setTranslation(','setEnabled(','setNextKinematic','shaft.request(','control.command(','.box(','transform(src,id)','setVelocity(','setLinvel(','setAngvel(','game.p.set(','game.p.copy(','game.p.add('):assert a not in src,a
 dest.mkdir()
 for k in ('host.ts','input.json'):shutil.copyfile(host/k,dest/k)
 shutil.copyfile(prev/'hold-input.json',dest/'hold-input.json')
 (dest/'yard.mjs').write_text(src)
 env=dict(HOME=str(dest),PATH=os.environ['PATH'],LANG='C.UTF-8',NODE_ENV='production',GOMAXPROCS='1',OPENBLAS_NUM_THREADS='1',OMP_NUM_THREADS='1',RAYON_NUM_THREADS='1',UV_THREADPOOL_SIZE='1')
 cmd=['node','--v8-pool-size=1',dest/'yard.mjs',root,old/'runner/web',raw/'field-habitat-v1/districts.json',raw/'flora.json',seed]
 with (dest/'run.log').open('x') as log:
  proc=subprocess.run(cmd,cwd=root,env=env,stdout=log,stderr=subprocess.STDOUT,timeout=720)
 assert rootsha(root)==digest
 print((dest/'run.log').read_text()[-650:])
 proc.check_returncode()
 assert json.loads((dest/'complete.local.json').read_text())['state']==dict(survey='SURVEY',fast='ROUND_TRIP',normal='ROUND_TRIP',push='PUSH')[kind]
if __name__=='__main__':run(*(Path(s).resolve() for s in sys.argv[1:-1]),sys.argv[-1])
