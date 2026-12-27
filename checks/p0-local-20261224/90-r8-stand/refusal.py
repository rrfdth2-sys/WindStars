"""Archive the original failed local-only expectation. Do not weaken it or hide the global fallback."""
from audit import D, read, save, sha, hashof, omit, select
from pathlib import Path
import sys

def extract(work):
 out={'fixtureHalfExtentsM':[.08,.10,.08],'insertedAfter':3616,'removedAfter':3618,
      'result':'HOLD','failedExpectation':'remain local (106) on blocked landing and retry'}
 pair=[]
 for version,normal in [('85','A'),('90','B')]:
  p=work/('blocked'+version)/'trace/raw.json'
  r=read(p);baseline=read(work/normal/'trace/raw.json')
  assert r['status']=='HOLD' and r['version']==version and r['source']==baseline['source']
  assert "assert(rows.slice(3591).every(x=>x.secure&&x.old===8&&x.active===106&&!x.reason" in r['error']
  assert r['rows'][:3616]==baseline['rows'][:3616] and len(r['rows'])==3645
  assert r['rows'][3616]['p']==r['rows'][3582]['p']==r['rows'][3617]['p']
  assert r['inputs'][-6:]==[['click','stand',3591],['',26],['click','stand',3617],['',2],['click','stand',3619],['',26]]
  common=[omit(x,'trees') for x in r['rows']]
  pair.append(common)
  marks={m['i']:select(m,'buttons name') for m in r['marks'][-4:]}
  rows=[]
  for j in range(3616,3646):
   x=r['rows'][j-1];q=r['detail'][j-3583]
   assert x['i']==q['i']==j and x['secure'] and x['old']==8 and not x['v'] and not x['hold'] and x['brake']=='brake' and x['fixed'] and x['door']
   stage=select(x,'i seat cap cabin ground old brake fixed door hold v parts active reason woken bypass restored solves trees')
   if j in marks:stage.update(marks[j])
   stage['checks']=[select(y,'benchSupported standSupported standingClear torsoClear') for y in q['ready']]
   rows.append(stage)
  out[version]=dict(rawSHA256=sha(p.read_bytes()),source=r['source'],stateSHA256=hashof(common),
      failedAssertion=r['error'].split('\n\n')[1].strip(),rows=rows)
 assert pair[0]==pair[1]
 return out
def verify(o):
 assert o['result']=='HOLD' and o['85']['stateSHA256']==o['90']['stateSHA256']
 assert o['85']['failedAssertion']==o['90']['failedAssertion'] and 'x.active===106' in o['85']['failedAssertion']
 assert o['fixtureHalfExtentsM']==[.08,.1,.08] and o['insertedAfter']==3616 and o['removedAfter']==3618
 for version,pin in [('85','rollback.json'),('90','build.json')]:
  entry=o[version];assert entry['source']==read(D/pin)['source']
  rows=entry['rows'];assert len(rows)==30
  for i,x in enumerate(rows,3616):
   assert x['i']==x['solves']==i and x['old']==8 and x['brake']=='brake' and x['fixed'] and x['door'] and not x['hold'] and not x['v']
   assert x['cap']==(i==3645) and x['seat']==('stand' if i==3616 or 3620<=i<=3644 else 'walk' if i==3645 else 'seated')
   assert x['active']==(106 if i<3618 else 7784) and x['reason']==('' if i<3618 else 'out-of-domain-or-motion')
   assert x['woken']==(0 if i<3618 else 7678) and x['bypass']==max(0,i-3617)
   assert x['restored']==min(i,3617)
   for q in x['checks']:
    assert q['benchSupported'] and q['standSupported'] and q['torsoClear'] and q['standingClear']==(i>=3620)
   if i in (3617,3618):
    assert x['buttons']==['stand','depart'] and len(x['checks'])==1
  assert rows[-1]['cabin'] and rows[-1]['ground'] and len(rows[-1]['checks'])==1
 assert [omit(x,'trees') for x in o['85']['rows']]==[omit(x,'trees') for x in o['90']['rows']]
 print('HOLD reproduced in 85 and 90. Blocked at 3617, full fallback at 3618, grounded retry at 3645.')
if __name__=='__main__':
 p=D/'refusal.json'
 if len(sys.argv)==2:
  r=extract(Path(sys.argv[1]));verify(r);save(p.name,r)
 else:
  assert len(sys.argv)==1
  verify(read(p))
