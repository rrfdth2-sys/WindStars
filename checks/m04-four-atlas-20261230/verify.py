"""Verify the isolated four-site evidence, Python 3.10+ without private game files.
Pass the folder of the three-site receipts as argv[1] if extracted independently.
"""
from pathlib import Path
import json,math,re,sys,hashlib
if not __debug__:raise ValueError('assertions required')
D=Path(__file__).resolve().parent
P=Path(sys.argv[1]).resolve() if sys.argv[1:] else D.parent/'m04-joined-atlas-20261230'
sha=lambda b:hashlib.sha256(b).hexdigest()
sig=lambda p:sha(p.read_bytes())
get=lambda p:json.loads(p.read_bytes())
report=lambda k:get(D/(k+'.json'))
if (D/'SHA256SUMS').is_file():
 pairs=[line.split('  ',1) for line in (D/'SHA256SUMS').read_text().splitlines()]
 assert all(Path(name).name==name and sig(D/name)==v for v,name in pairs)
 assert len(pairs)==len(set(name for _,name in pairs))
 assert {name for _,name in pairs}=={p.name for p in D.iterdir() if p.is_file() and p.name!='SHA256SUMS'}
c,n,a,r=map(report,['checked','native','audit','regression'])
j=get(P/'native.json');prev=get(P/'checked.json')
assert sig(P/'checked.json')=='b2af27928062acdb310ac799de9e50f849c7ee20298056dbaed3e6d1c1492fda'
assert sig(P/'native.json')==r['nativeSHA256']['parent']=='3d632469669b3e013fec18f1bf041090e398d0093ec22bd6343fb8a1db14176b'
assert r['nativeSHA256']['shelf']=='6e04753eadfddcbdee5824e5a2624de4952f0f34babb21a05ce99bbb1896b00f'
assert r['nativeSHA256']['four']==sig(D/'native.json')
assert sig(P/'joined.patch')==c['parentPatch']==a['parentPatch']==prev['patch']
assert sig(D/'fourth.patch')==c['patch']==a['patch']=='63fb20341fc84992be84aa75206d92003081c47c4ba9fc645638c6ab9af410e3'
assert c['parent']=='0d26d83de70310542ef9a4c152cb5dd303017bb2' and c['donor']=='d5b99cace724539bbe1f9451c22c676541c0974f'
assert c['triple']==prev['candidate'] and c['triple']['tree']==a['triple']==j['treeDigest']
assert c['candidate']['tree']==a['overlay']==n['treeDigest']=='ec905e4bd494b73227e3715ccc31a2b69407de22d7adc099795fbf03ed393bd8'
assert c['triple']['pins']==96 and c['candidate']['pins']==n['pins']==99
assert c['triple']['tsc']==c['candidate']['tsc']==0
assert a['source']==c['source']==prev['clean']['tree'] and a['sourceCounts']==[861,870,873] and a['sourceChecks']==[87,96,99]
assert a['assetChecks']==101 and a['unchangedWeb']==99 and a['originalReadback']
assert a['verified']==['OK 101 '+a[k] for k in ['compiledWeb','manifest']]
assert len(a['linked']['sources'])==12 and set(a['linked']['sources'])==set(c['sameSurface']+c['added'])
assert a['linked']['factoryCallsReplaced']==1 and a['linked']['reverseSame']
assert all(c[k] for k in ['reverseToTriple','reverseToStock','duplicateRejected','rejectedOnClean','reapplyExact'])
assert all(a[k] for k in ['duplicateRejected','reverseExact','reapplyExact'])
delta=(D/'fourth.patch').read_text()
changed=re.findall(r'^\+\+\+ b/(.+)$',delta,re.M)
assert len(changed)==6 and set(changed)==set(c['changed']+c['added'])
assert set(c['changed'])=={'tools/m04-69.mjs','src/preview/m04-d/ridge.ts','src/preview/m04-tour/tea.ts'}
assert len(c['sameSurface'])==9 and all(c['outputs'][k]==prev['outputs'][k] for k in c['sameSurface'])
assert all(c['outputs'][k]==c['donorFiles'][k] for k in c['sameDonor'])
for k in c['added']:
 part=delta.split('+++ b/'+k+'\n',1)[1].split('diff --git')[0]
 code=''.join(row[1:] for row in part.splitlines(True) if row.startswith('+'))
 assert sha(code.encode())==c['outputs'][k]==c['candidate']['watched'][k]
 if k==c['onlyType']:
  assert sha(code.replace('typeof import("./windward").makeWindward','typeof import("./lake").makeLake').encode())==c['donorFiles'][k]
 if k.endswith('.json'):plan=json.loads(code)
for k in ['main','transformed','compiled','hooks','scenery','licence','land','flora']:
 assert prev['clean'][k]==c['triple'][k]==c['candidate'][k]
