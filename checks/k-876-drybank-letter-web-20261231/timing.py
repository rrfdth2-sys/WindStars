"""Dry-run an external QA-only timer change. Never starts the browser or modifies the archived driver."""
from lineage import *
import subprocess,tempfile,lzma,os
os.umask(0o077)
def prepare():
 check_source()
 original=(ref/'visit.mjs').read_bytes()
 patch=here/'stairs-wait.patch'
 record=read(here/'web/result.json')
 ticket=read(here/'web/lease.json')
 identity(ticket)
 rel=record['interruption']
 assert record['status']=='HOLD'and rel['reason']=='frame timeout wooden-steps-release'
 assert sha(original)==record['driver']==ticket['driver']
 old=b'>1.2,200000)'
 new=b">1.2,label==='wooden-steps'?300000:200000)"
 assert original.count(old)==1
 with tempfile.TemporaryDirectory(prefix='letter-timer-')as w:
  f=Path(w)/'visit.mjs'
  f.write_bytes(original)
  def git(*opts):
   subprocess.run(['git','apply','--no-index',*opts,str(patch)],cwd=w,check=True)
  git('--check');git()
  modified=f.read_bytes()
  assert modified==original.replace(old,new)
  subprocess.run(['node','--check','visit.mjs'],cwd=w,check=True)
  git('--reverse','--check');git('--reverse')
  assert f.read_bytes()==original
 # Compare time intervals on one page clock. This cannot establish how a later, live browser will behave.
 raw=lzma.decompress((here/'web/receipt.json.xz').read_bytes())
 assert sha(raw)==record['receiptSHA256']
 data=json.loads(raw)
 actions=[x for x in data['touch']if x['kind']=='pointermove']
 assert len(actions)==3
 frames=[x for x in data['frames']if x['at']>=actions[-1]['received']]
 crossing=next(x for x in frames if x['p'][2]<=rel['cutZ'])
 dt=crossing['at']-actions[-1]['received']
 assert dt==rel['pageMsFromTouchMoveToCrossing']and 200000<dt<300000
 assert b'1220s'in (prior/'once.py').read_bytes()
 result=dict(original=sha(original),candidate=sha(modified),patch=digest(patch),runner=digest(ref/'run.py'),
     applyAndReverse=True,nodeCheck=True,releaseCutZ=rel['cutZ'],moveSample=actions[-1]['n'],crossingSample=crossing['n'],
     pageElapsedMs=dt,previousMs=200000,candidateMs=300000,otherLegsMs=200000,unchangedWholeRunSeconds=1220,
     status='NOT RUN in browser. Only a syntax, diff, reversal and recorded page-clock comparison.',
     scope='External test driver only. No game, trajectory, control, save, lock or success-condition changes.')
 return result,modified
if __name__=='__main__':
 result,modified=prepare()
 if len(sys.argv)==2 and sys.argv[1]=='--stage':
  # The original run.py expects the same sibling directories as the a7a0a28 checkout.
  d=here.parent/'k-876-drybank-letter-test-only'
  d.mkdir()
  (d/'visit.mjs').write_bytes(modified)
  (d/'run.py').write_bytes((ref/'run.py').read_bytes())
  assert digest(d/'visit.mjs')==result['candidate']and digest(d/'run.py')==result['runner']
 else:assert len(sys.argv)==1
 sys.stdout.buffer.write(pretty(result))
