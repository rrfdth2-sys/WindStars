"""Read one unmodified browser test record. No game or browser launched. A frame here is an observation, not a presentation or FPS counter."""
from pathlib import Path
import base64,hashlib,gzip,json,math,sys
if not __debug__:raise SystemExit('enable assertions')
here=Path(__file__).resolve().parent
read=lambda p:json.loads((here/p).read_bytes())
sha=lambda b:hashlib.sha256(b).hexdigest()
payload=gzip.decompress(base64.b64decode((here/'smoke.jsonl.gz.b64').read_bytes().strip(),validate=True))
log=[json.loads(s) for s in payload.splitlines()]
assert len(log)>1 and all(x['ms']<=y['ms']for x,y in zip(log,log[1:]))
group=lambda key:[q for q in log if q['tag']==key]
one=lambda t:group(t)[0]
b,app,lease=read('build.json'),read('launcher.json'),read('lease.json')
assert lease['driver']==sha((here/'smoke.mjs').read_bytes())
assert lease['build']==sha((here/'launcher.json').read_bytes())
assert lease['attempts']==1 and lease['started'] and lease['exclusive']
assert one('boot')['empty'] and one('boot')['main']==b['indexSHA']
assert one('boot')['launcher']==app['launcher'] and one('boot')['web']==app['web']==lease['candidate']==b['manifest']
assert one('boot')['source']==app['source']==b['source']
assert one('config')['loadedScript']=='./'+b['index']
assert one('config')['screen']==[1280,720,1]and not one('config')['coarse']
assert one('opened')['fresh']and one('opened')['entry']and one('opened')['onlyExpected']
assert not one('opened')['exportsMade']
assert not group('observerFailure')
frames,keys,shots=group('frame'),group('input'),group('shot')
assert frames and keys and all(v['trusted']for v in keys)
actions=lambda k:[v['event']for v in keys if v['control']==k]
assert actions('windstars.base.strata.crystal')==['pointerdown','pointerup','click']
assert all(f['quality']==2 and not f['adaptive'] and f['webgl']and f['viewport']==[1280,720,1280,720,1]for f in frames)
def safe(f):
    return f['actor']==[65,28]and f['guard']==[7784,5,2]and f['buffers']==[True,True]and f['solver']==[f['n'],f['n'],0] and f['bodies']==627 and f['closeBoth'] and not f['unsafe']and not f['busy'] and f['capsule']=='true'and f['health']=='100%'
def valid(f):
    x,y,w,h,tw,th,v,o=f['hud']
    return f['route'].startswith('✧ ')and len(f['route'])>4 and v=='visible' and float(o)>0 and 0<=x<x+w<=1280 and 0<=y<y+h<=720 and tw<=w+1 and th<=h+1
def point(f):
    return dict(n=f['n'],p=[round(t,4)for t in f['p']],ground=f['ground'],hint=f['route'],area=f['area'])
plaque=read('guide.json')['boards'][0]
assert plaque['id']=='ring-west' and plaque['normal']==[1,0,0]
where=plaque['pose']
distance=lambda f:math.dist(f['p'],where)
street=[f for f in frames if not f['open']and f['level'].startswith('L-1')]
assert street and all(f['ready']for f in street)
land=next(f for f in street if f['n']==one('landed')['settle'])
assert land['ground']and land['anim']=='idle' and math.hypot(land['p'][0]+144,land['p'][2]+90)<.3
close=[f for f in street if distance(f)<10]
rear=[f for f in close if f['p'][0]<where[0]]
front=[f for f in close if f['p'][0]>where[0]]
off=next((v['ms']for v in group('switch') if not v['to']),float('inf'))
first=[f for f in close if f['ms']<off]
def block(t):
    return dict(samples=len(t),badHud=[f['n']for f in t if not valid(f)],hints=sorted({v['route']for v in t}))
