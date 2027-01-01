"""Verify the actual Linux Chromium visit from a single clean run. Does not launch the game."""
import json,math,sys,lzma,hashlib,collections
from pathlib import Path
if not __debug__:raise SystemExit("enable assertions")
here=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def read(name):return json.loads((here/name).read_bytes())
def save(name,data):
 with (here/name).open('xb')as f:f.write(data)
def dump(obj):return (json.dumps(obj,ensure_ascii=False,indent=1)+'\n').encode()
def gap(p,q):return math.hypot(p[0]-q[0],p[2]-q[2])
if len(sys.argv)>1:
 assert len(sys.argv)==3 and sys.argv[1]=='--seal'
 work=Path(sys.argv[2])
 lease=(work/'lease.json').read_bytes()
 assert 'exit'in json.loads(lease)
 raw=(work/'smoke.jsonl').read_bytes()
 assert not any(x in raw+lease for x in [b'"/',b'://',b'sqlite',b'libfile'+b'_',b'payload'])
 packed=lzma.compress(raw,preset=6)
 assert len(packed)<95000
 save('web-lease.json',lease)
 save('touch.jsonl.xz',packed)
 save('touch-stream.json',dump({'raw':sha(raw),'lines':len(raw.splitlines()),'rawBytes':len(raw),'xz':sha(packed),'bytes':len(packed),'lease':sha(lease)}))
lease=read('web-lease.json')
meta=read('touch-stream.json')
packed=(here/'touch.jsonl.xz').read_bytes()
assert sha(packed)==meta['xz'] and len(packed)==meta['bytes'] and sha((here/'web-lease.json').read_bytes())==meta['lease']
raw=lzma.decompress(packed)
assert sha(raw)==meta['raw'] and len(raw)==meta['rawBytes'] and raw.endswith(b'\n')
stream=[json.loads(s)for s in raw.splitlines()]
assert len(stream)==meta['lines'] and all(a['ms']<=b['ms']for a,b in zip(stream,stream[1:]))
def rows(tag):return [e for e in stream if e['tag']==tag]
def one(tag):
 v,=rows(tag)
 return v
source=read('source.json');build=read('build.json');launcher=read('launcher.json')
assert lease['attempts']==1 and lease['exclusive'] and lease['started']
assert lease['candidate']==launcher['web']==build['manifest']
assert sha((here/'smoke.mjs').read_bytes())==lease['driver']
assert sha((here/'launcher.json').read_bytes())==lease['build']
boot=one('boot')
assert boot['empty']and boot['web']==launcher['web']and boot['main']==build['indexSHA']and boot['profile']==launcher['profile']
assert boot['source']==source['source']and boot['launcher']==launcher['launcher']
opened=one('opened');cfg=one('config')
assert opened['fresh']and opened['entry']and opened['freshPath']and opened['onlyExpected']and not opened['exportsMade']
assert cfg['screen']==[844,390,1] and cfg['coarse']and 'SwiftShader'in cfg['renderer'] and cfg['loadedScript']=='./'+build['index']
assert one('world')['ground'] and gap(one('world')['p'],[0,0,115])<.13
atlas=one('atMap');pick=one('atlas');landed=one('landed')
assert atlas['level']=='L0'and atlas['tabs']==5 and atlas['blank']and pick['zoom']==6
assert math.dist([landed['p'][0],landed['p'][2]],pick['aim'])<.01
f=rows('frame');events=rows('input')
assert all(a['n']<=b['n']for a,b in zip(f,f[1:]))
for r in f:
 n=r['n']
 assert r['ready'] and r['webgl'] and r['guard']==[7784,5,2] and r['buffers']==[True,True] and r['solver']==[n,n,0]
 assert not r['busy'] and not r['unsafe'] and r['closeBoth'] and r['health']=='100%'and r['capsule']=='true'
 assert r['viewport']==[844,390,844,390,1] and r['quality']==2 and not r['adaptive'] and r['actor']==[65,28]
 assert r['mine'][0]=='m02.ridge-tide'and abs(r['mine'][1]-1.8)<1e-8 and r['mine'][2]==0 and not r['coach']
 assert not r['offer'] and min(r['drawn'])>0
assert all(e['trusted'] and e['hit'] for e in events)
wheel=[e for e in events if e['event']=='wheel']
assert len(wheel)==3 and all(e['control']=='atlas'and e['device']=='mouse'and e['dy']<0 for e in wheel)
touch=[e for e in events if e['event']!='wheel']
assert all(e['device']=='touch'for e in touch)
byId=collections.defaultdict(list)
for e in touch:byId[e['id']].append(e)
steps=[]
for i,group in byId.items():
 assert [e['event'] for e in group]==['pointerdown','pointerup','click']
 assert len(set(e['control'] for e in group))==1
 steps.append(group[0]['control'])
