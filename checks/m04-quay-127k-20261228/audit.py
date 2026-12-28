"""Offline evidence checks. No network, game, local profile or extra Python packages."""
import csv,gzip,hashlib,math,json,sys,xml.etree.ElementTree as ET
from pathlib import Path
assert __debug__
root=Path(__file__).resolve().parent
read=lambda p:json.loads((root/p).read_bytes())
sha=lambda p:hashlib.sha256((root/p).read_bytes()).hexdigest()
report=read('report.json');stage=read('stage.json');build=read('build.json')
assert stage['candidate']==build['source']==report['candidate']['source']
assert stage['parent']==stage['rollback']==report['reference']['source']=='572114b3de2a4056110772acecb389cb04c9700f63aa1541c565640d00f81c85'
assert stage['pins']==81 and stage['previousPinsRetained']==79 and stage['duplicateRefused'] and stage['reapplyIdentical']
assert stage['patch']==sha('quay.patch') and build['entries']==101 and build['unchangedAssets']==70
assert build['effective']==57 and build['storage']==30 and build['copyReject']==6 and build['observed']
assert build['reachable']==build['chunks']==29 and set(build['mounts'].values())=={1}
assert build['verified'][-1]=='OK 101 '+build['manifest']
patch=(root/'quay.patch').read_text()
paths=[x.split(' b/')[-1] for x in patch.splitlines() if x.startswith('diff --git ')]
assert sorted(paths)==sorted(stage['changed'])==['src/preview/m04-tour/tea-art.ts','src/preview/m04-tour/tea.ts','tools/m04-69.mjs']
added='\n'.join(x for x in patch.splitlines() if x.startswith('+') and not x.startswith('+++'))
for needle in ('PointLight','DirectionalLight','requestAnimationFrame','localStorage','setTranslation','warp(','setEnabled(','body.apply','phys.','rail.','fetch(','setInterval('):
 assert needle not in added,needle
def seq(path):
 f=gzip.open(root/path,'rt') if path.endswith('.gz') else (root/path).open()
 with f:return list(csv.DictReader(f))
def coords(q):return tuple(float(q[c]) for c in 'xyz')
for name,tag in [('k','reference'),('tea','candidate')]:
 data=report[tag];rows=seq(name+'-xyz.csv.gz')
 assert len(rows)==data['ticks']==data['solver']['restored']==data['solver']['steps']
 assert data['state']=='ROUND_TRIP' and data['receiver']==[True,True,True] and data['fleet']==[5,2]
 assert data['solver']['bypass']==0 and data['keys']==8
 assert data['strictEvents']==[[1,3,'air',3,4]]
 assert data['launchStars']==[5,20] and data['finishedStars']==[5,20,3] and data['saves']==2 and data['quay']
 assert len(data['ledger'])==1
 s=data['ledger'][0]
 assert s['id']=='windstars.base.star.004' and s['step']==data['pick']
 assert coords(rows[data['pick']-1])==tuple(s['at'])
 assert math.hypot(s['at'][0]-s['centre'][0],s['at'][2]-s['centre'][2])<1.8
 length=0
 for n,row in enumerate(rows,1):
  assert int(row['n'])==n==int(row['steps'])==int(row['restored'])
  assert all(int(row[x])==0 for x in ('wall','overlap','water','bypass','wake','retire'))
  assert row['layer']=='L0' and int(row['cap'])==1 and int(row['hp'])==100 and int(row['active'])==106
  assert int(row['ground'])==(n>3) and float(row['ny'])>.84
  assert int(row['quay'])==(n>=data['visit']) and int(row['star4'])==(n>=s['step'])
  assert int(row['stars'])==2+(n>=s['step'])
  if n>24:
   d=math.dist(coords(rows[n-2]),coords(row))
   assert d<.25
   length+=d
 assert abs(length-data['total'])<1e-7
 assert math.dist(coords(rows[23]),coords(rows[-1]))<.5
 for mark in seq(name+'-waypoints.csv'):
  assert math.dist(coords(mark),coords(rows[int(mark['step'])-1]))<.000002
 stick=seq(name+'-stick.csv.gz')
 assert stick[0]['event']=='pointerdown' and stick[-1]['event']=='pointerup'
 assert all(math.hypot(float(q['readX']),float(q['readY']))<1.001 for q in stick)
 if name=='tea':
  assert list(dict.fromkeys(int(r['i']) for r in rows))==list(range(26))
  assert rows[-1]['i']=='0' and data['snap']=={'index':0,'visited':[],'stamped':True}
  decisions=seq('controls.csv')
  assert len(decisions)==300
  for q in decisions:
   n=int(q['after']);idx='↑↗→↘↓↙←↖'.index(q['cue'][0]);amp=float(q['amplitude'])
   item=next(s for s in stick if int(s['after'])==n and s['event']!='pointerup')
   assert math.dist((float(item['x']),float(item['y'])),(amp*math.sin(idx*math.pi/4),amp*math.cos(idx*math.pi/4)))<1e-6
  assert len(data['menus'])==4 and '已收录' in data['menus'][-1][1]
  assert all(any(s in txt for n,txt in data['messages']) for s in ['再看看','答对','已找到','已回到'])
  assert len(data['art'])==4 and all(not a['shadow'] for a in data['art'])
  assert sum(a['triangles']*a['count'] for a in data['art'])==31441
 print(name,len(rows),'steps',round(length,6),'m')
