"""Instrument the pinned P0-121 boundary run without altering refresh/solve behavior."""
from pathlib import Path
import hashlib,sys,subprocess,os,json,shutil,time
assert __debug__
here=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
def make(src,base,root,dest):
 y=(src/'yard.mjs').read_bytes()
 assert sha(y)=='50d027c425c12510a120e59cd95e16d21c96bcf8a6df200cd8998ef50e054db3'
 t=y.decode()
 def sub(a,b):
  nonlocal t
  assert t.count(a)==1,a
  t=t.replace(a,b)
 meta=json.loads((base/'result.json').read_bytes())
 on=root!=base/'coach'
 def tree(root):
  h=hashlib.sha256()
  for f in sorted([f for sub in root.iterdir() if sub.name!='node_modules' for f in ([sub] if sub.is_file() else sub.rglob('*')) if f.is_file()],key=lambda f:f.relative_to(root).as_posix()):
   assert not f.is_symlink()
   h.update(f.relative_to(root).as_posix().encode()+b'\0'+f.read_bytes()+b'\0')
  return h.hexdigest()
 digest=tree(root)
 assert tree(base/'coach')==meta['source']=='c904e5237d2bdf7475369a4d2f63e4f299c8aaa3604ed359727206854fd96513'
 if on:
  assert digest==json.loads((root.parent/'result.json').read_bytes())['source']!=meta['source']
  sub('source:"'+meta['source']+'"','source:"'+digest+'"')
  sub('const flags = {','const flags = {\n  PRIVATE_P0_RETURN_123:"1",')
  sub('const allow={','const allow={"VITE_WS_PRIVATE_P0_RETURN_123":"1",')
 sub('const trace121=true;', 'const trace121=false;')
 sub('  (await mod("world/sealed-cells")).armSealedCells(phys,canvas);', (here/'clock.js').read_text())
 sub('  tick(48,6);','  clocks123.length=0;\n  tick(48,6);')
 sub('  const shortN=events121.length;', '''  const shortN=events121.length;
  assert.equal(clocks123.length,tail[0]-beg121[0]);
  flush('clock123.json',{inventory:stock123,clocks:clocks123,simulated:report.ticks/60});''')
 dest.mkdir()
 (dest/'yard.mjs').write_text(t)
 for k,h in [('host.ts','ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef'),('input.json','490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6')]:
  assert sha((src/k).read_bytes())==h
  shutil.copyfile(src/k,dest/k)
 return dict(source=digest,driver=sha(t.encode()),on=on)
if __name__=='__main__':
 src,base,new,inp,seed,out=map(lambda p: Path(p).resolve(),sys.argv[1:7])
 for lane in sys.argv[7:]:
  d=out/lane;root=base/'coach' if lane.startswith('A') else new
  meta=make(src,base,root,d)
  env=dict(HOME=str(d),PATH=os.environ['PATH'],LANG='C.UTF-8',NODE_ENV='production',GOMAXPROCS='1',OPENBLAS_NUM_THREADS='1',OMP_NUM_THREADS='1',RAYON_NUM_THREADS='1',UV_THREADPOOL_SIZE='1')
  start=time.monotonic()
  print(lane,meta,os.getloadavg(),flush=True)
  meta['loadStart']=os.getloadavg()
  with open(d/'run.log','w') as f:
   q=subprocess.run(['nice','-n','19','node',d/'yard.mjs',root,base/'runner/web',inp/'field-habitat-v1/districts.json',inp/'flora.json',seed],cwd=root,env=env,stdout=f,stderr=subprocess.STDOUT)
  meta.update(seconds=time.monotonic()-start,loadEnd=os.getloadavg(),code=q.returncode)
  (d/'meta.json').write_text(json.dumps(meta))
  print(lane,meta['seconds'],q.returncode,(d/'run.log').read_text()[-540:],flush=True)
  q.check_returncode()
