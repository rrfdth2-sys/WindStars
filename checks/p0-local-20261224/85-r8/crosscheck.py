"""Verify packet integrity, compare A/B query deltas, and audit the terminal witness."""
from collections import Counter
from pathlib import Path
import hashlib, json
from audit import unpack
D=Path(__file__).resolve().parent
def read(n):return json.loads((D/(n+'.json')).read_text())
def check():
 for line in (D/'SHA256SUMS').read_text().splitlines():
  digest,name=line.split('  ')
  assert Path(name).name==name and hashlib.sha256((D/name).read_bytes()).hexdigest()==digest,name
 a,build,src,prod,residual=map(read,['native','build','source','production','residual'])
 assert src['original']==build['restoredSHA']==residual['input']
 assert prod['source']==build['strictSHA']==src['strict']
 assert prod['scope']==30 and prod['typecheck'] and prod['staticIdentical']==70 and prod['graph']==28
 assert prod['owners']['frameObservers']==1 and prod['allowList']['VITE_WS_PRIVATE_P0_CABIN_85']=='1'
 assert prod['entry']['refusedBeforeRead']==6 and prod['manifest']==build['manifest']
 assert len(src['paths'])==4 and all(x['before']!=x['result']==x['strict'] for x in src['paths'])
 stage=a['B3-trip']['end72']['stage']
 assert stage['sealed']==stage['released']==1 and stage['prewarms']==2 and not stage['woken']
 assert stage['checks']==2205 and stage['targets']==8782 and stage['members']==1 and stage['epoch']==4 and not stage['live']
 assert stage['arrival']==residual['observedMps']<.033 and residual['pendingM']==residual['angularSpeedRadS']==0
 assert residual['speedAfterOneIdleSolveMps']<=.005 and residual['velocityVectorErrorMps']>.00001
 assert residual['relativeMatches']==len(residual['results'])==16 and all(x['relativeErrorMps']==0 for x in residual['results'])
 for lane in ['trip','clock']:
  left,right='A-'+lane,'B3-'+lane
  plain,patched=unpack(left,a[left]),unpack(right,a[right])
  readings=[r['reads']-l['reads'] for l,r in zip(plain,patched,strict=True)]
  extra=a[right]['guard']['checks']-a[left]['guard']['checks']
  stops=a[right]['end72']['stage']['stops']
  assert sum(readings)==30*extra+390*stops
  assert readings[:1644]==[0]*1644
  if lane=='trip':
   assert [(i,d) for i,d in enumerate(readings,1) if d not in (0,30)]==[(1645,90),(2750,60),(3847,60),(4094,60),(4179,90)]
   assert all(round(x['cartDistanceM']*1e6)==plain[x['tick']-1]['distUm'] for x in residual['results'])
  else:
   assert readings[1902:]==[420]*30 and stops==30
  print(lane,'extra world reads',sum(readings),'extra guard checks',extra,'stopped checks',stops,'distribution',dict(Counter(readings)))
 tests=read('safety')
 assert tests['unknown']['result']['size']==17 and tests['geometry']['result']['increment']>.009
 assert tests['dynamic']['result']['hits']==1 and tests['dynamic']['result']['before']==tests['dynamic']['result']['after']
 assert tests['support']['result']['removed']==6 and tests['pin']['result']['shift']>.089 and tests['pin']['result']['firstPin'] is None
 lease=tests['lease']['result']
 assert lease['first'] and lease['wasLive'] and lease['denials']>=1
 for x in tests.values():
  assert x['contact']['penetrations']==x['contact']['ungrounded']==0
  assert [s['samples'] for s in x['result']['loads']]==[1042,2084]
 for k,v in read('rounds').items():
  ref=a['A-'+k.split('-')[1]]
  assert ref['state67']==v['state67']
  if k.startswith('B3'):assert all(q==a[k]['windows'][name] for name,q in v['selected'].items())
 print('all manifests, final cabin lifecycle, terminal velocity and six mutations checked')
if __name__=='__main__':check()
