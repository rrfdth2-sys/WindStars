"""Standard-library audit. No browser launch, world replay, network or private assets."""
from pathlib import Path
import math,json,sys,hashlib,statistics,subprocess
if not __debug__:raise RuntimeError('show assertions')
d=Path(__file__).resolve().parent
read=lambda k:(d/k).read_bytes()
doc=lambda k:json.loads(read(k))
sha=lambda k:hashlib.sha256(read(k)).hexdigest()
entry=doc('entry.json')
base='e37e8827227d66160aa8c371456c0f81b2f62a51'
assert entry['base']==base and entry['counts']==[873,99,12]
assert entry['verify']=='OK 101 '+entry['manifest']
assert sha('entry.json')=='c88d46b9aca0e743833d16603f9980c8591736e4ae8bde693e84e4f44468e1c4'
assert sha('reference.json')=='4f507c7372058825dd63a7461ddb05d54b965f7050fa8b9a84e725148c69d8f9'
ref=doc('reference.json')
assert entry['native']==ref['source'] and ref['gates']['shelf']==[2,3996] and ref['gates']['fork']==[1,304]
assert ref['gates']['wrong-mode']==[0,0] and ref['bufferBytes']==516000
if (d.parent/'m04-four-atlas-20261230'/'native.json').exists():
 assert subprocess.check_output([sys.executable,'-B',str(d/'reference.py')])==read('reference.json')
w=doc('web.json')
assert sha('visit.mjs')==w['driver']=='4a0e97d6a71f3d774b7fd1aa232158bf653b4f0f0f9908e853e7318c739600ab'
assert sha('once.sh')=='db1d36a7c0c42fa7dd72fb0b2749b2f82b24c5e79ece336d1d38a4320a387c4a'
driver=read('visit.mjs').decode()
assert not any(k in driver for k in ('readPixels','toDataURL','localStorage','sessionStorage','game.warp','dispatchEvent'))
assert driver.count('page.screenshot(')==1 and driver.index('page.screenshot(')>driver.index("result.status='COMPLETE';dump()")
assert w['entry']=='https://appassets.androidplatform.net/index.html' and w['manifest']==entry['manifest']
assert w['fresh'] and w['viewport']==dict(width=800,height=450)
path=w['path']
states={s['label']:s for s in w['states']}
events=w['events']
assert all(e['trusted']for e in events)
assert w['preview']=='传送至 L-2 · X -106.0 / Z -160.0' and '沿北壁寻露' in w['offer']
assert [s['type'] for s in events[:12]]==['keydown','keyup','click','wheel','wheel','wheel','click','click','keydown','keyup','click','click']
assert [e.get('key')for e in events[:12]if 'key'in e]==['KeyM']*4
assert events[2]['layer']=='L-2' and all(e['id']=='atlas'for e in events[3:7])
assert events[7]['id']=='ws-land' and events[10]['id']=='wayNavigate' and events[11]['guide']=='dew'
assert all(e['type']in ('keydown','keyup') and e['key']in ('KeyA','KeyD') for e in events[12:])
assert len(states)==len(w['states']) and len(path)>7
assert sum(r['paper'] for r in path)==2
for s in w['states']:
 assert {k:v for k,v in s.items() if k!='label'} in path
 assert s['ground'] and not s['paper']
for r in path:
 assert r['buffers']==[1,1] and r['locked'] and r['restored']==r['steps']
 assert not any(r.get(k) for k in ('bypass','fallback','busy','reject','lost'))
 assert r['quality']==2 and not r['auto'] and r['canvas']==[800,450]
 assert r['renderer']['calls']>0 and r['renderer']['triangles']>0
assert [s['steps'] for s in path]==sorted(s['steps'] for s in path)
assert states['spawn']['level'].startswith('L0') and states['fork']['level'].startswith('L-2')
stamp='已收录 · 一滴过双檐'
stage=[('spawn',''),('fork',''),('guide','沿干路找幼菌'),('first','找到小扇菌'),('east','顺着菌群找双檐'),
       ('second','等菌檐凝露'),('falling','看水珠落到下一层菌盖'),('observed','沿干路回岔口'),('returned',stamp)]
