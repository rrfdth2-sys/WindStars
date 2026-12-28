"""Rebuild an independent K-only native diagnostic from the pinned host.
No renderer, shared render lock, persistent saves or game source transforms.
Requires the two pre-existing personal test inputs and original west.py/mjs.
"""
import hashlib, json, os, subprocess, sys, time
from pathlib import Path
assert __debug__
HOME=Path(__file__).resolve().parent
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
KROOT='3a8ccc194980a9706a8b7b443d3d3ccf09ccb30b82b38595d233e1b09fc1e7c9'
PIN={'west.py':'166483c876e1c3dc8b93681f5bdf31d9f9147e48a8d7f163921ddee2add7df3e',
     'west.mjs':'cf4b283c5a852e4515a0295ff4487bf564e857913f9a9d32d2137c0a66f64470'}
def prepare(c,westdir,a,k,short,inputs,seed,out,kind):
 assert kind in ('wake','rider')
 assert not out.exists() and out.parent.is_dir()
 assert not os.environ.get('WS_WEST_PAIRS')
 for p,h in PIN.items():assert sha(westdir/p)==h
 assert sha(c/'run.py')=='e8e2a15b7e540a72fcfa2afa9c4a7d3ab3bfe3054c5fd942307008bd49840a40'
 sys.path.insert(0,str(westdir))
 os.environ['WS_127_CHECK']=str(c)
 import west
 root,m=west.prepare(a,k,short,out,'K')
 assert m['source']==KROOT and m['native']=='9b87e1997312a10e508b9b64556ce19287a47ca4f161c4d4346191f1bab1bc9d'
 assert sha(out/'yard.mjs')==m['native']
 # Use the previous bootstrap, controls, restore, tick, pose and teardown.
 # The new scenario is independent of all prior west and Web acceptances.
 src=(out/'yard.mjs').read_text()
 src=west.sub(src,(westdir/'west.mjs').read_text(),(HOME/'common.mjs').read_text()+'\n'+(HOME/(kind+'.mjs')).read_text())
 src=west.sub(src,'report.caseName="west";','report.caseName="'+kind+'";')
 if kind=='rider':
  # Count actual diagnostic publications in the simulated DOM. All writes
  # come from game code and are forwarded verbatim.
  src=west.sub(src,'const nodes=[];class Element {','const liftWrites72=[];const nodes=[];class Element {')
  src=west.sub(src,'  dataset = {};',"""  dataset = new Proxy({}, {set(obj,key,value){
    if(key==='m02LiftRide')liftWrites72.push([report.ticks+1,sha(value)])
    return Reflect.set(obj,key,value)
  }});""")
 if kind=='wake':
  src=west.sub(src,'const originStation="tide";','const originStation="high";')
  src=west.sub(src,'low platform seed','high platform seed')
  origin='  (await mod("world/sealed-cells")).armSealedCells(phys,canvas);'
  src=west.sub(src,origin,(HOME/'inside.mjs').read_text()+'\n'+origin)
 for bad in ('__inject','__before121','setTranslation(','setEnabled(','setNextKinematic','shaft.request(','control.command(','.box(','transform(src,id)','setVelocity('):
  assert bad not in src,bad
 assert src.count('game.warp(')==1 and 'game.warp=()=>assert.fail' in src
 (out/'yard.mjs').write_text(src)
 m['host']=m.pop('native')
 m['native']=sha(out/'yard.mjs')
 m['kind']=kind
 m['sources']={x.name:sha(x) for x in [HOME/'native.py',HOME/'common.mjs',HOME/(kind+'.mjs')]+([HOME/'inside.mjs'] if kind=='wake' else [])}
 return root,m,west
def execute(c,westdir,a,k,short,inputs,seed,out,kind):
 os.umask(0o077)
 # Idle scheduler and one CPU only. Never open or wait on the UI lock.
 assert os.sched_getscheduler(0)==os.SCHED_IDLE and os.getpriority(os.PRIO_PROCESS,0)==19
 assert len(os.sched_getaffinity(0))==1
 root,m,west=prepare(c,westdir,a,k,short,inputs,seed,out,kind)
 cmd=['node','--v8-pool-size=1',out/'yard.mjs',root,a/'runner/web',inputs/'field-habitat-v1/districts.json',inputs/'flora.json',seed]
 env=dict(HOME=str(out),PATH=os.environ['PATH'],LANG='C.UTF-8',NODE_ENV='production',
          GOMAXPROCS='1',OPENBLAS_NUM_THREADS='1',OMP_NUM_THREADS='1',RAYON_NUM_THREADS='1',UV_THREADPOOL_SIZE='1')
 m.update(cpuCount=len(os.sched_getaffinity(0)),nice=19,scheduler='SCHED_IDLE',node=subprocess.check_output(['node','-v'],text=True).strip())
 (out/'meta.json').write_text(json.dumps(m,indent=1)+'\n')
 t=time.monotonic()
 with (out/'run.log').open('x') as log:
  p=subprocess.run(cmd,cwd=root,env=env,stdout=log,stderr=subprocess.STDOUT,timeout=1140 if kind=='wake' else 240)
 m.update(seconds=round(time.monotonic()-t,3),code=p.returncode)
 assert west.rootsha(west.inventory(root))==m['source']
 (out/'meta.json').write_text(json.dumps(m,indent=1)+'\n')
 print((out/'run.log').read_text()[-1200:],flush=True)
 p.check_returncode()
 assert west.j(out/'complete.local.json')['state']==kind.upper()+'_RECORDED'
if __name__=='__main__':
 assert len(sys.argv)==10
 execute(*[Path(s).resolve() for s in sys.argv[1:-1]],sys.argv[-1])
