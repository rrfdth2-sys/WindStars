"""Compare fresh natural clocks without rescheduling any browser callback."""
import runpy
from score import *
from collections import Counter
test=runpy.run_path(str(Path(__file__).with_name('check-browser.py')))
def check(root):
 result=test['collect'](root,'fresh')
 for arm,d in [('A','realA-fresh-retry'),('E','realE-fresh-local')]:
  x=result[arm];r=test['read'](root/d/'fresh.json');a,b=r['states'][0],r['states'][-1]
  frames=[i for i in r['frames']if a['serial']<i['serial']<=b['serial']]
  assert [v['serial'] for v in frames]==list(range(a['serial']+1,b['serial']+1))
  t=x['eventTicks']
  assert [e[1:]for e in t]==[['keydown','KeyS',True],['keyup','KeyS',True],['keydown','Escape',True],['keyup','Escape',True]]
  assert a['n']<=t[0][0]<t[1][0]<t[2][0]<=t[3][0]<=b['n']
  assert all(y['guard']==a['guard']for y in r['states']) and a['inventory']==b['inventory']
  x['observationSteps']=[a['n'],b['n']]
  x['serials']=[a['serial'],b['serial']]
  x['keyHeldSteps']=t[1][0]-t[0][0]
  x['stepsPerFrameHistogram']=dict(sorted(Counter(f['fixed'] for f in frames).items()))
  x['frameMeterSumsSec']={k:round(sum(f[k]for f in frames)/1000,4) for k in ('raf','frame','render','sim')}
  x['inventoryAtLaunch']=a['inventory']
 def launch(k):
  b=(root/('web'+k)/'runner/play.mjs').read_bytes()
  assert hashlib.sha256(b).hexdigest()==result[k]['launcher']
  manifest=result[k]['web'].encode()
  assert b.count(manifest)==1
  return b.replace(manifest,b'<web manifest>')
 assert launch('A')==launch('E')
 result['sameLauncherExceptWebManifest']=True
 result['same']={k:result['A'][k]==result['E'][k]for k in ('launcher','web','keyHeldSteps','measuredFrames','solvesByCounter','stepsPerFrameHistogram','inventoryAtLaunch','guardAtEnd','walkM','visual','observationSteps','eventTicks')}
 result['note']='Regular CLI. Real input hold and frame counts explicitly compared. The two labels differ in absolute tick and relative input onset. Clock intervals include screen capture, menu and automation. Frame meter sums can straddle observation boundaries. Shared software rasterizer. No device claim.'
 return result
if __name__=='__main__':print(json.dumps(check(Path(sys.argv[1])),indent=2))
