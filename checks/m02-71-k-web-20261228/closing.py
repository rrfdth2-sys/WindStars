"""Check this specific recording, including the rejected closing callback."""
from pathlib import Path
import csv,datetime,json
from ledger import check,get
assert __debug__
d=Path(__file__).resolve().parent
check(d)
e=get(d/'evidence.json');p=get(d/'comparison.json')
m={x['n']:x for x in get(d/'milestones.json')}
assert e['allStatus']==e['recoveredAscent']==e['outcome']['status']=='HOLD'
assert not e['routeCaptured'] and e['stop']=='wall budget' and e['closed']
assert e['errors']==0 and e['ascentSteps']==10884 and e['clock']['frames']==1813
assert e['clock']['solves']==e['clock']['fixed']==10878
assert e['clock']['record']==p['KRecord']
assert e['mechanical']['stations']['m02.silver-ridge.a']==[[10422,10884]]
assert e['mechanical']['phases']==dict(walk=[[12,10530],[10740,10884]],board=[[10536,10560]],ride=[[10566,10704]],exit=[[10710,10734]])
assert e['ascentShaft']['walkWithLastLiftRider']==[[10740,10884]]
assert e['route']['walkOffGround']==[] and e['route']['firstDismount']==10740
assert e['storage']['lastChange']==10740 and e['storage']['preserved']==8
assert not m[10416]['canBoard'] and m[10416]['mps']>0
assert m[10422]['canBoard'] and m[10422]['mps']==0
assert m[10530]['canBoard'] and m[10704]['phase']=='ride'
assert all(x['ground'] and x['capsule'] and x['canBoard'] and not x['busy'] and x['phase']=='walk' for n,x in m.items() if n>=10740)
assert [v for v in e['inputs'] if v[1]=='click']==[[150,'click','call',True,'touch',422,275],[10530,'click','board',True,'touch',422,275],[10704,'click','exit',True,'touch',518,349]]
assert p['compare']['differentStateRanges']=={'masked':[[3534,10884]]}
assert p['compare']['colliderReduction']==[2162] and not p['compare']['exactState']
assert p['compare']['countByField']['masked']==1226
assert p['webglEqual']==len(p['shots'])==15 and p['screenEqual']==14
assert p['shots']['hold']['n']==10884 and p['shots']['platform']['screen']['changed']==28053
assert p['A']['increment']==[31096,9261634,61991] and p['K']['increment']==[21492,2608260,61991]
assert p['K']['windowFrames']==1807 and p['K']['windowSteps']==p['K']['windowSolves']==10842
with (d/'clock/full-1601.csv').open()as f:prev,end=list(csv.DictReader(f))[-2:]
assert [int(prev[x])for x in ['n','full','scene','train']]==[10878,21496,2613545,61991]
assert [int(end[x])for x in ['n','full','scene','train']]==[10884,21496,2614398,61991]
stamp=lambda s:datetime.datetime.fromisoformat(s.replace('Z','+00:00'))
limit=stamp('2026-12-28T05:42:30.000Z')
budget=(limit-stamp(e['clock']['controlledStart'])).total_seconds()*1000
assert float(prev['host_ms'])<budget<float(end['host_ms'])
assert int(round((stamp(e['end'])-limit).total_seconds()*1000))==1676
print('Recorded 10884. Last callback within budget 10878. Settlement, strict A/K and return remain HOLD.')
