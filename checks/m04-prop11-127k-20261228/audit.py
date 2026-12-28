"""Offline audit. No private game, browser, network or third-party dependencies required."""
import csv,gzip,json,hashlib,math
from pathlib import Path
assert __debug__
d=Path(__file__).resolve().parent
j=lambda name:json.loads((d/name).read_text())
h=lambda p:hashlib.sha256((d/p).read_bytes()).hexdigest()
files={name:sha for sha,name in [line.split('  ',1) for line in (d/'SHA256SUMS').read_text().splitlines()]}
assert set(files)=={f.name for f in d.iterdir() if f.is_file() and f.name!='SHA256SUMS'}
for name,sha in files.items():assert h(name)==sha,name
stage,web,e=j('stage.json'),j('build.json'),j('evidence.json')
assert e['stage']==stage['candidate']==web['source'] and stage['patch']==h('landing.patch')
for s in (stage,stage['pureK']):
 assert s['parent']==s['rollback']!=s['candidate'] and s['duplicateRejected'] and s['reapplyIdentical']
 assert set(s['changed'])=={'src/valley.ts','tools/m04-69.mjs'} and s['effective']==57
assert web['entries']==101 and web['verified'][-1]=='OK 101 '+web['manifest'] and web['copyReject']==6 and web['storage']==30
ar=e['art'];assert web['unchangedAssets']==ar['nonJSExcludingIndex']==70
assert [a['mass'] for a in ar['models']]==[5,8,21] and all(a['ccd'] for a in ar['models'])
for k,row in enumerate(ar['spawn']):
 for p in row:
  if k==0:
   assert p['conflicts']==p['landing'] and len(p['landing'])==1 and not p['landing'][0]['dynamic']
  else:
   assert not p['conflicts'] and not p['landing'] and p['surface'][1]>.999
   assert p['xyz'][2]==[70,75,77][k]
def rows(name,n):
 with gzip.open(d/name,'rt') as f: result=list(csv.DictReader(f))
 assert len(result)==n
 for i,row in enumerate(result,1):
  assert all(math.isfinite(float(v)) for v in row.values())
  assert int(row['n'])==int(row['steps'])==int(row['restored'])==i
  assert all(int(row[k])==0 for k in ['wall','water','overlap','bypass'])
  assert int(row['hp'])==100 and row['cap']=='1' and int(row['ground'])==int(i>3)
  assert float(row['ds'])<.25
  for num in ('9','10','11'):
   assert abs(float(row[num+'gap']))<.011 and float(row[num+'ds'])<.04
   assert float(row[num+'y'])>3.5 and float(row[num+'speed'])<2.2
   if i>1:assert abs(math.dist([float(r[num+k]) for k in 'xyz'],[float(row[num+k]) for k in 'xyz'])-float(row[num+'ds']))<1e-8
  if i>1:assert abs(math.dist([float(r[k]) for k in 'xyz'],[float(row[k]) for k in 'xyz'])-float(row['ds']))<1e-8
  r=row
 return result
walk=rows('walk.csv.gz',1852);p=rows('push.csv.gz',140)
with (d/'steps.csv').open() as f:
 for t in csv.DictReader(f):assert t==walk[int(t['n'])-1]
r=e['walk'];q=e['push'];o=e['original']
assert abs(sum(float(z['ds']) for z in walk[24:])-r['total'])<1e-8
assert o['sticks']==155 and o['keys']==10 and o['sameRecords']==1089 and o['halt']['g']['fallbacks']==1
assert o['halt']['n']==1090 and o['referenceRock'][-1]['xyz'][1]<-11
xyz=[[int(z['n']),*(json.loads(z[k]) for k in 'xyz')] for z in walk[:1089]]
assert hashlib.sha256(json.dumps(xyz,separators=(',',':')).encode()).hexdigest()==o['xyz']
assert [x['n'] for x in r['guards']]==[1089,1090,1091,1150]
for g in r['guards']:
 t=walk[g['n']-1]
 assert not g['guard'] and not g['bypass'] and int(t['restored'])==g['n']
 assert float(t['11y'])==g['rock'][1] and abs(g['rock'][1]-3.62)<.003
assert r['solver']['steps']==r['solver']['restored']==1852 and not r['solver']['bypass'] and not r['sealed']['fallback']
assert r['quay'] and r['snap']['stamped'] and r['returnGap']<.35
assert len(r['ledger'])==1 and r['ledger'][0]['step']==1036 and r['ledger'][0]['id']=='windstars.base.star.004'
assert all(int(t['star4'])==int(i>=1036) and int(t['quay'])==int(i>=869) for i,t in enumerate(walk,1))
assert q['action']==[51,'推动物件'] and q['sourceKeys']==8 and q['copyOnly'] and q['saves']==1
assert q['solver']['steps']==q['solver']['restored']==140 and not q['solver']['bypass']
assert math.dist(q['restored'],q['before']['p'])<.04
for v in (q['before'],q['after3'],q['after90']):
 t=p[v['n']-1]
 assert [float(t['11'+k]) for k in 'xyz']==v['xyz'] and abs(float(t['11speed'])-v['speed'])<1e-14
assert q['before']['speed']<.1 and q['after3']['speed']>.8
assert abs(q['xzTravel']-math.dist(q['after90']['xyz'][::2],q['before']['xyz'][::2]))<1e-8 and q['xzTravel']>.95
assert abs(q['barrel110'][-1]-float(p[109]['10gap']))<1e-8
if (d.parent/'m04-quay-127k-20261228').is_dir():
 for name,key in [('report.json','report'),('hold-input.json','control')]:
  assert h('../m04-quay-127k-20261228/'+name)==o[key]
print('PASS | 1089 identical XYZ | 1090 guard 0 | 1852 steps %.3f m | F +%.3f m | 140 steps | static 70'%(r['total'],q['xzTravel']))
