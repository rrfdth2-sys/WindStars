"""Offline verification of the Four bore pilot. No map bytes or runtime required."""
from pathlib import Path
import sys,json,csv,hashlib,math,statistics
assert __debug__
D=Path(__file__).resolve().parent
Z=D if len(sys.argv)==1 else Path(sys.argv[1])
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def load(name):return json.loads((Z/(name+'.json')).read_bytes())
def rows(name):
 with (Z/(name+'.csv')).open()as fd:return list(csv.DictReader(fd))
def pct(xs):
 assert xs and all(math.isfinite(x)and x>=0 for x in xs)
 return (statistics.median(xs),sorted(xs)[math.ceil(len(xs)*.95)-1])
if D==Z:
 for file,digest in load('checksums').items():assert sha(D/file)==digest,file
b=load('bake')
assert (b['siteCount'],b['siteFaces'],b['routeCount'],b['routeFaces'])==(460,5520,6439,79908)
assert (b['sourceMembers'],b['bakedMembers'],b['sourceFaces'],b['bakedFaces'])==(55,8,660,472)
assert b['selected']=={'sill-supported-sealed-wall':34,'supported-closed-crown-under-old-road':21}
assert sum(b['retained'].values())==405 and sum(b['roles'].values())==460
for k,n in b['roles'].items():assert b['retained'].get(k,0)+b['selected'].get(k,0)==n
assert len(b['groups'])==len(set(g['key']for g in b['groups']))==8
assert sum(g['removedInternalFaces']for g in b['groups'])==188
for g in b['groups']:
 assert g['afterFaces']==8*g['source']+4 and g['vertices']==4*(g['source']+1)
 assert g['removedInternalFaces']==4*(g['source']-1)
bounds=load('bounds')
for k,r in bounds.items():
 assert abs(r['sumRatio']-r['baked']['boxSumM3']/r['stock']['boxSumM3'])<1e-9
for k in ['stock','baked']:
 assert abs(sum(bounds[x][k]['boxSumM3']for x in ['left','right','crown'])-bounds['all'][k]['boxSumM3'])<1e-8
a,d=map(load,['A0-checks','B0-checks'])
for obj,on in [(a,False),(d,True)]:
 t=obj['restricted'];m=obj['route']
 assert (t['unchanged'],t['siteIndexed'],t['indexed'],t['triangles'])==(405,460-47*on,469-47*on,5520-188*on)
 assert t['bakedOuterVerified']==472*on
 assert t['changedBytes']==13200-4512*on
 assert m['active']==m['indexed']==6439-47*on and m['triangles']==79908-188*on
 assert m['models']['meshes']==6439 and m['models']['triangles']==79908
 assert m['originalCount']==6384 and m['heads']==1546 and m['caps']==22 and not m['granted']
 assert m['connections']==m['negative']==29 and m['positive']==464 and m['setup']['updates']==35
 assert m['wheelCount']==276 and m['wheelMaxError']<=.024
 for s in obj['walls']:
  assert s['ground']==s['n']==18 and s['blocked']>=3 and s['contact']>=3
  assert s['seen']==s['contact']*on and 1.06<s['peak']<1.155 and s['peak']-s['end']>.14
 assert obj['platform']['states']==[[True]*4,[True,True,False,False],[False]*4,[True]*4]
 assert obj['platform']['aperture']==9 and obj['clear']=={'count':244,'stops':4}
 r=obj['brake']
 assert r['reason']=='OBSTACLE' and r['arm']=='brake' and r['finalSpeed']==0 and r['maxSpeed']>1
 assert r['steps']==268 and r['wheels']==1072 and r['braking']>0 and r['rejected']>0
 assert r['maxError']<.024 and 1<r['travelM']<14.2-.1-1.70-.022-8.7
