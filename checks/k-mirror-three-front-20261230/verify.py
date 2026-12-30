"""Offline evidence readback. Optionally supply the merged private coach/ and web1/ directories."""
from pathlib import Path
import sys,lzma,math,hashlib,json
assert __debug__
d=Path(__file__).resolve().parent
h=lambda body:hashlib.sha256(body).hexdigest()
def read(k,expected):
 data=(d/k).read_bytes()
 if k.endswith('.xz'):data=lzma.decompress(data)
 assert h(data)==expected,k
 return json.loads(data)
ins=read('inputs.json','11d5fbd0a1de3de966e0c04c551fa185ecf14f5ad997d7a7e65a81b954fd9bed')
s=read('source.json','467c0efae9cfc8a99899750385f996f91f7694a2e1dd8592a48811f1e96534be')
b=read('build.json','b492f86a342057fe74322161f7562b42c873fb1e97d8bb07e7a66b65d0857f5d')
c=read('control.json','32d8881b3fc921dd33bf44a89fa4815d2e1eb357f312d48091ac63ecf76bff51')
r=read('walk.json.xz','8419d25adaaf62972ae95f5904356e15e277bcfa8dafef30256e25b460608048')
a=read('seat.json.xz','a9678b217a3f75b26986e11fa6de22b034e4b5757af5b0409ff6ababedb69996')
assert s['base']==b['base']=='3771d1c9562b010e76c44aed9769e1072a7faaa5'
assert s['states']['combined']==b['source']==c['source']==r['source']==a['source']
assert len(ins)==19 and len({q['path'] for q in ins})==19 and s['pins']==[87,96]
assert s['shared']==['tools/m04-69.mjs'] and not s['sharedPinChanges']
assert s['sourceCount']==[861,870] and s['untouched']==855 and not s['newRailM']
assert s['patch']==b['patch']==h((d/'front-on-journals.patch').read_bytes())
assert b['delta']==sorted(s['delta'])==['src/game.ts','src/main.ts','tools/m04-69.mjs']
assert len(s['applied'])==21 and [i for i,x in enumerate(s['applied']) if x['check'] or not x['applied']]==[3]
assert {x['result'] for x in s['applied']}==set(s['states']) and s['applied'][-1]['result']=='combined'
assert s['origApk']==b['unchangedApk'] and not s['release'] and not b['release']
assert b['tsc'] and b['files']==101 and b['assetsLinked']==70 and b['pins']==96
assert c['flags']==b['flags']==57 and not b['flagsAdded'] and b['storage']==30 and b['rejected']==6
assert b['main']==c['transform']['transformed'] and b['verify']=='OK 101 '+b['manifest']
assert c['script']==h((d/'smoke.mjs').read_bytes())
assert c['transform']['main']==s['delta']['src/main.ts'][1]
def checkCPU(data,n,menuSteps,ungrounded):
 assert data['complete'] and data['beforeTour']==data['afterTour']==[627,19511]
 assert len(data['checks'])==8 and all(x['blocked']==(x['rider'] or x['carrier'] or not x['railClear']) for x in data['checks'])
 rows={v['n']:v for v in data['rows']};m={v['tag']:v for v in data['marks']}
 assert len(m)==len(data['marks']) and math.hypot(m['meadow']['p'][0],m['meadow']['p'][2]-115)<.01
 if n==422:assert m['meadow']['navigated']==[0]
 assert len(rows)==len(data['rows'])==data['controlledSteps']==n-len(menuSteps)
 assert [v['n'] for v in data['rows']]==[i for i in range(1,n+1) if i not in menuSteps]
 assert [v['n'] for v in m.values() if v['tag'].startswith('pick-') and not v['open']]==menuSteps
 assert [i for i,x in rows.items() if not x['ground']]==ungrounded
 for x in data['rows']+data['marks']:
  assert x['solver']==[x['n'],x['n'],0] and x['guard']==[7784,5,2,0] and x['closed']==[True]*6
  assert x['buffers']==[True,True] and not x['fallback'] and not x['calling'] and x['hp']==100 and not x['swim']
  assert x['car'][0]=='m02.ridge-tide' and abs(x['car'][1]-1.8)<1e-9 and x['car'][2]==0
 for x in data['rows']:
  assert x['cap']!=x['busy'] and x['mounted']==(x['phase']=='ride') and not x['open']
 assert m['stable-low']['station']=='m02.tide-ledge.b' and m['stable-low']['board'] and m['seated']['exit']
 return m,rows
m,y=checkCPU(r,422,[217,278],[1,2,3,218,219,220,279,280,281])
z,t=checkCPU(a,265,[25],[1,2,3,26,27,28])
assert len(r['events'])==24 and len(r['tape'])==17 and a['menu']==r['menu']
assert r['tape']==[[x[k] for k in 'from ms k id type x y source primary'.split()]for x in r['events'][:17]]
q=c['webComparison']
assert q['rows']==q['sameAction']==q['sameGround']==30 and q['maxPosition']==q['maxDisplay']==q['maxControl']==0
assert [y[i]['anim']for i in [78,138,186]]==['lunge','dodge','slash1']
assert y[132]['p'][0]-y[72]['p'][0]>5.4 and y[132]['p'][2]-y[180]['p'][2]>4.4
assert abs(y[138]['body']-y[138]['yaw'])>.65 and abs(y[138]['yaw']-y[186]['yaw'])<.01
assert abs(y[180]['body']-y[180]['yaw'])<.01
def foot(x):
 assert x['ground'] and x['standing'] and x['dry'] and x['cap'] and not x['busy'] and not x['block']