for k,digest in c['triple']['watched'].items():
 if not k.endswith('/tea.ts'):assert digest==c['candidate']['watched'][k]
assert n['final'] and not n.get('failure') and n['unavailable']==[]
assert n['mounted']==n['follow']['sourceHash']==c['candidate']['transformed']==j['mounted']
assert n['beforeTour']==n['afterTour']==j['beforeTour']==j['afterTour']==[627,19511]
assert n['storage']=={'extra':[sha(b'windstars.u01-g-copy-v2.wayfinding.1')],'usesFreshAdapter':True,'suppressedSaves':1}
assert n['resources']==j['resources'] and n['lod']==j['lod']
assert n['shellRoots']==1 and n['material']=='m04d/indigo-enamel'
assert len(n['resources'])==10 and len(n['assets'])==3
assert sum(x['bytes'] for x in n['resources'])==r['surfaceBytes']==1934460
assert sum(x['bytes'] for x in n['assets'])==r['shelfBytes']==516000
assert [x['faces'] for x in n['assets']]==[3948,304,48]
assert sum(len(z) for z in n['lod'].values())==r['surfaceLodMatches']==27 and len(n['gates'])==r['shelfLodMatches']==14
for g in n['gates']:
 assert g['mesh']==([2,3996] if g['id'] in ('shelf','young','low-near') else [1,304] if g['id'] in ('fork','low-far') else [0,0])
assert not any(n['bus'][k] for k in ['cross','underAbove','aboveUnder'])
assert n['bus']['steps']==len(n['trace'])==sum(n['bus']['gate'].values())==809
assert set(n['bus']['gate'])=={'L0/bower','L0/roost','L+1/windward','L-1/empty','L-2/cascade'}
E={e['id']:e for e in n['events']}
J={e['id']:e for e in j['events']}
for name,dist in r['entranceDeltaMetres'].items():
 assert math.isclose(math.dist(E[name]['p'],J[name]['p']),dist,abs_tol=1e-10) and dist<.01
 assert E[name]['surface']==J[name]['gated']
for e in E.values():
 assert e['ground'] and e['railClear'] and not (e['block'] or e['rider'] or e['carrier'] or e['swim'] or e['fallback'])
 if e['layer']!='L-2':assert e['gated']==[0,0]
 if e['layer'].startswith('L-'):assert all(not any(v) for v in e['surface'].values())
def act(k):return [z for z in n['actions'] if z['action']==k]
trips=act('travel')
assert [q['step'] for q in trips]==[41,647,684,721,757,793]
assert [q['layer'] for q in trips]==['L-2','L0','L+1','L0','L-1','L-2']
assert all(q['owner']=='' and not q['open'] for q in trips)
assert [q['prior'] for q in trips][:2]==['bower','cascade'] and trips[0]['xz']==trips[-1]['xz']==[-106,-160]
assert [q['owner'] for q in act('select')]==['tea','bower','','bower','meadow','bower','cascade','','cascade','cascade','roost','','windward','','lake','prism']
assert [q['step'] for q in act('visibilitychange')]==[172] and 275 in [q['step'] for q in act('map')]
badge='已收录 · 一滴过双檐'
assert len(n['menus'])==26
for q in n['menus']:
 tabs=q['tabs']
 assert len(set(tabs)&{'m04Cascade','m04Bower','m04Windward','m04Roost'})<=1
 if 'm04Cascade' in tabs:assert q['part'] in ('fork','eaves','return','revisit-fork')
 if q['part'] in ('fork','eaves','return','revisit-fork','prism'):assert not (set(tabs)&{'m04Bower','m04Windward','m04Roost'})
assert {v['step'] for v in n['menus'] if v['tabs'].get('m04Cascade')==badge}=={643,825}
assert [v['step'] for v in n['transitions'] if v['hint']==badge]==[n['trip']['stamp']]==[487]
assert not E['retained']['activeTour'] and not E['readback']['activeTour']
rows=n['trace'];index={row[0]:row for row in rows}
assert [x[0] for x in rows]==[i for i in range(11,826) if i not in {q['step'] for q in trips}]
assert all(x[9:]==['11',''] for x in rows)
assert all(index[q['steps']][2:5]==q['p'] for q in E.values())
assert [v['key'] for v in n['legs']]==['KeyD','KeyD','KeyA']
assert all(row[6]==next((l['key'] for l in n['legs'] if l['start']<row[0]<=l['end']),'') for row in rows)
start,end=n['trip']['begin'],E['returned']['steps']
assert [start,end]==r['fourSteps']==[73,505] and n['trip']['turn']==362
part=[index[i] for i in range(start,end+1)]
assert len(part)==r['legRows']==433 and all(z[5] and z[7:9]==['L-2','cascade'] for z in part[1:])
assert sha(json.dumps([z[1:] for z in part],separators=(',',':'),ensure_ascii=False).encode())==r['legSHA256IgnoringStep']
dist=[math.dist(i[2:5:2],j[2:5:2]) for i,j in zip(part,part[1:])]
drift=math.dist(part[0][2:5],part[-1][2:5])
assert max(dist)<.14 and math.isclose(sum(dist),n['trip']['metres'],abs_tol=1e-9) and math.isclose(drift,n['trip']['drift']) and drift<.20
assert len(n['pearl'])==r['pearlRows']==87 and n['pearl'][0][1:]==n['pearl'][-1][1:]
assert n['view']['step']==E['falling']['steps']==330 and all(not (v['solidAhead'] or v['shelfAhead']) for v in E['falling']['sight']['tests'])
assert n['view']['eye']==E['falling']['eye'] and n['view']['bead']==E['falling']['xyz']
assert {k:v['sha256'] for k,v in n['view']['counts'].items()}==r['meshHashes']
assert r['identicalExceptStep'] and r['identicalDropIgnoringStep'] and r['fovDegreesDelta']<1e-10
for name,key in [('first','young'),('falling','watch'),('returned','fork')]:
 assert math.dist(E[name]['p'],plan[key])<.20
