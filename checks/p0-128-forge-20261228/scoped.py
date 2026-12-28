"""Compare exact selected-collider tests in the same pinned 63 host.
Count direct collider rays separately from direct shape intersections."""
from pathlib import Path
import sys,json,os,fcntl,tempfile,shutil,time,subprocess
import driver
from run import j,sha,sub
from verify import export
assert __debug__
def instrument(template,base,game,d,kind):
 assert kind=='short'
 data=driver.configure(template,base,game,d,kind)
 f=d/'yard.mjs'
 s=sub(f.read_text(),'  let narrow127=0;', '''  let narrow127=0,rays133=0;
  const R133=globalThis.__r121.Collider.prototype,shot133=R133.castRay;
  R133.castRay=function(...args){rays133++;return shot133.apply(this,args)};''')
 s=sub(s,"flush('perf127.json',{rows:perf127,", "flush('perf127.json',{rays133,rows:perf127,")
 f.write_text(s);data['driver']=sha(s.encode());return data
def check(dest,*dirs):
 assert not dest.exists()
 aggregate=dirs[0].parent/'combined.json'
 export(aggregate,dirs)
 data=j(aggregate)
 assert len(dirs)%2==0
 ids=[r['source']for r in data['runs']]
 assert ids==ids[::-1]and len(set(ids))*2==len(ids)
 for i,(d,q)in enumerate(zip(dirs,data['runs'],strict=True)):
  q['directRays']=j(d/'perf127.json')['rays133']
  if i>=len(ids)//2:assert data['runs'][-1-i]['directRays']==q['directRays']
  print(d.name,'queries',q['queries'],'shapes',q['direct'],'rays',q['directRays'],'trees',q['builds'])
 data['units']+=' Direct column = Collider.intersectsShape only. Collider.castRay listed as directRays for the complete trace including probes.'
 dest.write_text(json.dumps(data,indent=1)+'\n')
def run(base,template,inputs,seed,work,dest,*roots):
 assert work.parent.is_dir()and not work.exists()and not dest.exists()
 assert len({x.name for x in roots})==len(roots)
 work.mkdir(mode=0o700)
 driver.run.make=instrument
 tmp=Path(tempfile.gettempdir())
 print('waiting for measured run',work.name,flush=True)
 queue=[];finished=[];errors=[]
 with (tmp/'windstars-render-serial.lock').open('a')as f:
  fcntl.flock(f,fcntl.LOCK_EX)
  assert shutil.disk_usage(work).free>500*2**20
  for root in roots:
   if root.name!='kin':
    with (work/(root.name+'.tsc.log')).open('w')as log:
     rc=subprocess.run(['nice','-n','10','node','node_modules/typescript/bin/tsc','--noEmit'],cwd=root/'coach',stdout=log,stderr=subprocess.STDOUT).returncode
    if rc:errors.append(root.name);continue
   queue.append(root)
  for i,root in enumerate(queue+list(reversed(queue))):
   if root.name in errors:continue
   assert not list(tmp.glob('playwright-artifacts-*'))
   out=work/(root.name+str(1+int(i>=len(queue))))
   print(time.strftime('%H:%M:%S',time.gmtime()),out.name,flush=True)
   try:driver.run.run(base,root,template,inputs,seed,out)
   except (AssertionError,subprocess.CalledProcessError)as e:
    errors.append(root.name);print('FAIL',root.name,e,flush=True);continue
   finished.append(out)
   assert not list(tmp.glob('playwright-artifacts-*'))
 assert not errors,errors
 check(dest,*finished)
if __name__=='__main__':
 os.umask(0o077)
 args=sys.argv[1:];f=check if args[0]=='check'else run
 f(*map(lambda x:Path(x).resolve(),args[1:]if f==check else args))