for k in ['brake','platform','clear']:assert a[k]==d[k]
for k in ['kept','protected','models','positive','negative','wheelCount','wheelMaxError']:assert a['route'][k]==d['route'][k]
for k in ['kept','models','expectedOuter','material']:assert a['restricted'][k]==d['restricted'][k]
assert d['guards']['fallback']==[a['restricted']]*2
assert set(d['guards']['checks'])=={'corrupt','short','wrong-root','new-owner','held-stop','changed-role','changed-color'}
x,y=map(rows,['A0-edges','B0-edges'])
assert len(x)==len(y)==a['probes']==d['probes']==174
assert sum(r['seam']=='interior' for r in y)==141
assert len(set((r['side'],r['n'])for r in y))==58
assert sum(not r['ray']for r in x)==a['missingRays'] and d['missingRays']==0
for l,r in zip(x,y):
 assert all(l[k]==r[k]for k in ['side','n','seam','offset'])
 assert r['ray']and(l['ray']or l['offset']=='0')
 for row in [l,r]:
  assert abs(float(row['ball'])-.198)<.013
  if row['ray']:assert abs(float(row['ray'])-.27)<.012
 assert abs(float(l['ball'])-float(r['ball']))<.001
print('Seams',len(y),'ray misses',a['missingRays'],d['missingRays'],'max travel delta m',*[max(abs(float(l[k])-float(r[k]))for l,r in zip(x,y)if l[k])for k in ['ray','ball']])
print('Resident',a['route']['indexed'],d['route']['indexed'],'snapshot bytes',a['route']['snapshotBytes'],d['route']['snapshotBytes'])
tags=['A0','B0','B1','A1'];runs=list(map(load,tags))
assert [z['tag']for z in runs]==tags and [z['start']for z in runs]==sorted(z['start']for z in runs)
assert len({z['movement']['trace']for z in runs})==len({z['free']['trace']for z in runs})==1
for row in runs:
 key=row['tag'];on=key[0]=='B'
 for k,h in row['scripts'].items():assert sha(D/k)==h
 assert row['receipt']==runs[0]['receipt']
 proof=row['receipt'];assert proof['rapier']=='0.17.3'
 assert proof['inputs']['offline']==b['packDigest'] and proof['inputs']['four']==b['source']
 for n,c in json.loads((D/'reversal.json').read_bytes()).items():
  assert c['before']==c['reversed']==proof['hashes'].get(n)
  assert c['applied']==proof['overlayHashes'][n]
 assert row['movement']['ground']==row['movement']['support']==84 and row['movement']['distance']>3.04
 assert not row['movement']['wall']and row['movement']['panels']>=5 and row['movement']['maxGap']<.05
 assert row['free']['wheels']==448 and row['free']['reason']=='RUN' and row['free']['travelM']>1.15
 assert row['n']==176 and row['warm']==20 and row['simSec']==176/60
 assert abs(row['rate']-row['simSec']*1000/row['wallMs'])<1e-7
 assert row['mount']['site']==460-47*on
 assert [z['n']for z in row['windows']]==[64,112]
 for k in ['wallMs','threadMs']:assert abs(row[k]-sum(w[k]for w in row['windows']))<1e-6
 for w in row['windows']:
  table=[r for r in rows(key)if r['leg']==w['name']]
  assert [int(x['i'])for x in table]==list(range(w['n']))
  assert all(x['tag']==key and int(x['registered'])==w['pre']['count']==w['post']['count']==478-47*on for x in table)
  assert sum(int(r['wallUs'])for r in table)<=w['wallMs']*1000+w['n']*.5
  delta=lambda k:w['post']['meter'][k]-w['pre']['meter'][k]
  assert delta('step')==w['n'] and delta('updates')==sum(int(x['updates'])for x in table)
  for k,j in [('updateMs','indexUs'),('worldMs','worldUs')]:
   assert abs(delta(k)*1000-sum(int(x[j])for x in table))<=w['n']*.5
for key in tags+['A','B']:
 selected=[r for r in runs if r['tag'].startswith(key)]
 table=sum([rows(r['tag'])for r in selected],[])
 legs=sum([r['windows']for r in selected],[])
 dlt=lambda k:sum(w['post']['meter'][k]-w['pre']['meter'][k]for w in legs)
 assert [dlt(k)for k in ['step','updates','castRayAndGetNormal','castShape','intersectionWithShape']]==[n*len(selected)for n in [176,282,576,961,961]]
 t=sum(r['wallMs']for r in selected)
 print(key,len(table),'step us P50/P95',pct([int(r['wallUs'])for r in table]),'wall ms',round(t,4),'CPU ms',round(sum(w['threadMs']for w in legs),3),'sim s / wall s',round(len(table)/60*1000/t,4))
print('Archived decision HOLD. Isolated native steps, no rendered frames.')
