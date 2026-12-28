"""Confirm the 31,100 cumulative count and the true 10,842-step window."""
from pathlib import Path
import sys,json,collections
from web_export import verify,BASE,COST
from parts import read,summarize
from verify import sha,digest
assert __debug__
def baseline(dest,a,w):
 left,r,x=verify(a,BASE)
 west,b,y=verify(w,BASE)
 assert [r['mode'],b['mode']]==['full','brakeWest']
 assert left['endCounts']==[31100,9278524,61991]and left['at42']==[4,16890,0]
 assert left['windowDelta']==[31096,9261634,61991]and left['windowSteps']==10842 and left['window']['count']==1807
 assert r['boot']==b['boot'] and r['fixed']==b['fixed'] and r['seen']==b['seen']==89
 seen=Path(__file__).with_name('web.mjs').read_bytes()
 assert r['env']==b['env'] and r['observer']==sha(seen)
 # The earlier West probe kept its isolated profile next to the log.
 # The full drive now uses the disposable private HOME, all else identical.
 assert b['observer'] in (sha(seen),sha(seen.replace(b'directory:process.env.HOME,browser:chrome',b'directory:out,browser:chrome')))
 groups={k:summarize(v)for k,v in read(a,left).items()}
 matched=0
 for u,v in zip(x,y):
  if u['n']>414:break
  assert all(u[k]==v[k]for k in u if k not in ['cpu','wall','readMs','rapier','ms'])
  matched+=1
 assert matched==68
 common={};frames={}
 for k,v in r['shots'].items():
  assert sha((a/(k+'.rgba')).read_bytes())==v['rgba'] and sha((a/(k+'.png')).read_bytes())==v['png']
  frames[k]=[v['n'],v['rgba'],v['png']]
  if k not in b['shots']or b['shots'][k]['n']!=v['n']:continue
  assert v['rgba']==sha((w/(k+'.rgba')).read_bytes())==b['shots'][k]['rgba']
  common[k]=dict(webGL=True,screen=v['png']==sha((w/(k+'.png')).read_bytes()))
 assert len(frames)==15 and len(common)==5
 assert x[-1]['lift']['movingSteps']==3019 and not x[-1]['lift']['movingWithPin']
 assert x[-1]['dismount']['capsuleEnabled'] and x[-1]['dismount']['id']=='m02.silver-ridge.a'
 assert all(q['ground']and not q['busy']and q['capsule']and q['canBoard']for q in x if q['n']>=10740)
 out=dict(note='R8-63 only. Controlled 100 ms frames, high quality, software renderer. No FPS inference. Counter triplets = full, scene, train. Group counts also include step, explicit, demand, deferred. Timing distributions in ms P50 P95 mean.',
  run=left,groups=groups,clicks=[e for e in r['touches']if e[1]=='click'],settings=r['env'],
  browser=r['browser'],assets=digest(r['fixed']),fixed=len(r['fixed']),snapshots=frames,commonWithWest=common,westObserver=b['observer'],westRows=matched,up=3019)
 dest.write_text(json.dumps(out,indent=1,ensure_ascii=False)+'\n')
 print('verified',left['windowDelta'],left['endCounts'],groups['rider']['counts'],matched)
if __name__=='__main__':baseline(*map(Path,sys.argv[1:]))