for x in [m['stable-fork'],m['stable-low'],m['out'],z['stable-low'],z['exited'],z['done']]:foot(x)
assert math.dist(m['stable-fork']['p'],[-106,-25.988,-160])<.02
assert '沿干路找幼菌' in m['guide-running']['hint'] and m['guide-running']['guide']=='cascade'
assert m['guide-cleared']['n']>m['结束寻露指引']['n'] and not m['guide-cleared']['hint'] and not m['guide-cleared']['guide']
armed=m['queued-at-board'];ok=m['board-accepted']
assert armed['n']==ok['n']==314 and armed['pending']=='drive' and armed['queue']==['drive'] and armed['first']
assert ok['busy'] and not ok['queue'] and not ok['pending']
assert all(not x['queue'] and not x['pending'] and x['anim']=='idle' for i,x in y.items() if i>314)
deny=m['pick-occupied']
assert deny['n']==m['seated']['n']==362 and deny['p']==m['seated']['p'] and deny['mounted'] and deny['open'] and '下车' in deny['notice']
assert m['out']['p']==m['stable-low']['p'] and m['out']['n']==422
held=z['two-contacts']
assert held['n']==z['accepted']['n']==61 and held['attack']==32 and held['stick']==31 and held['stickX']>.3
def clean(x):
 return x['stick']==-1 and not any(x[k]for k in 'stickX stickY attack keys directed turn thumb pending queue'.split()) and x['hold']<0
assert clean(z['accepted']) and all(clean(x) and x['anim']=='idle' for i,x in t.items() if 61<i<=187)
assert [i for i,x in t.items()if x['mounted']]==list(range(93,116))
assert all(x['forward']==x['back']==x['mounted'] and x['rideClass']==x['busy'] for x in t.values())
assert all(x['held']==[True,True] for x in (z['accepted'],z['held-aboard'],z['exited']))
assert not z['held-aboard']['vista'] and z['released']['held']==[False,False] and z['released']['p']==z['exited']['p']
assert z['walking']['stick']==41 and z['walking']['stickX']<-.1 and z['stopped']['p'][0]<z['released']['p'][0]-.015
assert [i for i,x in t.items()if x['anim'] in ['slash1','lunge','dodge']]==list(range(224,252))
assert t[265]['anim']=='idle' and clean(t[265])
print('CPU | 420+2 and 264+1, separate starts. Q, front dodge, sword, tour, stationary handoff and stale contacts checked.')
catalog=read('manifest.json.xz',b['manifestFile'])
assert len(catalog)==len({v['name'] for v in catalog})==101
assert h(json.dumps(catalog,ensure_ascii=False,separators=(',',':')).encode())==b['manifest']
files={v['name']:v['sha256'] for v in catalog}
assert files['liora.glb']==s['model'] and files['index.html']==b['index']
o=read('once.json','c0cd74f405ff442d8989af39e2c6c81f65b52f42a37741f24ab78af241afb937')
p=read('receipt.json.xz','e15a2a9e5818d88e0f92f897a9a6ef29aef621f80ce13cd3ecc07733b9340a20')
assert o['input']==b['manifest']==p['manifest'] and p['source']==b['source'] and p['launcher']==b['launcher']
assert o['driver']=='36d8eb24096d4690ddf6a88f647afe98ab05611b05513ca6732fe8aba7ef7ae5'
assert o['exclusive'] and o['started'] and o['attempts']==1
assert p['fresh'] and p['documents']==1 and not p['missing'] and not p['errors']
assert set(p['asked'])<=set(files.values()) and len(p['asked'])==89
events=lambda k:[x for x in p['events'] if x['name']==k]
def one(k):
 vals=events(k);assert len(vals)==1
 return vals[0]
assert one('document')['production'] and one('ready')['q']==2 and not one('ready')['adaptive']
assert one('ready')['coarse'] and one('ready')['res']==[800,400,800,400]
assert one('meadow')['saveSlot'] and one('meadow')['visits']==one('meadow')['quests']==0
assert len(one('layer')['controls'])==6 and one('layer')['layers']==5
assert one('pick')['preview']=='传送至 L-2 · X -106.0 / Z -160.0'
for v in p['events']:
 if 'solve' in v:
  assert v['n']==v['solve']==v['restore'] and not v['bypass'] and v['closed'] and not v['fallback']
  assert v['high'] and not v['lost'] and v['buffers']=='11' and v['vehicles']==5 and v['lifts']==2
  assert v['ground'] and not v['busy'] and v['cap'] and v['phase']=='walk'
  if v['name']!='meadow':
   assert 'L-2' in v['level'] and math.dist(v['p'],[-106,-25.988,-160])<.08