assert steps[:6]==['map','atlas','ws-land','stick','map','wayNavigate'] and steps[6].startswith('◇换乘银岭客车')
station=one('station');started=one('started')
assert station['routeVisible'] and station['ui']['visible'] and '松岭南站'in station['ui']['text'] and station['hint']==started['passive']=='换乘客车 · 地图 → 步行导航'
assert started['active'].startswith('↘ 沿站坪走向东口') and started['n']>station['n']>landed['n']
ready=next(r for r in f if r['n']>=station['n']and not r['open'] and '召唤潮汐矿车'in r['ui']['buttons'])
assert ready['ground'] and ready['routeVisible']and ready['ui']['visible'] and ready['station']=='m02.tide-ledge.b' and '松岭南站'in ready['ui']['text']
assert all(t['p'] and not t['disabled'] for t in rows('target'))
assert not rows('observerFailure') and not rows('closeIssue')
missing=[e for e in f if not e['ground']]
usable=next(t for t in f if t['n']>missing[0]['n']and t['ground']) if missing else None
assert all(m['n']<landed['n']for m in missing)
closed=one('closed')
assert closed['closed']and closed['disconnected']and closed['onlyExpected']and all(not closed[k]for k in ['loadedErrors','nav','download','filePicker','observerFailure','exportsMade'])
assert not rows('hold') and lease['exit']==0
assert steps[7:10]==['stick','map','wayNavigate']and '结束指引'in steps[10]and steps[11:]==['map','wayNavigate','wayReturn']
menus=rows('menu')
assert [m['stage']for m in menus]==['available','active','reopen']and [m['canClear']for m in menus]==[False,True,False]
# After a step away from the stop, the original reverse trip is available as well.
outgoing='◇换乘银岭客车从松岭南站约 120 米 · 绕车场北端，勿穿轨'
incoming='◇松岭南站 · 东坡绕行银松林站起约 247 米 · 沿东坡绕过车场北端，切勿穿轨'
assert menus[0]['options']==[outgoing]and menus[2]['options']==[outgoing,incoming]
assert menus[1]['options']==['×结束指引保留本次试游见闻',incoming]
assert all(m['open']and '0/6'in m['heading']for m in menus)
assert any('结束指引'in s for s in menus[1]['options']) and '换乘银岭客车'in menus[1]['heading'] and '换乘银岭客车'not in menus[2]['heading']
approach,moved=rows('rest')
assert approach['reason']=='approach' and moved['reason']=='onGuide' and '沿站坪走向东口'in moved['hint']
stopped=one('stopped');end=one('complete')
assert gap(moved['at'],stopped['p'])<.22 and stopped['hint'][:1]not in '↑↗→↘↓↙←↖' and moved['n']<stopped['n']<end['final']
assert abs(gap(station['p'],landed['p'])-end['approachM'])<1e-6 and abs(gap(started['p'],moved['at'])-end['guideM'])<1e-6
assert .64<end['guideM']<3 and end['clear'] and end['stationLegsOnly']
facts=dict(scope='Real Chromium / SwiftShader, openWorld high, fresh test profile, no game injection. Station only. Frame-end samples, not a continuous physics trace.',
 web=lease['candidate'],chromium=opened['browser'],viewport=cfg['screen'],elapsedS=lease['elapsedS'],touchSequences=len(steps),trustedTouchEvents=len(touch),trustedWheelEvents=len(wheel),
 actions=steps,selection=pick['text'],placed=landed['p'],toStationNetXZ=end['approachM'],station=station['p'],standAt=ready['n'],
 oldField=ready['station'],visiblePanel=ready['ui'],passive=station['hint'],available=menus[0]['options'],active=started['active'],onGuideNetXZ=end['guideM'],
 after=stopped['hint'],reopened=menus[2]['options'],frames=len(f),first=f[0]['n'],last=f[-1]['n'],groundMissingAt=[t['n'] for t in missing],
 groundRestoredBy=usable and usable['n'],heightFromFirstMissing=usable and missing[0]['p'][1]-usable['p'][1],
 offGroundAfterApproachBegan=0,mineRailS=ready['mine'][1],bothBuffersHeld=True,closed=True,fullWebWalk='NOT RUN')
print(json.dumps(facts,indent=1,ensure_ascii=False))