assert list(states)==[k for k,t in stage[:len(states)]]
for name,word in stage:
 if name in states:assert word in states[name]['route']
start=states['guide']['steps']
end=states.get('returned',path[-1])['steps']
legs=[s for s in path if start<=s['steps']<=end and not s['paper']]
distance=lambda p,q:math.dist(p[::2],q[::2])
total=lambda ss:sum(distance(t['p'],u['p'])for t,u in zip(ss,ss[1:]))
assert all(s['level'].startswith('L-2') for s in legs)
assert all(0<b['steps']-a['steps']<=6 and distance(a['p'],b['p'])<.55 for a,b in zip(legs,legs[1:]))
assert all(abs(s['p'][1]+26)<.46 and abs(s['p'][2]+160)<2.35 and -108.1<=s['p'][0]<=-92.5 for s in legs)
target={'fork':('fork',1.18),'guide':('fork',1.18),'first':('young',.84),'east':('young',.84),
 'second':('watch',.84),'falling':('watch',.84),'observed':('watch',.84),'returned':('fork',1.18)}
for name,(anchor,limit) in target.items():
 if name in states:assert distance(states[name]['p'],entry['plan'][anchor])<limit

assert sha('web.json')=='7946da7771c8da34ce8cc84ccb34071ee26280497972c7d6aa1f6300212fd8b4'
assert sha('web.log')=='88ece77bcde01e29f346939883af7eb4c2ee20b76460c8481eea1c20e58ee0d2'
assert read('web.exit')==b'0\n' and w['status']=='COMPLETE' and w['closed'] and not w['errors'] and w['loaded']==89
assert not w.get('frameError') and not w.get('failure') and len(states)==len(stage)
assert w['stages'][-1]['name']=='complete'
assert len(path)==86 and len(legs)==66 and len(events)==18 and start==56 and end==446
assert [r['steps']for r in path if not r['ground']]==[50]
assert [r['steps'] for r in legs]==list(range(start,end+1,6))
assert all(r['ground'] and r['colliders']==19643 and r['bodies']==627 for r in legs)
assert all(leg['title']=='悬瀑望台'for leg in [states[k] for k in ['first','east','second','falling','observed']])
assert [(e['type'],e['key'],e['steps'])for e in events[12:]]==[
 ('keydown','KeyD',62),('keyup','KeyD',140),('keydown','KeyD',188),('keyup','KeyD',230),('keydown','KeyA',326),('keyup','KeyA',440)]
assert [s['steps'] for s in states.values()]==[42,49,56,140,188,230,266,326,446]
assert [x['steps']for x in legs if '看水珠落到下一层菌盖'in x['route']]==list(range(266,326,6))
assert any(x['steps']==434 and x['route']=='在岔口停步收录'for x in legs)
assert all(x['route']==stamp for x in path if x['steps']>=end)
assert legs[-1]['route']==stamp
turn=states['observed']['steps']
out=[r for r in legs if r['steps']<=turn]
back=[r for r in legs if r['steps']>=turn]
assert all(b['p'][0]>=a['p'][0]for a,b in zip(out,out[1:]))
assert all(b['p'][0]<=a['p'][0]for a,b in zip(back,back[1:]))
assert min(r['p'][2]for r in legs)==max(r['p'][2]for r in legs)
assert abs(total(legs)-total(out)-total(back))<1e-9 and 17.413<total(legs)<17.415
shot=w['images']['return']
assert shot['steps']==[446,530] and path[-1]['steps']==530
assert sha('return.jpg')==shot['sha256']=='e7091052faf61ad79fb0233d667f156c90f8b8e05eaa87a46c2b60ff7e200521'
pic=read('return.jpg')
assert pic.startswith(b'\xff\xd8') and pic.endswith(b'\xff\xd9') and len(pic)==shot['bytes']==89222
sof=pic.index(b'\xff\xc0')
assert int.from_bytes(pic[sof+5:sof+7],'big')==450 and int.from_bytes(pic[sof+7:sof+9],'big')==800
def counts(which):
 data=[s['renderer'][which] for s in legs]
 return dict(min=min(data),median=statistics.median(data),max=max(data))