assert one('grounded')['n']-one('arrival')['n']>=16
assert all(x['trusted'] and x['pointer']=='touch' and not x['off'] for x in p['touch'])
clicks=[x for x in p['touch'] if x['kind']=='click']
assert len(p['touch'])==3*len(clicks)
for i,v in enumerate(clicks):
 assert [(x['kind'],x['key']) for x in p['touch'][3*i:3*i+3]]==[(k,v['key'])for k in ['pointerdown','pointerup','click']]
menus=events('walking')
assert len(menus)==2 and all(set(x['tabs'])=={'m04Tour','m04Cascade'} for x in menus)
assert '沿北壁寻露'in menus[0]['panel'] and '结束寻露指引'in menus[1]['panel']
assert not menus[0]['clear'] and menus[1]['clear']
on=one('guided')
assert on['hintVisible'] and '沿干路找幼菌' in on['route'] and '6 m' in on['route']
assert o['exit']==0 and p['complete'] and one('complete')['entry']
assert [v['key']for v in clicks]==['map','L-2','chartIn','chartIn','chartIn','atlas','ws-land','map','wayNavigate','dew','map','wayNavigate','dew','map','close']
assert one('layer')['blank'] and one('layer')['all']
assert on['routeBox'][3]>0 and on['n']==170
cancel=clicks[12]['n']
frames=p['frames']
assert all(a['n']<b['n'] for a,b in zip(frames,frames[1:]))
assert [v['n']for v in frames if v['route']==on['route']]==[170,176,182]
later=[v for v in frames if v['n']>cancel]
assert cancel==182 and later[0]['n']==184 and not later[0]['map']
assert all(not v['route'] and v['ground'] and not v['busy'] for v in later)
off=one('guide-ended');again=one('map-reopened');end=one('closed')
assert cancel+6<=off['n']==190 and not off['paper'] and not off['route'] and off['routeBox'][3]==0
assert again['n']==202 and again['paper'] and again['layer']=='L-2' and '自由传送'in again['title']
assert not end['paper'] and end['n']==214 and not end['route'] and end['routeBox'][3]==0
assert one('arrival')['p']==one('grounded')['p']==on['p']==off['p']==end['p']
print('Web | one fresh profile and 45 trusted touch events, stop 182, first later frame 184 clear, recheck 190, reopen 202, close 214.')
# Optional byte-for-byte verification against authorized local media.
assert len(sys.argv)<=4
if len(sys.argv)>1:
 tree=Path(sys.argv[1]).resolve()
 files={f.relative_to(tree).as_posix():f for k in tree.iterdir()if k.name not in ('.git','node_modules') for f in ([k] if k.is_file() else k.rglob('*')) if f.is_file()}
 assert len(files)==870
 stamp=hashlib.sha256()
 for k,u in sorted(files.items()):stamp.update(k.encode()+b'\0'+u.read_bytes()+b'\0')
 assert stamp.hexdigest()==b['source']
 for k,v in s['preserved'].items():assert h(files[k].read_bytes())==v
 for k,v in s['delta'].items():assert h(files[k].read_bytes())==v[1]
 print('Private source tree verified',b['source'])
if len(sys.argv)>2:
 w=Path(sys.argv[2]).resolve()
 assert h((w/'manifest.json').read_bytes())==b['manifestFile']
 assert h((w/'observed.json').read_bytes())==b['observed']
 assert h((w/'runner/play.mjs').read_bytes())==b['launcher']
 web=w/'runner/web'
 names=sorted(u.relative_to(web).as_posix()for u in web.rglob('*')if u.is_file())
 cat=[dict(name=k,bytes=(web/k).stat().st_size,sha256=h((web/k).read_bytes())) for k in names]
 assert len(names)==101 and cat==json.loads((w/'manifest.json').read_bytes())
 assert h(json.dumps(cat,ensure_ascii=False,separators=(',',':')).encode())==b['manifest']
 print('Private catalog verified',b['manifest'])
# Optionally supply the exact 5ecdb49 control donor. This is independent of today's Web run.
if len(sys.argv)>3:
 import gzip
 wet=Path(sys.argv[3]).read_bytes()
 donor=next(v for v in ins if v['path']=='checks/c03-front-web-20261230/web.json.gz')
 assert donor['ref']=='5ecdb495ead8f05a410b4289308fb7399bc5c2fc' and h(wet)==donor['sha256']
 raw=json.loads(gzip.decompress(wet))
 assert len(raw['rows'])==30 and len(raw['events'])==17
 for point in raw['rows']:
  sample=y[point['step']]
  assert [point[k]for k in ('anim','p','modelYaw','controlYaw','grounded')]==[sample[k]for k in ('anim','p','body','yaw','ground')]
 for v,tap in zip(raw['events'],r['tape']):
  start=next(u for u in raw['events'] if u['step']==v['step'])
  assert v['trusted'] and [v['step'],v['at']-start['at'],v['key'],v['id'],v['type'],v['x'],v['y'],v['source'],v['primary']]==tap
 print('5ecdb49 cross-check | 17 input edges and 30 matching solver samples.')
