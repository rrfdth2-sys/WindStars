"""Run 63 -> 127 -> 127K -> 128 and its reverse serially.
Reserve the same local render-test lock only for this short CPU comparison."""
import sys,json,tempfile,time,fcntl,os,shutil
from pathlib import Path
import driver
from verify import export,j
assert __debug__
def run(base,rail,kin,forge,short,inputs,seed,work,dest):
 roots=[base,rail,kin,forge]
 expected=['c904e5237d2bdf7475369a4d2f63e4f299c8aaa3604ed359727206854fd96513',
    'ee12fd6e666a8eaa0afd9ff8323f11cd0c6200f6a7c898011c234d6a24bbd3f2',
    '3a8ccc194980a9706a8b7b443d3d3ccf09ccb30b82b38595d233e1b09fc1e7c9',
    'ee4ed1c6af9d0678d7e28449162f4f89f9136a052365979bdae3394412ab878e']
 assert [j(d/'result.json')['source']for d in roots]==expected
 tmp=Path(tempfile.gettempdir())
 assert work.parent.is_dir()and not work.exists()and not dest.exists()
 assert shutil.disk_usage(work.parent).free>256*2**20
 work.mkdir(mode=0o700)
 print(time.strftime('%H:%M:%S',time.gmtime()),'awaiting exclusive render-test slot',flush=True)
 completed=[]
 with open(tmp/'windstars-render-serial.lock','a')as lock:
  fcntl.flock(lock,fcntl.LOCK_EX)
  for i in [0,1,2,3,3,2,1,0]:
   d=work/(['A','B','K','KF'][i]+str(1+int(len(completed)>=4)))
   assert not list(tmp.glob('playwright-artifacts-*'))
   print(time.strftime('%H:%M:%S',time.gmtime()),'begin CPU',d.name,flush=True)
   driver.run.run(base,roots[i],short,inputs,seed,d)
   assert not list(tmp.glob('playwright-artifacts-*'))
   completed.append(d)
 export(dest,completed)
 data=j(dest)
 assert [r['source'] for r in data['runs']]==expected+expected[::-1]
if __name__=='__main__':
 os.umask(0o077)
 run(*map(lambda s:Path(s).resolve(),sys.argv[1:]))

