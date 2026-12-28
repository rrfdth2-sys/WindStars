"""Instrument surveyed mount arguments only. Use a separate world for actuator tests."""
from pathlib import Path
import sys,os,subprocess,json,struct
import run
from run import sub,j,sha
assert __debug__
here=Path(__file__).resolve().parent
def check(base,game,template,inputs,seed,d):
 meta=run.make(template,base,game,d,'short')
 src=(d/'yard.mjs').read_text()
 src=sub(src,"        if(id.endsWith('/src/physics.ts')){","""        if(id.endsWith('/cartography/m02-s43-carrier.ts')){
          once(' const {world}=o,paths=', ` if(o.bothArms&&globalThis.__mounts127)globalThis.__mounts127.push({id:o.id,make:(world:any,scene:any)=>createS43Carrier({...o,world,scene})});
 const {world}=o,paths=`);return s;
        }
        if(id.endsWith('/src/physics.ts')){""")
 src=sub(src,"const trace121=false;","globalThis.__mounts127=[];const trace121=false;")
 cut=src.index('  // Gather handles only before')
 tail=src.index('} catch (e) {\n  console.error(e.stack?.slice(0, 1200));')
 src=src[:cut]+"""  const mounts=globalThis.__mounts127;delete globalThis.__mounts127;
  await (await import('./carrier.mjs')).carrier({R:globalThis.__r121,T,scene,mounts,write:flush});
  report.state='S43_PROBED';
"""+src[tail:]
 (d/'yard.mjs').write_text(src)
 (d/'carrier.mjs').write_bytes((here/'carrier.mjs').read_bytes())
 env=dict(HOME=str(d),PATH=os.environ['PATH'],LANG='C.UTF-8',NODE_ENV='production',GOMAXPROCS='1',OPENBLAS_NUM_THREADS='1',OMP_NUM_THREADS='1',RAYON_NUM_THREADS='1',UV_THREADPOOL_SIZE='1')
 with (d/'run.log').open('w') as f:
  s=subprocess.run(['nice','-n','18','node',d/'yard.mjs',game/'coach',base/'runner/web',inputs/'field-habitat-v1/districts.json',inputs/'flora.json',seed],cwd=game/'coach',env=env,stdout=f,stderr=subprocess.STDOUT)
 print(d.name,(d/'run.log').read_text()[-550:]);s.check_returncode()
 assert j(d/'complete.local.json')['state']=='S43_PROBED'
 out=j(d/'carrier.json');out.update(source=meta['source'],probe=sha(src.encode()))
 return out
def compare(a,b,dest):
 l,r=[j(p/'carrier.json')for p in [a,b]]
 for k in ['fixedHash','count','batches','matrixBytes']:assert l[k]==r[k]
 for u,t in zip(l['result'],r['result'],strict=True):
  assert {k:v for k,v in u.items() if k!='bodies'}=={k:v for k,v in t.items() if k!='bodies'}
  assert u['bodies']==u['heads']*3==t['bodies']*3
 data=[(p/'matrices.local.bin').read_bytes()for p in [a,b]]
 for x,y in zip(data,[l,r]):assert sha(x)==y['matrices'] and len(x)==y['matrixBytes']
 def values(b):return memoryview(b).cast('f')
 diff=0;peak=0;translation=0
 for i,(x,y)in enumerate(zip(*map(values,data),strict=True)):
  if x!=y:
   diff+=1;peak=max(peak,abs(x-y))
   if i%16 in (12,13,14):translation=max(translation,abs(x-y))
 print('Matrix elements',len(data[0])//4,'changed',diff,'largest absolute delta',peak,'translation',translation)
 assert peak<.00001 and translation==0
 dest.write_text(json.dumps(dict(A=l,B=r,elements=len(data[0])//4,diff=diff,peak=peak,translation=translation),indent=1)+'\n')
if __name__=='__main__':
 if sys.argv[1]=='compare':compare(*map(Path,sys.argv[2:]))
 else:check(*[Path(x).resolve() for x in sys.argv[1:]])
