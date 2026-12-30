"""Offline CPU floor and approach check. No game or browser required."""
from pathlib import Path
import hashlib,lzma,json,math
assert __debug__
root=Path(__file__).resolve().parent
def get(file,sha):
 b=lzma.decompress((root/file).read_bytes())
 assert hashlib.sha256(b).hexdigest()==sha
 return json.loads(b)
spots=get('probe.json.xz','9e3073a11204a3403863079996e81632f7c415ea245939ee8efc706e6cb9720b')
assert len(spots)==35 and all(not p['target'] for p in spots[:10])
for p in spots[15:20]:
 x,y,z=p['target'];assert x==p['x'] and z==p['z'] and 28<y<30
run=get('approach.json.xz','c7a370a62b7679aec62c1f6b0ded1c642482433ef5ea3a0bd0bd6bee54facae3')
assert run['complete'] and run['source']=='dae9a1a4217d626758676f0fdbaa089a42fc6f24338bc62cd63bdfc9b588742e'
assert run['beforeTour']==run['afterTour']==[627,19511]
assert run['menu']=='ac2c660bee9e415ceeb2678943059dbf7f273388f5d0c7dcc76565e1a080eac3'
s={r['n']:r for r in run['rows']}
m={r['tag']:r for r in run['marks']}
assert len(run['rows'])==486 and list(s)==list(range(1,31))+list(range(32,488))
assert [x['n'] for x in m.values()]==[30,31,67,403,487]
assert math.dist(m['meadow']['p'],[0,18.30,115])<.02
assert m['pick-foot']['preview']=='传送至 L0 · X -55.5 / Z -201.3' and m['pick-foot']['choices']==20
assert m['stable-foot']['dry'] and m['stable-foot']['standing']
assert [k for k,v in s.items() if not v['ground']]==[1,2,3]
for k,v in [*s.items(),(31,m['pick-foot'])]:
 assert v['layer']==('L0' if k<176 else 'L+1')
 assert v['hp']==100 and v['cap'] and not any(v[i] for i in ['calling','mounted','busy','block','swim','fallback'])
 assert v['solver']==[k,k,0] and v['buffers']==[True,True] and v['guard']==[7784,5,2,0] and all(v['closed'])
for key in ('ascent','door'):
 assert m[key]['ready'] and m[key]['floor'] and m[key]['ground']
 assert m[key]['stick']==-1 and not m[key]['queue']
assert math.dist(s[487]['p'],[-61.76425,31.244,-202.82183])<.09
assert len(run['events'])==62 and {e['k'] for e in run['events']}=={'stick'}
steps=[math.dist(s[n]['p'],s[n+1]['p'])for n in range(67,487)]
assert 7.70<sum(steps)<7.73 and max(steps)<.05
print('CPU only | 486 fixed steps + 1 menu step | %.3f m | floor L+1, call available, not pressed'%sum(steps))
