"""Offline audit of a single archived candidate build and one fresh Web attempt."""
from pathlib import Path
import hashlib,json,math
from collections import Counter
assert __debug__
here=Path(__file__).resolve().parent
read=lambda n:json.loads((here/n).read_bytes())
sha=lambda b:hashlib.sha256(b).hexdigest()
h=lambda n:sha((here/n).read_bytes())
b=read('build.json')
m=read('manifest.json')
o=read('once.json')
assert h('build.json')=='02d3fd5708ba28a848ef3d2c7787b98c26da36ea021b48cf8eef5d663ad83abc'
assert b['source']=='b781b2a6ecd3a2f1db5b09544203d6b61aa6696642e02d270b4b4b7bb7c545d7'
assert b['base']=='3771d1c9562b010e76c44aed9769e1072a7faaa5'
assert b['sourceFiles']==870 and len(b['delta'])==13 and b['pins']==96 and b['flags']==57 and not b['flagsAdded']
assert b['assetsLinked']==70 and b['byPath']==86 and b['chunks']==29 and b['tsc'] and b['storage']==30 and b['rejected']==6
assert b['manifestFile']==h('manifest.json')
assert b['files']==len(m)==len(set(x['name']for x in m))==101
assert [x['name']for x in m]==sorted(x['name']for x in m)
stamp=sha(json.dumps(m,ensure_ascii=False,separators=(',',':')).encode())
assert b['manifest']==o['input']==stamp and b['verify']=='OK 101 '+stamp
assert b['index']==next(x['sha256']for x in m if x['name']=='index.html')
assert o['exclusive'] and o['attempts']==1 and o['started'] and o['driver']==h('touch.mjs')
assert o['browser']=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
assert h('prepare.py')=='63bfb1bbbd91f2e3e9fe75ad1aa32c7e091c7480129725b9b783229e6df2d46e'
assert h('once.py')=='5c5124c2cf845b4a0e40eaf82195dfda6daad5039ce738e617e799e0c052d27b'
assert o['driver']=='13bae2cad2a6b4ced9571a6cda39fda7fba9f78de6d2deaea6dc2fd999e00528'
p=read('receipt.json')
assert p['source']==b['source'] and p['manifest']==stamp and p['launcher']==b['launcher']
assert p['fresh'] and p['documents']==1 and p['viewport']==[800,400]
assert b['index'] in p['asked'] and set(p['asked'])<={x['sha256']for x in m}
assert not p['missing'] and not p['errors']
ev=p['events']
evs=lambda k:[x for x in ev if x['name']==k]
def one(k):
 q=evs(k)
 assert len(q)==1,k
 return q[0]
assert one('document')['production']
ready=one('ready')
assert ready['q']==2 and not ready['adaptive'] and ready['multi']>=1 and ready['coarse']
meadow=one('meadow')
assert meadow['ground'] and meadow['saveSlot'] and not meadow['visits'] and not meadow['quests'] and meadow['unlockedCount']==1
assert meadow['place']=='风语草原' and 'L0' in meadow['level'] and math.dist(meadow['p'],[0,18.298,115])<.15
for v in (x for x in ev if 'solve' in x):
 assert v['n']==v['solve']==v['restore'] and v['high'] and not any(v[z]for z in ['lost','fallback','bypass','busy'])
 assert v['buffers']=='11' and v['vehicles']==5 and v['lifts']==2 and v['closed']
assert all(x['pointer']=='touch' and x['trusted'] and not x['off'] for x in p['touch'])
clicks=[x['key']for x in p['touch']if x['kind']=='click']
dom=read('ancestry.json')
assert dom['index']==b['index'] and [(x['id'],x['tag'],x['button'])for x in dom['nodes']]==[('map','button','map'),('radar','canvas','map')]
# Capture uses the closest button OR canvas. The child canvas itself receives
# pointerdown and click; pointerup may reach its enclosing button.
pointer=p['touch']
assert len(pointer)%3==0
ui=[]
for j in range(0,len(pointer),3):
 d,u,c=pointer[j:j+3]
 assert [x['kind']for x in [d,u,c]]==['pointerdown','pointerup','click']
 assert len(set((x['x'],x['y']) for x in [d,u,c]))==1
 actual={('map' if x['key']=='radar' else x['key'])for x in (d,u,c)}
 assert len(actual)==1
 ui.append(actual.pop())
