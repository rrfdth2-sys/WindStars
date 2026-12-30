"""Offline cross-check of isolated automatic floor selection, original and optional."""
from pathlib import Path
import hashlib,json,lzma,math,sys
assert __debug__
here=Path(__file__).resolve().parent
perf=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else here.parent/'k-mirror-perf-android-20261230'
trial=Path(sys.argv[2]).resolve() if len(sys.argv)>2 else None
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha((here/'landing.patch').read_bytes())=='ade820f5846aa2daa62121760c80c5c52fd513972a3e10a6470bb82e2b127920'
def read(p,h):
 b=p.read_bytes()
 assert sha(b)==h,(p.name,sha(b))
 return json.loads(b)
def case(kind,digest):
 p=here/('landing-'+kind+'.json')
 if trial:p=trial/kind/('probes.json' if kind=='matrix' else 'menu.json')
 return read(p,digest)
a=read(perf/'probes.json','b12b61df5697a450c8374f507aa883f8ab6cf843ba204656824b466c9679bd51')
b=case('matrix','ffe17fed5917892f239d2230a912b8e1de8028267f2c9b92d46554c6a82a86bc')
u=case('station','beb766983361316bdb6ab2ec2ba3cea29be5aefa0d0ff9601d5ff3e591dca0b1')
w=case('walk','01af41666b0d69e430e8c1830a0a52aeeadd1bd23d4580bd3eeb137a5e19a3dc')
assert len(a['results'])==len(b['results'])==49
assert len(b['checks'])==8 and b['checks']==a['checks'] and b['start']==a['start'] and b['end']==a['end']
assert all(x['blocked']==(x['rider'] or x['carrier'] or not x['railClear']) for x in b['checks'])
assert [i for i,(x,y) in enumerate(zip(a['results'],b['results']))if x!=y]==[45,46]
assert all(x['position'] and 'y' in x['spot'] for x in b['results'][:44])
assert all(x['position'] for x in b['results'][:47]) and all(x['position']==None for x in b['results'][47:])
for i,y in ((45,-9.7),(46,-26)):
 x,z=a['results'][i],b['results'][i]
 assert x['spot']==z['spot'] and 'y' not in x['spot'] and x['offset']==z['offset']==0
 assert abs(z['position'][1]-y)<.01
assert u['bodySha']==w['bodySha'] and u['before']==w['before'] and u['open']==w['open']==[0]
assert u['before']['steps']==24
with lzma.open(here/'recheck-steps.jsonl.xz') as f:
 orig={x['n']:x for x in map(json.loads,f)}
assert u['before']['p']==orig[24]['p'] and all(not orig[n]['ground'] for n in range(26,258))
def records(t):
 result={}
 for x in t['events']:
  assert x['id'] not in result and x['buffers']==[True,True] and x['total']==7784 and not x['fallback']
  if 'restored' in x:assert x['steps']==x['restored'] and x['bypass']==0 and x['hp']==100
  result[x['id']]=x
 return result
st=records(u);walk=records(w)
assert st['map-accepted']['steps']==25 and st['settle']['grounded']==29
for n,k in [(57,'platform'),(177,'wait-two-seconds'),(281,'exit-1'),(385,'exit-2')]:
 t=st[k]
 assert t['steps']==n and t['station']=='m02.tide-ledge.b' and t['layer']=='L-2'
 assert t['phase']=='walk' and t['ground'] and t['standing'] and t['capsule'] and t['board']
 assert not (t['mounted'] or t['rider'] or t['busy'] or t['swim'] or t['exit'] or t['block'])
 assert math.dist(t['p'],[-90.02,-25.574,-198.24])<.05
 if n in (57,177):
  assert not orig[n]['ground'] and math.dist(t['p'][::2],orig[n]['p'][::2])<.01 and 9<orig[n]['p'][1]-t['p'][1]<9.1
 else: assert t['lastRider']
for k,n in (('board-1',225),('rejected-seated',225),('board-2',329)):
 t=st[k]
 assert t['steps']==n and t['phase']=='ride' and t['mounted'] and t['rider'] and t['exit'] and t['block']
 assert t['busy'] and not (t['capsule'] or t['board'])
assert st['rejected-seated']['note']==st['board-1']['block']
assert st['rejected-seated']['p']==st['board-1']['p']
# The old raw capture labels train[3] as "gear". It is selected route length, never used here.
car=st['platform']['car']
assert car[0]=='m02.ridge-tide' and abs(car[1]-1.8)<.01 and car[2]==0
assert all(r['car']==car for r in st.values() if 'car' in r)
end=st['finished']
assert end['steps']==418 and end['ground'] and end['lastRider'] and not end['block']
assert math.dist(end['p'],[-97,-26,-201])<.1
meters=[]
for label,layer,x,y,z in (('upper','L-1',-144,-9.7,-90),('deep','L-2',-144,-26,-198),('station','L-2',-90.02,-25.574,-198.24)):
 arrive=walk[label+'-arrival'];leave=walk[label+'-west']
 assert arrive['target']==[x,z] and math.dist(arrive['p'],[x,y,z])<.1
 assert all(r['valid'] and r['ground'] and not r['block'] and not r['swim'] and r['hp']==100 and r['layer']==layer for r in [arrive,leave])
 assert leave['steps']==arrive['steps']+80 and leave['key']=='KeyA' and leave['down']==44 and leave['release']==36
 m=math.dist(arrive['p'][::2],leave['p'][::2]);assert m>3 and math.isclose(m,leave['horizontal'])
 meters.append(round(m,4))
assert leave['steps']==363
print('OK • candidate station 418, separate taps 363, walks',meters,'• 44 named, 3 manual, 2 rejected, 8 gate inputs')