print(f"Native | {len(rows)} rows, 26 menus, {len(part)} matched rows, {sum(dist):.6f} m, drift {drift:.6f} m, stamp 487, retained 825")
print("Entry checks 96/99. Source rollbacks checked. LOD matches 27+14. No observed cross-layer leaks.")

g=report('gate');w=report('web')
assert g['attempts']==1 and g['code']==0 and g['browserStarted'] and g['resolution']==[800,450]
assert w['driver']==g['driver']==sig(D/'visit.mjs')
assert w['manifest']==g['manifest']==a['manifest']
assert w['entry']=='https://appassets.androidplatform.net/index.html'
assert w['status']=='COMPLETE' and w['closed'] and w['fresh'] and not w['errors'] and not w.get('failure')
assert all(k['trusted'] for k in w['events'])
for typ in ['keydown','keyup']:
 assert [v['key'] for v in w['events'] if v['type']==typ]==['KeyM','KeyM','KeyW','KeyS']
clicks=[v for v in w['events'] if v['type']=='click']
assert any(v.get('owl')=='silver' for v in clicks)
assert {'atlas','ws-land','wayNavigate'}<=set(v.get('id') for v in clicks)
assert '沿林径看双鸮' in w['offer']
points={v['label']:v for v in w['states']}
assert list(points)==['spawn','forest','approach','watch','turned','returned']
assert all(v['ground'] and not v['paper'] for v in points.values())
assert all(q['quality']==2 and not q['auto'] and q['locked'] and q['buffers']==[1,1] and not(q['fallback'] or q['lost'] or q['busy'] or q['bypass']) for q in w['path'])
assert '站稳看北偏西' in points['watch']['route'] and '两只林鸮' in points['turned']['route']
assert '已收录' in points['returned']['route'] and '月耳菌上的夜哨' in points['returned']['route']
assert points['turned']['p'][2]<-19.8 and points['returned']['p'][2]>-16.6
assert points['turned']['steps']<=next(v['steps'] for v in w['events'] if v['type']=='keydown' and v.get('key')=='KeyS')
a=points['approach'];b=points['returned']
sample=[v for v in w['path'] if a['steps']<=v['steps']<=b['steps'] and not v['paper']]
assert sample[0]['p']==a['p'] and sample[-1]['p']==b['p']
metres=sum(math.dist(i['p'][::2],j['p'][::2]) for i,j in zip(sample,sample[1:]))
error=math.dist(a['p'],b['p'])
assert math.isclose(metres,g['sampledPlanarMetres'],abs_tol=1.e-9) and math.isclose(error,g['guideToStampXYZ'],abs_tol=1.e-9)
assert len(sample)==g['samples'] and g['stamp']==b['steps']
for key,v in w['images'].items():
 assert key=='return' and sig(D/'return.jpg')==v['sha256'] and v['steps'][0]>=b['steps']
print(f"Web | {len(sample)} movement samples, {metres:.6f} m sampled XZ, drift {error:.6f} m, stamp {b['steps']}. No handset test.")
assert w['frameError']=='TimeoutError' and not w['images'] and w['loaded']==89
assert len(w['path'])==46 and len(sample)==37 and all(v['ground'] for v in sample)
assert max(q['steps']-p['steps'] for p,q in zip(sample,sample[1:]))==g['maxStepGap']==6
assert [q['steps'] for q in w['path'] if '已收录' in q['route']]==[281,287,293]
assert sig(D/'web.json')=='a8f43f5171404ec4b365891388507ab3d6768e638375118ddc2a0ecdcf3122f8'
print('Post-stamp screenshot HOLD (18 s timeout). No second attempt.')
