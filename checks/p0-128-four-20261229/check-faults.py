"""Compare separate denial tests. No injected state in gameplay evidence."""
from pathlib import Path
import json,sys,hashlib
assert __debug__
def audit(root):
 a,e=[json.loads((root/('faults'+t)/'negative.json').read_bytes())for t in ('A','E')]
 omit={'queries'}
 assert {k:v for k,v in a.items()if k not in omit}=={k:v for k,v in e.items()if k not in omit}
 assert a['simSteps']==a['solves']==167 and a['refused'] and a['activeForge']==106
 assert a['protected']==[True,True] and a['oldKeys']==8
 assert a['standingBlocked'] and a['standingRecovered'] and (a['revokedAt'],a['restoredAt'])==(82,83)
 assert a['proof']==dict(direct=True,staleMiss=True,liveHit=True,priorBuilds=1,buildsAtRead=0)
 assert a['lostPin']['fault']=='interlock'and 0<=a['lostPin']['restM']-a['lostPin']['startM']<.5
 assert a['queries']>e['queries']
 return dict(type='Fault injection on isolated test worlds. Excluded from timings and player input evidence.',A=a,E=e)
if __name__=='__main__':print(json.dumps(audit(Path(sys.argv[1])),indent=2))
