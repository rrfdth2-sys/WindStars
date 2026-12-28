"""Serial native UI trial, no browser. Use the original pinned private inputs only.
A K SHORT INPUTS SEED OUT LABEL, see README.zh-CN.md. Never writes to the game.
"""
import sys, os, json, subprocess, fcntl, time, tempfile, shutil, hashlib
from pathlib import Path
assert __debug__
here=Path(__file__).resolve().parent
C=Path(os.environ.get('WS_127_CHECK',here.parent/'p0-127-motion-20261228')).resolve()
assert hashlib.sha256((C/'run.py').read_bytes()).hexdigest()=='e8e2a15b7e540a72fcfa2afa9c4a7d3ab3bfe3054c5fd942307008bd49840a40'
sys.path.insert(0,str(C))
import run
from run import j,sha,rootsha,inventory,sub
A='c904e5237d2bdf7475369a4d2f63e4f299c8aaa3604ed359727206854fd96513'
K='3a8ccc194980a9706a8b7b443d3d3ccf09ccb30b82b38595d233e1b09fc1e7c9'
DRIVERS={A:'d81c32a425e5461fb87ef5bf2d5e0ec4fe9532d912d92e464bec160745a1e931',K:'b154aaad98e267ef0003f3cd73f6cd415ceb84ec93d9546b91b3af73d81ee750'}
def splice(src,a,b,body=''):
 assert src.count(a)==src.count(b)==1
 return src[:src.index(a)]+body+src[src.index(b,src.index(a)):]
def prepare(a,k,short,out,label,clock=None):
 assert label in ['A','K','UI']
 assert (clock is None)==(label=='K' or os.environ.get('WS_WEST_PAIRS')=='1')
 game={'A':a,'K':k,'UI':k}[label]
 root=game/'coach'
 auth={'VITE_WS_PRIVATE_P0_RAIL_127':'1','VITE_WS_PRIVATE_P0_TIDE_127K':'1'}
 assert j(k/'result.json')['observed']['effective']==j(a/'result.json')['observed']['effective']|auth
 assert [len(j(d/'result.json')['observed']['effective'])for d in [a,k]]==[55,57]
 for d,want in [(a,A),(k,K)]:
  contents=inventory(d/'coach')
  assert len(contents)==854 and rootsha(contents)==want
 meta=run.make(short,a,game,out,'short')
 assert meta['driver']==DRIVERS[meta['source']] and meta['flags']==(auth if label!='A' else {})
 driver=out/'yard.mjs'
 src=driver.read_text()
 # Use existing originStation=tide branch before prepareV2Copy/restore. No warp after restore.
 src=sub(src,'const originStation="high";','const originStation="tide";')
 src=sub(src,'high platform seed','low platform seed')
 src=sub(src,'report.caseName="positive";','report.caseName="west";')
 # Strip the original obstruction test and all instrumentation transforms.
 # Read the real inputs, physics, UI and animation loop. Only counters remain.
 src=splice(src,'      transform(src,id) {',"      enforce: 'pre',")
 src=splice(src,'  const blank121=', 'phys = new Physics();',"  const rapier=(await import(pathToFileURL(es).href)).default;\n  ")
 src=sub(src,'globalThis.__r121.ShapeType.TriMesh','rapier.ShapeType.TriMesh')
 src=splice(src,'  const C127=globalThis.__r121.Collider.prototype','  const w=phys.world,stepWorld=w.step;')
 src=sub(src,'dryRail: () => {globalThis.__inject121?.();return goodWeather}','dryRail: () => goodWeather')
 src=splice(src,'// This block runs inside the pinned C03 yard harness.',"} catch (e) {\n  console.error(e.stack", (here/'west.mjs').read_text()+'\n')
 # Freeze the two brake contacts using K's observed input times. Do not
 # trigger on A's one-step-later occupancy. All physical reads stay live.
 if os.environ.get('WS_WEST_PAIRS')=='1':
  assert clock is None
  paired=(here/'pairs.mjs').read_text()
  src=splice(src,"  dwell('brake-held',6)","  checks.messages=messages",paired)
  meta['pairs']=sha(paired.encode())
 if clock is not None:
  ref=j(clock/'complete.local.json')
  assert ref['state']=='WEST_UI_RECORDED' and ref['source']==K
  assert j(clock/'meta.json')['test']==sha((here/'west.mjs').read_bytes())
  marks={x['k']:x['n']for x in ref['west']['marks']}
  times={}
  for tag,code in [('enter-out','KeyS'),('enter-back','KeyW')]:
   at=marks[tag]
   assert isinstance(at,int)and 0<at<3000
   assert {'after':at,'code':code,'down':True}in ref['west']['inputs']
   times[tag]=at
   src=sub(src,"run('"+tag+"',()=>points().real.occupied,","run('"+tag+"',()=>report.ticks==="+str(at)+",")
  meta['replayBrakeAfter']=times
 for mark in ['.box(', 'nativeThrow(', 'shaft.request(', 'control.command(', 'setTranslation(', 'transform(src,id)', '__inject121','__before121']:
  assert mark not in src,mark
 assert src.count('game.warp(')==1
 if label=='UI':
  from feedback import stage
  src=stage(root,out,src,meta)
 driver.write_text(src)
 return root,meta|dict(native=sha(src.encode()),test=sha((here/'west.mjs').read_bytes()),label=label)
