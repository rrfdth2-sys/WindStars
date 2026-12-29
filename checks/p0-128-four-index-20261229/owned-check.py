"""Check the two independent diagnostic worlds. Keep only measurements, events and trace digests."""
from pathlib import Path
import hashlib,json,sys
assert __debug__
def check(files):
 out={}
 for arm,folder in zip('AB',files):
  f=Path(folder)/'negative.json'
  v=json.loads(f.read_bytes())
  p=v['proof']
  assert v['kind']=='DIAGNOSTIC ONLY' and v['refused'] and v['standingBlocked'] and v['standingRecovered']
  assert p['direct'] and p['staleMiss'] and p['liveHit'] and p['during']==(arm=='B') and p['priorBuilds']>=1
  assert v['revokedAt']==82 and v['restoredAt']==83 and v['protected']==[True,True] and v['oldKeys']==8
  assert v['solves']==v['simSteps']==171 and v['lostPin']['fault']=='interlock' and v['lostPin']['held']==24
  tie,unknown,multi,cold=v['series']
  assert tie['n']==84 and cold['n']==87 and tie['result']==v['outside']
  assert unknown['n']==85 and unknown['unknownDistance']==0 and multi['n']==86 and sorted(multi['matches'])==[0,1]
  assert cold['hit']==0 and cold['changed']>0 and cold['now']['enabled']>106 and v['hidden']>100
  for row in v['series']:
   assert row['was']['partial']==(arm=='B') and not row['now']['partial']
   if arm=='B':assert row['now']['full']>row['was']['full']
  assert not v['owner']['limited'] and v['actualUpdates']==v['fullIndexes']+v['owner']['limitedBuilds']
  out[arm]=dict(receipt=hashlib.sha256(f.read_bytes()).hexdigest(),**v)
 a,b=out.values()
 assert a['series'][2]['matches']==b['series'][2]['matches']
 for key in ('states','lostPin','outside','queries','activeForge','hidden'):
  assert a[key]==b[key],key
 return out
if __name__=='__main__':
 assert len(sys.argv)==3
 print(json.dumps(check(sys.argv[1:]),indent=2))
