"""Verify released M04 receipts with Python 3.10+. No engine or private data needed."""
from pathlib import Path
import hashlib, json, math, re
if not __debug__: raise RuntimeError("Run without -O")
root=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
get=lambda stem:json.loads((root/(stem+'.json')).read_bytes())
raw=lambda name:(root/name).read_bytes()
if (root/'SHA256SUMS').exists():
 rows=[line.split('  ',1) for line in raw('SHA256SUMS').decode().splitlines()]
 assert len(rows)==len(set(name for _,name in rows))
 for digest,name in rows:
  assert Path(name).name==name and sha(raw(name))==digest, name
 assert {n for _,n in rows}=={p.name for p in root.iterdir() if p.is_file() and p.name!='SHA256SUMS'}
a,c,stock,n,m,s,r,b=map(get,'audit checked survey native mesh sight renders web'.split())
assert a['patch']==c['patch']==sha(raw('cascade.patch'))=='476f4b6bce0fa8fa40203432733d22a83c0a9cd0420265546cc42e4ae2093406'
assert c['reverseExact'] and all(a[k] for k in ['duplicateRejected','reverseExact','reapplyExact','originalReadback'])
assert a['sourceCounts']==[861,864] and a['sourceChecks']==[87,90] and a['assetChecks']==101 and a['unchangedWeb']==99
assert a['linked']['factoryCallsReplaced']==1 and a['linked']['reverseSame']
assert a['verified']==['OK 101 '+a[k] for k in ['compiledWeb','manifest']]
assert a['source']=='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
assert a['overlay']=='fce97ab4b1940e70c61ec31318333d9d035b26f5d4a7296212884001b7aa7f67'
d=raw('cascade.patch').decode()
changes=re.findall(r'^\+\+\+ b/(.+)$',d,re.M)
assert len(changes)==6 and set(changes)==set(a['changed']+a['added'])==set(c['outputs'])
assert set(a['changed'])=={'tools/m04-69.mjs','src/preview/m04-d/ridge.ts','src/preview/m04-tour/tea.ts'}
for path in a['added']:
 part=d.split('+++ b/'+path+'\n')[1].split('diff --git')[0]
 code=''.join(line[1:] for line in part.splitlines(True) if line.startswith('+'))
 assert sha(code.encode())==c['outputs'][path]==c['candidate']['watched'][path]
 if path.endswith('.json'): plan=json.loads(code)
assert [len(plan[k]) for k in ('fans','bed','mats','reeds','ferns')]==[18,11,8,7,2]
assert plan['cell']=='river-balcony' and plan['layer']=='L-2'
for key in ['main','transformed','compiled','hooks','scenery','licence','land','flora']:
 assert c['candidate'][key]==c['clean'][key]
for k,v in c['clean']['watched'].items():
 if k not in a['changed']:assert c['candidate']['watched'][k]==v
for i,(v,k) in enumerate(((stock,'source'),(n,'overlay'))):
 ch=c[v['phase']]
 assert v['final'] and v['treeDigest']==ch['tree']==a[k] and ch['tsc']==0
 assert v['mounted']==ch['transformed'] and ch['pins']==v['pins']==a['sourceChecks'][i]
 assert v['beforeTour']==v['afterTour']==[627,19511]
 assert all(x[9:] == ['11',''] for x in v['trace'])
 assert all(e['railClear'] and not (e['block'] or e['rider'] or e['carrier'] or e['swim']) for e in v['events'])