def series(s):
 return {k:s[k]for k in ['label','steps','p','title','route','renderer']}
bounds={k:counts(k)for k in ['calls','triangles']}
assert bounds['calls']['min']==454 and bounds['calls']['max']==477 and bounds['triangles']['min']==1227778 and bounds['triangles']['max']==1352107
# D reaches the same two pre-existing zones as in the previous CPU session.
# Compare spatial proximity only, not counters from these very different tests.
nmap={s['id']:s for s in ref['checkpoints']}
compare={}
for k,ap in [('guide','guide'),('east','east'),('falling','falling'),('returned','returned')]:
 p=states[k]['p']
 compare[k]=dict(metres=math.dist(p,nmap[ap]['p']),cpuStep=nmap[ap]['steps'],webStep=states[k]['steps'])
 assert compare[k]['metres']<.4
drop=[r for r in legs if r['steps']in (314,320,326)]
assert len(drop)==3
for k in ['p','quality','hour','ground','active','weather','colliders','bodies','canvas']:
 assert drop[0][k]==drop[1][k]==drop[2][k]
assert drop[0]['renderer']==drop[2]['renderer']
fallDelta=[drop[0]['renderer'][k]-drop[1]['renderer'][k]for k in ['calls','triangles']]
assert fallDelta==[1,ref['localAssetsFacesAndBytes']['m04d/cascade-drop'][0]]
assert all(e['steps']<=230 or e['steps']>=326 for e in events)
assert states['observed']['p']==states['falling']['p']
gate=dict(scope='Single offline diagnostic Web session. Travel to L-2 fork only. Measured real input with HUD state changes. No screenshot of the falling drop, no device performance, save or Android claim.',
 base=base,manifest=w['manifest'],driver=w['driver'],raw=sha('web.json'),exit=0,attempts=1,
 guard='non-blocking flock -n -E 73 -o plus active renderer check',status=w['status'],events=len(events),allTrusted=True,
 quality=2,adaptive=False,canvas=legs[0]['canvas'],preview=w['preview'],guards=len(path),ungroundedSamples=[50],
 walk=dict(start=start,turn=turn,stamp=end,rangeSamples=len(legs),stride=6,walkUngrounded=0,walkBodies=627,walkColliders=19643,
 eastXZ=total(out),westXZ=total(back),sumXZ=total(legs),z=legs[0]['p'][2],
 driftXYZ=math.dist(legs[-1]['p'],legs[0]['p']),toTargetXZ=distance(legs[-1]['p'],entry['plan']['fork'])),
 sceneRanges=bounds,stationaryWindow=[dict(steps=x['steps'],route=x['route'],**x['renderer'])for x in drop],
 observedWholeSceneDelta=fallDelta,interpretation='Matches one bead mesh in size. No per-mesh GPU attribution.',states=[series(s)for s in w['states']],nativeReferenceDeltas=compare,shot=shot)
if sys.argv[1:]==['--gate']:
 print(json.dumps(gate,indent=1,ensure_ascii=False));raise SystemExit(0)
assert len(sys.argv)==1 and doc('gate.json')==gate
if (d/'SHA256SUMS').exists():
 checks=[line.split('  ') for line in read('SHA256SUMS').decode().splitlines()]
 assert sorted(name for h,name in checks)==sorted(f.name for f in d.iterdir()if f.is_file()and f.name!='SHA256SUMS')
 for digest,name in checks:assert sha(name)==digest
print("L-2 only. Verified one Web run, 18 trusted events, %.3f m, stamp step %d, post-stamp JPEG. No handset claim."%(total(legs),end))
