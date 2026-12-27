"""Independent 63/123 fixed-input comparison with a 120-step stopped tail.
The private source and unredacted records must stay on the authorized machine.
"""
import sys,os,subprocess,hashlib,json,time,runpy
from pathlib import Path
assert __debug__
K,Y,A,B,I,seed,output=map(lambda p:Path(p).resolve(),sys.argv[1:8])
H=lambda x:hashlib.sha256(x).hexdigest()
read=lambda p:json.loads(p.read_bytes())
maker=runpy.run_path(str(K/'driver.py'))['make']
assert read(B/'result.json')['source']=='01dcbfcb86af6e071fe342455fe9afc7a10313e639f6965b3fc7d918576e03e4'
for lane in sys.argv[8:]:
 assert lane in ('NA','NB')
 d=output/lane
 root=(B if lane=='NB' else A)/'coach'
 meta=maker(Y,A,root,d)
 src=d/'yard.mjs'
 assert meta['driver']==['89168a11e9ebc45beb285118b28b70dd5205a58609b6aefea120d660fa0f2d98','e06fd4d9d0a8bf2f1cf8b66f1679906c48b47fb7c253b494d93fe03eede12e5b'][lane=='NB']
 t=src.read_text()
 def sub(a,b):
  global t
  assert t.count(a)==1,a
  t=t.replace(a,b)
 sub('  tick(24,6);','  tick(120,6);')
 sub('let worldSteps=0;','let worldSteps=0,solveCpuUs;')
 sub('worldSteps++;const t0=performance.now();','worldSteps++;const c0=process.threadCpuUsage(),t0=performance.now();')
 sub('solveWall=performance.now()-t0','solveWall=performance.now()-t0;const c=process.threadCpuUsage(c0);solveCpuUs=c.user+c.system')
 sub('solveUs:Math.round(solveWall*1000),','solveUs:Math.round(solveWall*1000),solveCpuUs,')
 sub('  const tail=prev121();',"""  const tail=prev121();
  const fp=feet(game.p,true);
  flush('support.json',{foot:fp,ret:readout('m02ReturnClosed')?.physicalObjects,seat:rail.mounted(),active:p0().active,role:d.m02DualActive});""")
 # Avoid diagnostic queries in the measured interval and before barrier checks.
 sub("  const fp=feet(game.p,true);\n  flush('support.json',{foot:fp,ret:readout('m02ReturnClosed')?.physicalObjects,seat:rail.mounted(),active:p0().active,role:d.m02DualActive});","")
 sub("  report.state='BARRIERS_REQUIRED';","""  const fp=feet(game.p,true);
  flush('support.json',{foot:fp,seat:rail.mounted(),active:p0().active,role:d.m02DualActive});
  report.state='BARRIERS_REQUIRED';""")
 src.write_text(t)
 meta.update(driver=H(src.read_bytes()),loadStart=os.getloadavg(),start=time.time())
 print('starting',lane,meta,flush=True)
 env=dict(HOME=str(d),PATH=os.environ['PATH'],LANG='C.UTF-8',NODE_ENV='production',GOMAXPROCS='1',OPENBLAS_NUM_THREADS='1',OMP_NUM_THREADS='1',RAYON_NUM_THREADS='1',UV_THREADPOOL_SIZE='1')
 with open(d/'run.log','w') as f:
  p=subprocess.run(['nice','-n','19','node',src,root,A/'runner/web',I/'field-habitat-v1/districts.json',I/'flora.json',seed],cwd=root,env=env,stdout=f,stderr=subprocess.STDOUT)
 meta.update(end=time.time(),loadEnd=os.getloadavg(),code=p.returncode)
 (d/'meta.json').write_text(json.dumps(meta))
 print('ending',lane,meta,(d/'run.log').read_text()[-480:],flush=True)
 p.check_returncode()