assert ui[:7]==['map','L-2','chartIn','chartIn','chartIn','atlas','ws-land']
act=[x for x in ev if x['name'] in ['tap','pick']]
assert len(act)==len(ui)
assert all((x['x'],x['y'])==(y['x'],y['y'])for x,y in zip(act,pointer[2::3]))
layer=one('layer')
assert layer['layers']==5 and layer['all'] and layer['blank'] and len(layer['controls'])==6 and not any(t[1]for t in layer['controls'])
blank=one('pick')
assert blank['preview']=='传送至 L-2 · X -106.0 / Z -160.0'
assert (blank['x'],blank['y'])==(349,300)
arrival,grounded=one('arrival'),one('grounded')
assert math.dist(arrival['p'],grounded['p'])<.15 and grounded['n']>=arrival['n']+16
def checkPoint(v):
 assert v['ground'] and not v['busy'] and v['cap'] and v['phase']=='walk'
 assert 'L-2' in v['level'] and math.dist(v['p'],[-106,-25.988,-160])<.5
assert not arrival['paper'] and not grounded['paper']
checkPoint(arrival);checkPoint(grounded)
assert len(p['frames'])>0 and all(x['n']<y['n']for x,y in zip(p['frames'],p['frames'][1:]))
assert ui==['map','L-2','chartIn','chartIn','chartIn','atlas','ws-land','map','wayNavigate','dew','map','wayNavigate','dew']
assert len(pointer)==39 and clicks.count('radar')==3 and all(x['enabled']for x in evs('tap'))
assert len(evs('walking'))==2
offer,returnMenu=evs('walking')
assert all(v['layer']=='L-2' and v['title'].startswith('星图导航') and set(v['tabs'])=={'m04Cascade','m04Tour'}for v in (offer,returnMenu))
assert not offer['clear'] and '菌檐垂露'in offer['panel'] and '沿北壁寻露'in offer['panel']
assert '结束寻露指引' in returnMenu['panel'] and returnMenu['clear']
guided=one('guided');end=one('guide-ended')
assert offer['ms']<guided['ms']<returnMenu['ms']<=act[-1]['ms']<=end['ms']
assert not guided['paper'] and guided['hintVisible'] and all(z>0 for z in guided['routeBox'][2:])
assert '沿干路找幼菌'in guided['route'] and '6 m' in guided['route']
checkPoint(guided);checkPoint(end)
assert guided['n']==176 and guided['p']==grounded['p']==end['p']
underground=[x for x in p['frames'] if x['n']>pointer[20]['n']]
assert len(underground)==11 and all(x['ground'] and not x['busy'] and 'L-2' in x['level']for x in underground)
assert [x['n'] for x in underground if x['route']==guided['route']]==[176,182,188]
assert h('receipt.json')=='4faa4eb739d98bb7b6b051c383dbfc58415fe18d8f6136b72f04f61b7b2a405b'
assert h('once.json')=='4cac4907eedfe6863f90b9e58beea8fbf909952a0669f3649773edc428bbc50d'
assert h('ancestry.json')=='9dfd4aca1682646fe9f7e7ed19615587e9c1a99df57cb6978ded734e6dfb07b9'
assert o['exit']==1 and not p['complete'] and p['hold'] and not evs('map-reopened')
assert pointer[-1]['key']=='dew' and '结束寻露指引' in act[-1]['text']
assert not end['paper'] and end['route']==guided['route']
# A prior n + 6 threshold was stale before the release. Do not promote this to a passed exit.
click=pointer[-1]['n']
assert guided['n']+6==182 and end['n']==click==max(x['n']for x in p['frames'])==188
assert 'await settled(start.n,6)' in (here/'touch.mjs').read_text()
assert end['n'] < click+6 and not b['release'] and b['android']=='NOT RUN'
print('Verified Web build and observed prefix only:',stamp)
print('Touches',len(ui),'trusted events',len(pointer),'first stable xyz',grounded['p'],'hint',guided['route'])
print('HOLD: end tap at',click,'sampled at',end['n'],'with old threshold',guided['n']+6,'and no later step. No replay or handset claim.')
