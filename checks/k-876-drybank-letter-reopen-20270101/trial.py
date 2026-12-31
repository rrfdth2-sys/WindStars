"""Prepare an isolated QA driver from pinned, previously reviewed inputs. No product file changes."""
import sys,os,math,statistics,lzma,hashlib,tempfile,subprocess,json
from pathlib import Path
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
prev=here.parent/'k-876-drybank-letter-web-20261231'
orig=here.parent/'k-876-drybank-letter-20261231'
host=here.parent/'k-876-drybank-aerie-20261231'
def sha(b):return hashlib.sha256(b).hexdigest()
def load(p):return json.loads(p.read_bytes())
def h(p):return sha(p.read_bytes())
def pretty(o):return (json.dumps(o,indent=1,sort_keys=True,ensure_ascii=False)+'\n').encode()
def once(s,a,b):
 assert s.count(a)==1
 return s.replace(a,b)
def velocity(px):
 # Production gain for the observed 110px joystick. Estimate only. Rapier handles actual motion.
 u=min(1,(px/(110*.355)-.12)/.88)
 stride=u*(.74+.26*u)
 x=max(0,min(1,(stride-.56)/.28))
 return stride*(2.8+(4.62-2.8)*x*x*(3-2*x))/60
def prepare():
 assert h(prev/'SHA256SUMS')=='b8d4e1b4160b1dca2f037302c7884ee1ea3aea27595c4d89da1501df8fd39eb1'
 for row in (prev/'SHA256SUMS').read_text().splitlines():
  pin,n=row.split('  ');assert h(prev/n)==pin
 meta=load(prev/'entry.json');timer=load(prev/'timing.json')
 assert h(host/'once.py')==meta['leaseHost'] and h(orig/'visit.mjs')==timer['original']
 driver=(orig/'visit.mjs').read_bytes()
 # Replay the already audited 300-second staircase allowance verbatim.
 driver=once(driver,b'>1.2,200000)',b">1.2,label==='wooden-steps'?300000:200000)")
 assert sha(driver)==timer['candidate']
 # Move the same finger 2 px further on this straight climb. Release a little earlier to allow for touch latency.
 driver=once(driver,b"walk('wooden-steps',2,103.34,29,33,405)",b"walk('wooden-steps',2,103.64,31,33,405)")
 assert all(v in driver for v in (b'openDoc(true)',b'openDoc(false)',b'await closing.close()',b'await end()'))
 assert not any(k in driver for k in (b'page.reload(',b'page.goto(',b'.warp(',b'game.p.',b'.setTranslation(',b'page.keyboard'))
 runner=once((host/'once.py').read_bytes(),b"'1220s'",b"'1740s'")
 r=json.loads(lzma.decompress((prev/'web/receipt.json.xz').read_bytes()))
 frames=[f for f in r['frames']if f['n']>=157]
 q=lambda name:next(e for e in r['events']if e['name']==name)
 sec=[(b['at']-a['at'])/1000/(b['n']-a['n'])for a,b in zip(frames,frames[1:])]
 mean=statistics.mean(sec);p90=statistics.quantiles(sec,n=10)[8]
 lag=[g['up']-g['release']for g in load(prev/'web/result.json')['route']['strokes'][:2]]
 assert lag==[18,12]
 travel=[(64.68-60.33,28),(61.96-59.7,25),(62.65-60.33,28)]
 # Use the actual first journey up through the late stair frame without assuming any speedup.
 # Allow 65 extra steps on each remaining stick stroke for input latency and settling.
 # Window for three F presses, extra storage reads, two clean closes and one fresh restart.
 restSteps=math.ceil(sum(m/velocity(px)+65 for m,px in travel))+40
 prefix=math.ceil(q('hold')['ms']/1000)
 reserve=3*75+110+2*40+55
 predicted=prefix+math.ceil(mean*restSteps)+reserve
 slow=prefix+math.ceil(p90*restSteps)+reserve
 assert predicted<1740 and slow<1740,(predicted,slow)
 plan=dict(base='92d2975072b51261d7ae57630e7278f96e2d44e2',archive=meta['archive'],source=meta['source'],web=meta['web'],
  oldDriver=timer['original'],patchedTimer=timer['candidate'],driver=sha(driver),leaseHost=meta['leaseHost'],runner=sha(runner),
  previousSeconds=prefix,stepMeanS=mean,stepP90S=p90,observedReleaseLagSteps=lag,
  flatGroundEstimateMetresPerStep={str(n):velocity(n) for n in (25,28,29,31)},stairGesture=dict(px=31,cutZ=103.64,waitMs=300000),
  restSteps=restSteps,nonWalkingReserveS=reserve,meanBudgetS=predicted,slowBudgetS=slow,hardStopS=1740,
  limits='Planning estimates on the previous touch trace. No hardware FPS inference. No reduction to rendering quality, travel, or validation.')
 return plan,driver,runner
if __name__=='__main__':
 plan,driver,runner=prepare()
 if len(sys.argv)==1:sys.stdout.buffer.write(pretty(plan))
 else:
  assert len(sys.argv)==4 and plan==load(here/'plan.json')
  with tempfile.TemporaryDirectory(prefix='hearth-web-',dir=here.parent)as temp:
   d=Path(temp)
   (d/'visit.mjs').write_bytes(driver)
   (d/'once.py').write_bytes(runner)
   subprocess.run(['node','--check',d/'visit.mjs'],check=True)
   result=subprocess.run([sys.executable,'-Bu',d/'once.py',*sys.argv[1:]])
   raise SystemExit(result.returncode)
