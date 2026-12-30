"""Offline proof checks. No network, untracked assets or game runtime needed."""
from pathlib import Path
import hashlib,json,math,sys
if not __debug__:raise RuntimeError('assertions required')
d=Path(__file__).resolve().parent
get=lambda k:json.loads((d/k).read_bytes())
pin=lambda k:hashlib.sha256((d/k).read_bytes()).hexdigest()
entry=get('entry.json')
assert pin('entry.json')=='e43269765538163bed2af4084ebcef9af2c578084f59f60b97635c6a46369d7c'
assert entry['base']=='e37e8827227d66160aa8c371456c0f81b2f62a51'
assert entry['verify']=='OK 101 '+entry['manifest']
assert entry['counts']==[873,99,12]
assert pin('web.json')=='d75ae3c82d9b9f61ede31bb043cba29fc6da40769ba884f5a254c7c4346ba7fa'
assert pin('once.sh')=='8acd378c6672d061c9a243d1162f2b2e2a5db455b2f45d26b1e6bb512fe040c5'
assert pin('web.log')=='319741628e3cb3f3a4fc47a8344b6ee78428b5a12edc23241a0cfe1e72a18878'
w=get('web.json')
assert pin('visit.mjs')==w['driver']=='71f5a19e14237036f979060b17b01228d91de45233b03332f612814ad339ce2e'
assert w['manifest']==entry['manifest'] and w['entry']=='https://appassets.androidplatform.net/index.html'
assert w['closed'] and w['fresh'] and w['loaded']==89 and not w['errors']
assert w['status']=='HOLD' and w['images']=={} and (d/'web.exit').read_bytes()==b'1\n'
assert w['failure']==dict(phase='watch',name='Error',reason='No qualifying telemetry: takeoff')
assert (d/'web.log').read_text().splitlines()[-1]=='STOP '+json.dumps(w['failure'],separators=(',',':'))
assert '沿花坡寻蓝蝶' in w['offer'] and '逐蜜' in w['offer']
ev=w['events']
assert len(ev)==10 and all(e['trusted'] for e in ev)
assert [e['type'] for e in ev]==['keydown','keyup']+['pointerdown','pointerup','click']*2+['keydown','keyup']
assert [(e['key'],e['steps'])for e in ev if 'key' in e]==[('KeyM',48),('KeyM',48),('KeyW',52),('KeyW',160)]
assert all(e['id']=='wayNavigate' for e in ev[2:5]) and all(e['bower']=='swallowtail' for e in ev[5:8])
s=w['path']
assert len(s)==27 and sum(x['paper'] for x in s)==1
assert [x['label'] for x in w['states']]==['spawn','approach','watch']
for x in w['states']:assert {k:v for k,v in x.items() if k!='label'} in s
for x in s:
 assert x['quality']==2 and not x['auto'] and x['canvas']==[800,450]
 assert x['locked'] and x['buffers']==[1,1] and x['ground'] and x['title']=='风语草原'
 assert not any(x.get(k) for k in ['lost','bypass','reject','fallback','busy','sample'])
 assert x['restored']==x['steps'] and x['weather']==0
 assert all(k not in x['route'] for k in ('起飞','落在金盏','收录'))
leg=s[3:]
assert leg[0]['route'].endswith('两丛花之间 · 8 m')
assert all(0<b['steps']-a['steps']<=6 and b['p'][2]<a['p'][2] for a,b in zip(leg,leg[1:]))
xz=lambda a,b:math.dist(a[::2],b[::2])
metres=sum(xz(a['p'],b['p']) for a,b in zip(leg,leg[1:]))
assert 8.118<metres<8.119
watch=[x for x in leg if x['steps']>=160]
assert [x['steps']for x in watch]==[160,166,172,178,184]
for x in watch:
 assert not x['paper'] and x['route']=='站稳看花 · 让红黄两朵花入画'
 assert xz(x['p'],entry['watch'])<1.12 and abs(x['p'][1]-entry['watch'][1])<.86
last=leg[-1]
gap=xz(last['p'],entry['watch'])
gate=dict(base=entry['base'],manifest=entry['manifest'],driver=w['driver'],attempts=1,code=1,raw=pin('web.json'),
 guard='flock -n -E 73 -o plus active renderer check',trusted=len(ev),quality=2,adaptive=False,canvas=last['canvas'],
 samples=len(s),walkSamples=len(leg),sampledPlanarMetres=metres,start=leg[0]['p'],end=last['p'],watchDistanceXZ=gap,
 verticalDelta=last['p'][1]-entry['watch'][1],released=160,afterRelease=[x['steps']for x in watch[1:]],
 fixedStepSeconds=(last['steps']-160)/60,timeoutMs=67000,atEnd=last['renderer'],exit=w['failure'],
 result=dict(approach='PASS',takeoff='HOLD',landing='NOT RUN',returnS='NOT RUN',journal='NOT RUN',image='NOT RUN'),
 receipt='Partial Web evidence only. The optional height amendment was neither installed in the Web entry nor shown to solve this timeout.')
if sys.argv[1:]==['--gate']:
 print(json.dumps(gate,indent=1));raise SystemExit(0)