def summary(f):return point(f)|dict(metersFromPlaque=round(distance(f),4))
assert len({s['name']for s in shots})==len(shots)
for s in shots:
    assert s['name']in ['center','read','away','back','off','on']
    matched=[v for v in street if v['n']in s['n'] and v['p']==s['pos']and v['route']==s['route']]
    assert matched
    if len(sys.argv)>1:
        data=(Path(sys.argv[1])/(s['name']+'.png')).read_bytes()
        assert len(data)==s['bytes']and sha(data)==s['sha256']and data[0:8]==b'\x89PNG\r\n\x1a\n'
        assert int.from_bytes(data[16:20],'big')==1280 and int.from_bytes(data[20:24],'big')==720
assert not group('releaseIssue') and all(actions(k)==['keydown','keyup']for k in ('KeyD','KeyW')if actions(k))
if group('closed'):
    assert one('closed')['closed'] and one('closed')['onlyExpected']and not one('closed')['exportsMade']
if group('hold'):
    assert lease['exit']==2 and not group('complete')and one('hold')['reason']=='screenshot timeout center'
    assert not shots and not group('switch')and one('closed')['closed']and one('closed')['disconnected']
    assert actions('world')==['pointerdown','pointermove','pointerup']and len(group('turn'))==1
    drag=[e for e in keys if e['control']=='world']
    assert [e['buttons']for e in drag]==[2,2,0]
    assert [drag[1][k]-drag[0][k]for k in ('x','y')]==[one('turn')['dx'],one('turn')['dy']]
    assert len(rear)>0 and len(front)>0 and all(valid(f) for f in close)
    assert all(safe(f)for f in frames)and all(f['ground']for f in close)
    assert all(f['ms']<one('hold')['ms']for f in frames)
if group('complete'):
    c=one('complete')
    assert lease['exit']==0 and not c['filePicker']and not c['download']and not c['errors']and not c['nav']
    assert [s['name']for s in shots]==['center','read','away','back','off','on']
    assert [(s['to'],s['label'])for s in group('switch')]==[(False,'路牌：关'),(True,'路牌：开')]
    assert all(s['valid']for s in shots)
    assert actions('waySigns')==['pointerdown','pointerup','click']*2
    assert len(group('turn'))==4
published=dict(rawSHA=sha(payload),source=b['source'],manifest=app['web'],main=b['indexSHA'],headlessLinux=True,
    scope='One local desktop openWorld high launch. DOM and observed game steps. Pixel review separate.',
    browser=one('opened')['browser'],engine=one('config')['renderer'],profile=app['profile'],qualityIndex=2,adaptive=False,
    viewport=[1280,720,1],status='completed input sequence' if group('complete')else'HOLD incomplete',
    bootMs=one('boot')['ms'],openedMs=one('opened')['ms'],observed=len(frames),lastStep=frames[-1]['n'],
    hudScope='Non-modal L-1 observations. Side by actor position relative to the front plane, not a visibility proof.',
    meadow=point(frames[0]),settled=point(land),last=point(street[-1]),firstNear=summary(close[0]) if close else None,
    minDistance=round(min(map(distance,street)),4),near=block(close),nearBeforeToggle=block(first),actorBack=block(rear),
    actorFront=block(front),nearGrounded=sum(z['ground']for z in close),
    under=block(street),actor=frames[0]['actor'],bodies=sorted(set(v['bodies']for v in frames)),
    colliders=sorted(set(v['colliders']for v in frames)),active=sorted(set(v['active']for v in frames)),
    safetyFailures=[v['n']for v in frames if not safe(v)],guards=frames[0]['guard'],untrusted=sum(not k['trusted']for k in keys),
    inputs=len(keys),walks=group('move'),keyReleases=group('released'),turns=group('turn'),switches=group('switch'),
    captures=shots,hold=group('hold'),complete=group('complete'),closed=group('closed'),
    peakObservedGapMs=max(y['ms']-x['ms']for x,y in zip(frames,frames[1:])),
    runtimeCounter='NOT INSTRUMENTED in browser',hardware='NOT RUN')
print(json.dumps(published,indent=1,ensure_ascii=False))