def execute(a,k,short,inputs,seed,out,label,clock=None):
 os.umask(0o077)
 assert out.parent.is_dir() and not out.exists()
 assert shutil.disk_usage(out.parent).free>128*1024**2
 root,meta=prepare(a,k,short,out,label,clock)
 env=dict(HOME=str(out),PATH=os.environ['PATH'],LANG='C.UTF-8',NODE_ENV='production',
          GOMAXPROCS='1',OPENBLAS_NUM_THREADS='1',OMP_NUM_THREADS='1',RAYON_NUM_THREADS='1',UV_THREADPOOL_SIZE='1')
 tmp=Path(tempfile.gettempdir())
 cmd=['nice','-n','17','node',out/'yard.mjs',root,a/'runner/web',inputs/'field-habitat-v1/districts.json',inputs/'flora.json',seed]
 print('waiting for shared test slot',label,flush=True)
 with open(tmp/'windstars-render-serial.lock','a')as lock:
  fcntl.flock(lock,fcntl.LOCK_EX)
  assert not list(tmp.glob('playwright-artifacts-*'))
  print('starting',label,meta['source'],flush=True)
  if label=='UI' and 'pairs' not in meta:
   test=subprocess.run(['nice','-n','17','node','--max-old-space-size=768',here/'typecheck.mjs',root,out],cwd=root,env=env,stdout=subprocess.PIPE,timeout=100,check=True)
   (out/'types.json').write_bytes(test.stdout)
   print('typescript',test.stdout.decode().strip(),flush=True)
  t=time.monotonic()
  with (out/'run.log').open('w') as log:
   p=subprocess.run(cmd,cwd=root,env=env,stdout=log,stderr=subprocess.STDOUT,timeout=360)
  meta.update(seconds=round(time.monotonic()-t,3),code=p.returncode)
 (out/'meta.json').write_text(json.dumps(meta,indent=1)+'\n')
 print((out/'run.log').read_text()[-1800:],flush=True)
 p.check_returncode()
 assert rootsha(inventory(root))==meta['source']
 assert j(out/'complete.local.json')['state']=='WEST_UI_RECORDED'
if __name__=='__main__':
 assert len(sys.argv)in (8,9)
 execute(*[Path(x).resolve()for x in sys.argv[1:7]],sys.argv[7],Path(sys.argv[8]).resolve() if len(sys.argv)==9 else None)
