from collections import Counter,defaultdict
from pathlib import Path
import json,sys
from pack import unpack
here=Path(__file__).resolve().parent
def stats(d):
 assert d['entry']['expected']=='809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a'
 assert d['entry']['view']=={'width':1280,'height':720} and d['layer']=='L0' and d['q']==1 and d['active']==106
 assert not d['entry']['errors'] and d['entry']['fresh']
 assert d['nodes']==14663 and d['roots']==2595 and d['settings']==dict(q=1,hour='10.35',weather=0,dpr=1,auto=False,flow=False)
 tab={x[0]:x for x in d['meta']}
 roots={k:[int(v) for v in nm.split('/')[1:]] for k,nm,parent,n in d['lampRoots'] if parent==0 and n==4}
 assert len(roots)==28
 lamp={k:v for k,v in tab.items() if v[2]=='mine-lanterns'}
 assert len(lamp)==112 and sum(x[18] for x in lamp.values())==1290
 assert all(x[1] in roots and x[3:6]==[0,0,1] and x[12:18]==[0,0,0,1,0,0] for x in lamp.values())
 assert all(x[7] not in [409,410] or k in lamp for k,x in tab.items())
 # The survey itself does not label the two static mounting functions.
 # The conservative partition here uses only identical parent, geometry, material and mask.
 # The candidate also splits at installation and internal cage-order boundaries.
 result={'surveyTime':d['entry']['start'],'nodes':d['nodes'],'nonRailRecordedMeshesSpritesEtc':len(tab),
         'totalCalls':d['draw'],'triangles':d['tri'],'originalLampCells':len(roots),'sourceInstances':sum(x[18] for x in lamp.values())}
 for name,draw in d['draws'].items():
  rows=[tab[k] for k,n,t in draw if k in tab]
  calls=Counter((o[6],o[7]) for o in rows if o[0] in lamp)
  assert all(n==1 for k,n,t in draw if k in lamp)
  others=Counter((o[2],o[6],o[7],o[13],o[14],o[15],o[16],o[19]) for o in rows if not any(o[k] for k in (3,4,12)) and o[0] not in lamp)
  result[name]=dict(draw=sum(n for k,n,t in draw),tri=sum(t for k,n,t in draw),lampCalls=sum(calls.values()),
      lampTriangles=sum(t for k,n,t in draw if k in lamp),lampInstances=sum(o[18] for o in rows if o[0] in lamp),
      lampPairs=[[g,m,n] for (g,m),n in sorted(calls.items())],
      otherFrequentOpaquePairs=[list(k)+[v] for k,v in others.most_common(6)])
 assert sum(result[k]['draw'] for k in d['draws'])==d['draw']
 assert sum(result[k]['tri'] for k in d['draws'])==d['tri']
 assert result['main']['lampCalls']==result['mirror']['lampCalls']==96 and result['shadow']['lampCalls']==0
 assert result['main']['lampPairs']==result['mirror']['lampPairs']==[[941,409,24],[942,409,24],[942,410,24],[943,409,24]]
 return result
if __name__=='__main__':
 out=stats(unpack(here/'survey.raw.json'))
 print(json.dumps(out,indent=1))