assert report['reference']['inventory']==report['candidate']['inventory']
assert report['straightStop']['wall'] and report['straightStop']['n']==495
assert report['earlierHold']['n']==1090 and report['earlierHold']['s']['bypass']==1 and report['earlierHold']['g']['reason']=='out-of-domain-or-motion'
h=report['inputControl']
assert h['sameBeforeFailure']==1089 and h['sameAssertionData'] and h['referenceProp'][-1]['cells']==8400
assert len(read('menu.json')['checks'])==9
assert len(ET.parse(root/'route.svg').findall('.//{http://www.w3.org/2000/svg}polyline'))==6
if len(sys.argv)>1:
 assert sys.argv[1:]==['--native-only']
 print('Native evidence OK. Separate early-cadence HOLD retained.')
 sys.exit(0)
a,b=read('web-before.json'),read('web-after.json')
assert a['manifest']=='8b9dba583514dd49f275ea385bf23f66282f9263ebbcdb74fa9223146bee26f4'
assert b['manifest']==build['manifest'] and b['launcher']==build['launcher']
for x in (a,b):
 assert x['entries']==101 and not x['fresh'] and x['quality']==2 and not x['errors'] and x['originalUnchanged']
 assert x['title']=='星图导航 · L0 · 3 m' and '六境游记 · 已访 0/6' in x['menu']
assert a['position']==b['position'] and a['viewport']==b['viewport']==dict(width=960,height=600)
assert '紫藤寻星' in b['menu'] and '紫藤寻星' not in a['menu'] and '两只青罐之间' in b['riddle']
assert all(any(s in t for t in b['controls']) for s in ['看茶罐','地图答题','一只','正门入棚','清除导航'])
scene=read('web-scene.json')
assert scene['manifest']==b['manifest'] and scene['failedCapture']=='riddle.jpg'
assert 'HUD 看清茶罐后，打开地图答题' in scene['observed']
assert all(sha(f)==digest for f,digest in scene['files'].items())
for name in ['before','after','garden']:
 buf=(root/(name+'.jpg')).read_bytes()
 assert buf[:2]==b'\xff\xd8' and buf[-2:]==b'\xff\xd9' and b'Exif\x00' not in buf
 start=buf.index(b'\xff\xc0')
 assert int.from_bytes(buf[start+5:start+7],'big')==600 and int.from_bytes(buf[start+7:start+9],'big')==960
listing=(root/'SHA256SUMS').read_text().splitlines()
names=[]
for entry in listing:
 digest,f=entry.split('  ',1)
 assert Path(f).name==f and sha(f)==digest
 names.append(f)
assert sorted(names)==sorted(p.name for p in root.iterdir() if p.is_file() and p.name!='SHA256SUMS')
print('Web evidence and file integrity OK. Earlier HOLD retained.')