t=stock['terrain']
assert t['shell']['tide'] and t['shell']['hash']==n['shell']
assert t['water']==[[-84,-27,-166],[-84,-27,-190]] and t['width']==8
assert t['asset'][0]['name']=='Fern_1' and t['asset'][0]['faces']==288
assert len(t['wall'])==57 and all(len(v)==15 and v[0]==-103+.25*i and v[1:8]==[-164]*7 for i,v in enumerate(t['wall']))
assert t['cells'][7].count(['river-balcony',-26,6])==8
assert all('m04Cascade' not in item['tabs'] for item in stock['menus'])
E={e['id']:e for e in n['events']}
assert [e['steps'] for e in n['events']]==[28,61,67,160,200,263,318,350,493,631]
assert E['spawn']['layer']=='L0' and E['spawn']['gated']==[0,0]
assert n['follow']['sourceHash']==n['mounted'] and n['follow']['indoorMax']==2.82 and n['follow']['maxShoulder']==0
actions=lambda s:[x for x in n['actions'] if x['action']==s]
assert len(actions('travel'))==1
f=actions('travel')[0]
assert (f['id'],f['layer'],f['step'],f['xz'])==('ws-land','L-2',29,[-106,-160])
assert [x['words'] for x in actions('select')]==['沿北壁寻露','结束寻露指引','沿北壁寻露']
assert [x['owner'] for x in actions('select')]==['cascade','','cascade']
assert [x['step'] for x in actions('visibilitychange')]==[160]
assert [x['layer'] for x in actions('layer')]==['L-2','L-1','L-2']
assert 263 in [x['step'] for x in actions('map')]
tabs=[q['tabs'] for q in n['menus']]
badge='已收录 · 一滴过双檐'
assert 'm04Quay' in tabs[0] and 'm04Tour' in tabs[0] and 'm04Cascade' not in tabs[0]
assert 'm04Cascade' in tabs[1] and 'm04Cascade' not in tabs[2] and tabs[-1]['m04Cascade']==badge
assert n['transitions'][-2]['hint']==badge and n['transitions'][-2]['step']==n['trip']['stamp']==475
assert not E['readback']['activeTour'] and E['returned']['hint']==badge
assert n['storage']==dict(usesFreshAdapter=True,suppressedSaves=1,extra=[sha(b'windstars.u01-g-copy-v2.wayfinding.1')])
rows=n['trace']
assert [x[0] for x in rows]==[i for i in range(11,632) if i!=29]
idx={r[0]:r for r in rows}
for e in E.values():assert idx[e['steps']][2:5]==e['p']
assert [e['key'] for e in n['legs']]==['KeyD','KeyD','KeyA']
assert all(idx[i][6]==next((l['key'] for l in n['legs'] if l['start']<i<=l['end']),'') for i in idx)
begin,end=n['trip']['begin'],E['returned']['steps']
assert begin==61 and n['trip']['turn']==350
assert all(idx[i][5] and idx[i][7]=='L-2' and idx[i][8]=='cascade' for i in range(begin+1,end+1))
dist=[math.dist(idx[i][2:5:2],idx[i-1][2:5:2]) for i in range(begin+1,end+1)]
drift=math.dist(idx[begin][2:5],idx[end][2:5])
assert max(dist)<.14 and math.isclose(sum(dist),n['trip']['metres'],abs_tol=1.e-8) and math.isclose(drift,n['trip']['drift']) and drift<.2
for name,key in [('first','young'),('falling','watch'),('returned','fork')]:
 assert math.dist(E[name]['p'],plan[key])<.2
assert n['view']==m and m['step']==r['frame']==E['falling']['steps']==318
assert m['bead']==E['falling']['xyz'] and m['eye']==E['falling']['eye']==s['eye']==r['camera']
assert m['target']==r['target'] and m['FOV']==r['FOV'] and r['resolution']==[800,450]
assert s['input']==m['counts']
for k,clear,total in [('previousMetal',9,13),('young',1,1),('centres',26,26),('edges',188,192)]:
 q=s[k];probes=list(q['distances'].values())
 assert all(len(z)==total for z in probes)
 assert sum(all(v is None for v in sample) for sample in zip(*probes))==clear==q['clear'] and total==q['samples']
assert len(s['offsets'])==9 and all(t['unblocked']==t['count']==26 for t in s['offsets'])
assert abs(s['alignment']['idleGap'])<.001 and abs(s['alignment']['landGap'])<.003
assert [v[0] for v in n['pearl']]==list(range(264,351))
assert min(v[1] for v in n['pearl'])==-24.677 and n['pearl'][-1][1:]==n['pearl'][0][1:]
assert n['material']=='m04d/indigo-enamel' and [o['faces'] for o in n['assets']]==[3948,304,48]
assert sum(o['bytes'] for o in n['assets'])==516000
assert len(n['gates'])==14
for row in n['gates']:
 key=row['id']
 assert row['mesh']==([2,3996] if key in ('shelf','young','low-near') else [1,304] if key in ('fork','low-far') else [0,0])
for name,info in r['images'].items():
 assert name in {'before.jpg','after.jpg'} and info['sha256']==sha(raw(name))
assert r['images']['after.jpg']['triangles']-r['images']['before.jpg']['triangles']==3996
assert b['attempts']==1 and b['rawExit']=='73\n' and b['code']==73 and not b['browserDir'] and b['logBytes']==0
assert b['finalManifest']==a['manifest'] and b['finalDriver']==sha(raw('visit.mjs'))
assert b['status']==b['finalRun']==b['handset']=='NOT RUN'
print(f"CPU route checked | {len(rows)} rows | {sum(dist):.6f} m | drift {drift:.6f} m | stamp 475, readback 631")
print("Meshes 2/3996, 1/304, 0/0 | offline Blender only | Web / frame time / handset NOT RUN")
