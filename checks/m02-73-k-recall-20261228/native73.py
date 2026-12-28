"""Local K-only short runs. Import the M02-72 pinned bootstrap. No browser."""
import os,sys,subprocess,time,hashlib,json
from pathlib import Path
assert __debug__
here=Path(__file__).resolve().parent
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def prepare(t,c,w,a,k,short,inputs,seed,out,case,candidate=None):
 assert sha(t/'native.py')=='24b5a9b30e5bd7ad95d505eb6aa4d08b10e83513322340d6a8fdcc6b3354ff08'
 sys.path.insert(0,str(t))
 import native
 root,m,west=native.prepare(c,w,a,k,short,inputs,seed,out,'rider')
 assert m['native']=='3d280e415c4ef688265853007940bbe5b3da4bffc7234d843ea5915a19f1a24b'
 src=(out/'yard.mjs').read_text()
 if candidate:
  import stage
  version=stage.check(k,candidate)
  root=candidate/'coach'
  src=west.sub(src,'source:"'+m['source']+'"','source:"'+version['source']+'"')
  m.update(source=version['source'],patch=version['patch'])
 scene=here/(case+'.mjs')
 if case=='walk':
  cut=(here/'low.mjs').read_text().split("board73('again')",1)
  assert len(cut)==2
  src=west.sub(src,'new CaveGuide(scene,world,phys);','const cave73=new CaveGuide(scene,world,phys);')
  src=west.sub(src,(t/'rider.mjs').read_text(),cut[0]+scene.read_text())
  m.update(low=sha(here/'low.mjs'))
 else:
  src=west.sub(src,(t/'rider.mjs').read_text(),scene.read_text())
 src=west.sub(src,'report.caseName="rider";','report.caseName="'+case+'";')
 if case in ('high','entry'):
  src=west.sub(src,'const originStation="tide";','const originStation="high";')
  src=west.sub(src,'low platform seed','high platform seed')
 if case=='entry':
  src=west.sub(src,'t.live&&!t.fault&&t.id===shaft.id',"t.live&&(!t.fault||n>104&&t.fault==='platform')&&t.id===shaft.id")
 if case=='high':
  # User-stop is the expected outcome of this separate high-side test only.
  src=west.sub(src,'t.live&&!t.fault&&t.id===shaft.id',"t.live&&t.fault===(n>80?'user-stop':'')&&t.id===shaft.id")
 if case=='low' and candidate:
  src=west.sub(src,"exit73('back')","exit73('back')\n"+(here/'standing.mjs').read_text())
  m.update(standing=sha(here/'standing.mjs'))
 assert src.count('game.warp(')==1 and 'game.warp=()=>assert.fail' in src
 for bad in ('__inject','__before121','setTranslation(','setEnabled(','setNextKinematic','shaft.request(','control.command(','.box(','transform(src,id)','setVelocity('):
  assert bad not in src,bad
 (out/'yard.mjs').write_text(src)
 m['riderHost']=m.pop('native')
 m.update(kind=case,native=sha(out/'yard.mjs'),scene=sha(scene))
 return root,m,west
def execute(t,c,w,a,k,short,inputs,seed,out,case,candidate=None):
 os.umask(0o077)
 assert os.sched_getscheduler(0)==os.SCHED_IDLE and os.getpriority(os.PRIO_PROCESS,0)==19 and len(os.sched_getaffinity(0))==1
 root,m,west=prepare(t,c,w,a,k,short,inputs,seed,out,case,candidate)
 cmd=['node','--v8-pool-size=1',out/'yard.mjs',root,a/'runner/web',inputs/'field-habitat-v1/districts.json',inputs/'flora.json',seed]
 env=dict(HOME=str(out),PATH=os.environ['PATH'],LANG='C.UTF-8',NODE_ENV='production',
          GOMAXPROCS='1',OPENBLAS_NUM_THREADS='1',OMP_NUM_THREADS='1',RAYON_NUM_THREADS='1',UV_THREADPOOL_SIZE='1')
 m.update(cpuCount=1,nice=19,scheduler='SCHED_IDLE',node=subprocess.check_output(['node','-v'],text=True).strip())
 (out/'meta.json').write_text(json.dumps(m,indent=1)+'\n')
 start=time.monotonic()
 with (out/'run.log').open('x') as log:
  p=subprocess.run(cmd,cwd=root,env=env,stdout=log,stderr=subprocess.STDOUT,timeout=360)
 m.update(seconds=round(time.monotonic()-start,3),code=p.returncode)
 assert west.rootsha(west.inventory(root))==m['source']
 (out/'meta.json').write_text(json.dumps(m,indent=1)+'\n')
 print((out/'run.log').read_text()[-1500:],flush=True)
 p.check_returncode()
 assert west.j(out/'complete.local.json')['state']==case.upper()+'_RECORDED'
if __name__=='__main__':
 assert len(sys.argv) in [11,12]
 execute(*[Path(s).resolve()for s in sys.argv[1:10]],sys.argv[10],Path(sys.argv[11]).resolve() if len(sys.argv)>11 else None)
