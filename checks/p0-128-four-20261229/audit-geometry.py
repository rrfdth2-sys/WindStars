"""Audit the disconnected static members against the untouched Four arm."""
import json,sys,hashlib
from pathlib import Path
assert __debug__
def audit(p,with_screen=False):
 checks=Path(__file__).resolve().parent
 fixed=json.loads((checks/'fixed-source.json').read_bytes())
 assert hashlib.sha256((checks/'fixed.patch').read_bytes()).hexdigest()==fixed['patch']
 read=lambda name:json.loads((p/name).read_bytes())
 a,d,off=map(lambda arm:read('geo'+arm+'.json'),['A','D','Doff'])
 orig=a['fixed'];changed=d['fixed']
 assert all(q['rapier']=='0.17.3'and q['startup']['updates']==35 for q in [a,d,off])
 assert a['source']==fixed['sourceBefore'] and d['source']==off['source']==fixed['sourceAfter']
 assert off['variant']=='off'and off['fixed']==orig and orig['total']==6439 and changed['total']==4577
 assert changed['total']==orig['total']-changed['originals']+changed['compound']
 assert changed['untouchedHeadsAndCaps']==1568 and changed['visible']==6439 and changed['triangles']==79908
 assert changed['points']==2411 and changed['failures']==changed['routeGaps']==0
 allowed={'geometry','total','active','originals','compound','availableBeforeRead'}
 assert {k for k in orig if orig[k]!=changed[k]}==allowed
 y=read('geoA.json.rays')
 assert len(y)==6439 and y==read('geoDoff.json.rays')
 def compare(k):
  z=read('geo'+k+'.json.rays')
  assert len(z)==len(y)
  diffs=[(i,abs(q[0]-r[0]),abs(q[1]-r[1]))for i,(q,r)in enumerate(zip(y,z))if q and r]
  return dict(checks=len(y),hitMissChanges=sum(bool(q)!=bool(r)for q,r in zip(y,z)),
   maxM=max(q[1]for q in diffs),maxNormalY=max(q[2]for q in diffs),overOneCm=[i for i,a,b in diffs if a>.01])
 rays=compare('D')
 assert not rays['hitMissChanges'] and not rays['overOneCm'] and rays['maxNormalY']<.001
 web=read('webD/proof.json')
 assert web['source']==d['source'] and web['identicalAssets']==70 and web['storage']==30 and web['rejected']==6
 assert web['flagsAdded']==[fixed['flag']] and web['typecheck']
 result=dict(four=orig,fixed=changed,build=web,flagOffMatchesOriginal=True,updates=35,
  coldFixture='Welded approved return, no other world geometry, 30 sections and 35 groups',
  surface='Sorted multiset of ordered world-space triangle bytes in Float32 including duplicate multiplicities',
  rays=rays)
 if with_screen:
  c=read('geoC.json')
  result['excludedScreen']=dict(status='HOLD',fault='rev3-true-shape diagonal probes',source=c['source'],count=c['fixed']['total'],rays=compare('C'))
 return result
if __name__=='__main__':print(json.dumps(audit(Path(sys.argv[1]),'--screen' in sys.argv),indent=2))