assert len(sys.argv)==1 and gate==get('gate.json')
assert pin('sight.json')=='0c702014a87853c151ef22039ac3e013cd6e8da4c606dee86a3dd09fe4ce03e3'
model=get('sight.json')
assert model['input']['web']==pin('web.json')
assert model['timing']['postReleaseRows']==gate['afterRelease']
assert model['timing']['minEligibleObservations']==4 and model['timing']['hintBeforeObserve']
at=model['estimate']
assert at['foot']==last['p'] and at['viewport']==last['canvas']
assert len(at['heads'])==2 and all(t['within']for t in at['heads'])
c=model['control']
assert abs(c['nativeBoom']-c['terrainEstimate'])<1e-5
assert c['lowReplay']['perch']['clearCentre']==35 and c['lowFootDeltaMetres']<.0005
assert at['perch']['clearCentre']==48 and at['perch']['onScreen']==10972 and at['perch']['silhouette']==11195
assert at['perch']['minOnScreen']==.98 and at['perch']['bounds'][1][0]<0
assert pin('arc.json')=='22678b83c6af8891a4fc870975f52a5308bdde61d22a8093f3f3a539e2f934e9'
motion=get('arc.json')
delta=get('delta.json')
assert pin('arc.patch')==delta['patch']==motion['patch']=='a4792db1fef724c97fd3aa722bfed7349cdf63bf7c5f07348c6b8fdafedd94b9'
a='src/preview/m04-tour/bower-art.ts'
assert set(delta['before'])==set(delta['after'])=={a,'tools/m04-69.mjs'}
assert entry['meadow'][a]==delta['before'][a]==model['input']['matchingSources'][a]
assert motion['artSource']==[delta[k][a] for k in ['before','after']]
assert motion['duration']==entry['span']==1.85 and motion['samples']==112 and motion['triangles']==386
assert delta['pins']==[99,99] and delta['tscExit']==delta['summarySyntax']==0
assert delta['repeatRejected'] and delta['reverseExact'] and delta['unchangedInput']
edits=[l for l in (d/'arc.patch').read_text().splitlines() if l.startswith(('+','-')) and not l.startswith(('+++','---'))]
assert len(edits)==4 and all(l[1:].strip().startswith('blue.position.y+=')for l in edits[:2])
assert delta['before'][a] in edits[2] and delta['after'][a] in edits[3]
assert motion['oldCameraTrace']==model['input']['native']
expected=[
 ('native-view',63,31,84,756,1344),
 ('native-observe',62,31,86,744,1344),
 ('Web-foot-estimate',49,41,94,588,1344),
 ('old-low-estimate',112,0,0,1299,1220)]
for r,(name,n,miss,cropped,orig,trial) in zip(motion['records'],expected,strict=True):
 assert r['source']==name and r['phases']==12
 t=r['track']
 assert [row[0] for row in t]==list(range(112)) and t[0][1]==t[0][2] and t[-1][1]==t[-1][2]
 for i,k in enumerate(['before','after'],1):
  rows=[line[i]for line in t]
  m=r[k]
  assert all(0<=q[5]<=q[4]*12 and q[2]<=q[1]<=q[3]for q in rows)
  assert m['inFrame']==sum(q[4]for q in rows)==(n if i==1 else 112)
  assert m['wholeMeshAbove']==sum(q[3]<0 for q in rows)==(miss if i==1 else 0)
  assert m['anyVertexAbove']==sum(q[2]<0 for q in rows)
  assert m['centreInsideAndClearOfGrass']==sum(q[5]for q in rows)==(orig if i==1 else trial)
  assert m['tested']==1344 and m['highestCentreY']==min(q[1]for q in rows)
 assert r['after']['anyVertexAbove']==cropped
assert motion['records'][2]['foot']==last['p']
assert motion['records'][2]['after']['landing'][:2]==at['perch']['pixel']

trial=get('screening.json')
for row,series in zip(trial['rejected'],motion['records'],strict=True):
 assert row['source']==series['source'] and row['tested']==1344
 assert row['base']==series['before']['centreInsideAndClearOfGrass']
 assert row['retained']==series['after']['centreInsideAndClearOfGrass']
 assert len(row['firstByStep'])==112 and all(0<=n<=12 for n in row['firstByStep'])
 assert sum(row['firstByStep'])==row['first']
assert trial['rejected'][-1]['first']==1049
for source in ('../m04-four-atlas-20261230/audit.json','../m04-four-atlas-20261230/checked.json','../m04-silver-step-20261230/perch.json'):
 k={'audit.json':entry['parentAudit'],'checked.json':entry['parentCheck'],'perch.json':motion['oldCameraTrace']}[Path(source).name]
 if (d/source).is_file():assert pin(source)==k
assert not any(d.glob('*.jpg')) and not any(d.glob('*.png'))
if (d/'SHA256SUMS').exists():
 pairs=[line.split('  ')for line in (d/'SHA256SUMS').read_text().splitlines()]
 assert sorted(name for h,name in pairs)==sorted(p.name for p in d.iterdir() if p.is_file() and p.name!='SHA256SUMS')
 for h,name in pairs:assert pin(name)==h
print(f"Evidence OK. Web HOLD after {metres:.3f} m. No recorded flight, S, journal or photo. Isolated arc projection checked, low angle HOLD.")
