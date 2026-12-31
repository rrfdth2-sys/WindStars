"""Check the complete passenger comparison and all injected negative controls."""
from stage import *
def summarize(d):
 ref=prior/'station-A.json'
 assert sha(ref.read_bytes())=='fefdd724f29971fc4d51e5d352b1aa1ff11219f70158b7672385714be0e04738'
 assert sha((prior/'station.mjs').read_bytes())=='85ba96a9fabf193cbce9c8535ed682b5069b110764830eb50c1ef3c36733bac8'
 a,b=load(ref),load(d/'station-B.json')
 assert a.keys()==b.keys() and {k for k in a if a[k]!=b[k]}=={'m','duration','peakKiB'}
 assert a['m']==load(d/'A1.json')['m'] and b['m']==load(d/'B.json')['m']
 assert b['high'] and b['guards']==[5,2,[True,True]] and b['saveUnchanged']
 assert (b['start'],b['end'],b['frames'],b['inputs'])==(0,1221,260,118)
 ev={e[0]:e[1]for e in b['events']}
 assert ev['passenger']==18 and ev['deploy']==714 and ev['seated']==987 and ev['off']==1221
 assert b['events'][-1][9:13]==[0,'brake',False,True]
 station=dict(reference=sha(ref.read_bytes()),variant=sha((d/'station-B.json').read_bytes()),sameState=True,sameInputs=True,
    steps=b['end'],simSeconds=b['end']/60,events=ev,actualTravelM=b['events'][-1][-1],variantWallUs=b['duration'][1],trialAdvancePerWall=round(b['end']*1e6/60/b['duration'][1],6))
 ra,rb=load(d/'fault-A1.json'),load(d/'fault-B.json')
 assert ra['end']==rb['end'] and ra['start']==rb['start']==60 and len(ra['cases'])==len(rb['cases'])==17
 norm=lambda x:{k:v for k,v in x.items()if k not in ('nRaw','nDirect')}
 assert all(norm(x)==norm(y)for x,y in zip(ra['cases'],rb['cases']))
 t={y['label']:y for y in rb['cases']}
 assert all(t[k]['nRaw']==1 for k in ('new-predicate','extra-flag','unregistered-shape'))
 assert all(t[k]['nRaw']==0 and t[k]['requests']==2 and t[k]['nDirect']==8 for k in ('park','normal-again','cleared'))
 assert all(t[k]['nRaw']==t[k]['requests']for k in ['unexpected-fourth','missing-car','native-doubt','late-car','synchronised-car','sensor','departed','unlock'])
 assert t['wide-steel-only']['occ']==[] and t['wide-steel-only']['nRaw']==25
 assert t['unexpected-fourth']['occ']==['witness.extra']
 assert t['late-car']['occ']==t['synchronised-car']['occ']==[b['vehicle']+'.body.0']
 assert t['late-car']['demand']==t['late-car']['full']==1
 assert not t['cleared']['occ'] and t['sensor']['fallback']=='dock55-unexpected-coSetSensor'
 assert rb['end']['enabled']==7784 and rb['end']['buffers']==[True,True] and t['unlock']['hardware'][-1]=='unlock'
 trial=load(d/'trial-lock.json')
 assert trial['patch']==sha((d/'arms.patch').read_bytes())
 assert len(trial['changes'])==3 and len(trial['pinnedOverlays'])==2 and trial['forwardReverseForward']
 lease=load(d/'lease.json')
 assert lease['driver']==sha((d/'smoke.mjs').read_bytes()) and lease['lab']==load(d/'web-stamp.json')['labWeb']
 assert lease['attempts']==1 and not lease['entered'] and not lease['held']
 assert lease['result']=='NOT RUN renderer busy'
 fail=load(d/'prior-attempts.json')
 assert 'unexpected-fourth 25 2 25 [] dock' in fail['initialWide']['selected'][0]
 return dict(station=station,probesMatchedExceptWorkCounts=len(t),web=lease['result'],verdict='HOLD / OFF')
def publish(src):
 for k,f in [('station-B.json','station-B.json'),('fault-A1.json','fault-A1.json'),('fault-B.json','fault-B.json'),('smoke/lease.json','lease.json'),('Web/stamp.json','web-stamp.json')]:
  raw=(src/k).read_bytes()
  assert not any(v in raw for v in [b'/workspace/',b'/home/',b'file:///',b'libfile_'])
  if (here/f).exists():assert (here/f).read_bytes()==raw
  else:put(here/f,raw)
 def selected(p,terms):
  s=p.read_text().splitlines()
  q=[x.strip()for x in s if x.startswith(terms)]
  assert q and all('/workspace/'not in x for x in q)
  return dict(logSha=sha(p.read_bytes()),selected=q)
 initial=dict(initialWide=selected(src/'first-broad.log',('unexpected-fourth','AssertionError','  assert(extra.')),
   initialBuild=selected(src/'attempt1/B/compile.log',('src/world/local-index.ts (','✗ Build failed')),
   priorFixtureSha=sha((src/'fault-fixture1.mjs').read_bytes()),observer=sha((src/'tap.mjs').read_bytes()),typeCheck='exit 0, --noEmit')
 if (here/'prior-attempts.json').exists():assert load(here/'prior-attempts.json')==initial
 else:write(here/'prior-attempts.json',initial)
if __name__=='__main__':
 if len(sys.argv)>1:publish(Path(sys.argv[1]))
 proof=summarize(here)
 if len(sys.argv)==1 or (here/'safety.json').exists():assert load(here/'safety.json')==proof
 else:write(here/'safety.json',proof)
 print(json.dumps(proof))
