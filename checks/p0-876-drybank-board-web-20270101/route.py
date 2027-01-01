"""Verify the recorded single-page run. Optional --private DELTA SHOT_DIR checks the signed table and the untouched PNGs."""
import json,math,base64,gzip,hashlib,sys
from pathlib import Path
if not __debug__:raise RuntimeError('run with assertions')
here=Path(__file__).resolve().parent
def load(k):return json.loads((here/k).read_bytes())
def encode(x):return json.dumps(x,ensure_ascii=False,indent=1)+'\n'
sha=lambda b:hashlib.sha256(b).hexdigest()
raw=json.loads(gzip.decompress(base64.decodebytes((here/'chromium.gz.b64').read_bytes())))
m=json.loads(raw['run/meta.json'])
r=[json.loads(l) for l in raw['run/web.jsonl'].splitlines()]
assert sha(raw['run/web.jsonl'].encode())==m['rawHash']
assert m['stage']=='complete' and m['closed'] and m['pageClosed'] and m['held']==0
assert not m['errors'] and not m['launcherErrors'] and not m.get('pageError') and not m.get('closeError')
assert m['flags']==load('integrity.json')['boards'] and all(load('summary.json')['gates'].values())
lease=load('lease.json')
assert lease['tempRetired'] and lease['released'] and lease['attempts']==1 and lease['exit']==0
by=lambda tag:[v for v in r if v['kind']==tag]
expect=sorted(['start','stamp','choice','get','panel','finish','ray'])
for family in ('armed','resolved'):assert sorted(x['tag']for x in by(family))==expect
assert not by('paused')and not by('missingBrowserSource')
w=by('witness')
assert [x['tag']for x in w]==['start','stamp','get','choice']+['get','choice','panel']*5+['finish']
choices=[x['record']for x in w if x['tag']=='choice']
assert [i for i,x in enumerate(choices)if x[1] is None]==[0]
target=w[1]['actual']
assert target==w[1]['expected']and w[1]['bytes']==4316556
entry=by('input')
assert all(e['trusted'] for e in entry)
assert [(e['key'],e['device']) for e in entry if e['type']=='click']==[(k,'touch')for k in
    ['L-1','windstars.base.strata.crystal']+['wayNavigate','waySigns','close']*2]
assert [(e['key'],e['type']) for e in entry if e['type'].startswith('key')]==[
    ('KeyM','keydown'),('KeyM','keyup'),('ShiftLeft','keydown'),('KeyD','keydown'),('KeyD','keyup'),('ShiftLeft','keyup'),
    ('KeyM','keydown'),('KeyM','keyup'),('KeyM','keydown'),('KeyM','keyup')]
assert [e['key']for e in by('released')]==['d','Shift']
frames=by('frame')
assert all(a['step']<b['step']for a,b in zip(frames,frames[1:]))
assert all(f['alive']==100 and f['sealed']==7784 for f in frames)
browserFrames=[{k:v for k,v in f.items()if k not in ('wall','phase')} for f in frames]
assert all(m[key]in browserFrames for key in ('surface','landing','near','restored'))
signClicks=[x['step']for x in entry if x['type']=='click' and x['key']=='waySigns']
underground=[v for v in frames if v['level'].startswith('L-1')]
def enabled(step):return not(signClicks[0]<step<=signClicks[1])
def fixed(a):return [a[k]for k in ['p','anim','grounded','level','yaw','dialog','size','quality']]
near=m['near']
post=[x for x in frames if x['step']>=near['step']]
assert all(fixed(f)==fixed(near) and (not f['route'])==enabled(f['step']) for f in post)
assert [x['name'] for x in m['shots']]==['plaque-on','plaque-off']
for shot,on in zip(m['shots'],[True,False]):
    assert shot['width']==844 and shot['height']==390
    for k in ['before','after']:
        s=shot[k]
        assert fixed(s)==fixed(near) and enabled(s['step'])==on and bool(s['route'])!=on
pairs=[]
for step in signClicks:
    i=next(i for i,v in enumerate(frames) if v['step']==step)
    a,b=frames[i:i+2]
    assert b['step']==a['step']+1 and fixed(a)==fixed(b)==fixed(near)
    assert bool(a['route'])!=bool(b['route'])
    diff={k:b['renderer'][k]-a['renderer'][k]for k in ('calls','triangles')}
    sign=1 if not b['route']else -1
    assert diff==dict(calls=sign*2,triangles=sign*14)
    pairs.append(dict(steps=[a['step'],b['step']],drawDelta=diff['calls'],triangleDelta=diff['triangles'],before=a['route'],after=b['route']))
loaf=max((v for v in by('perf') if v['type']=='long-animation-frame'),key=lambda v:v['blocked'])
task=max((v for v in by('perf') if v['type']=='longtask'),key=lambda v:v['duration'])
owner=next(v for v in by('perf') if v['type']=='longtask' and v['start']<=w[0]['t']<=w[-1]['t']<=v['start']+v['duration'])
assert w[-1]['t']<task['start']<m['navReady']
round1=lambda x:round(x,1)
first=next(x for x in by('perf')if x['type']=='first-input')
assert first['name']==entry[0]['type']=='keydown'and first['start']==entry[0]['stamp']
obs=dict(resourcesRequested=m['seen'],inputKey=target,selected=len(choices),noMountIndex=[0],
    trustedEvents=len(entry),undergroundSamples=len(underground),fixedPoseSamples=len(post),
    colliders=sorted(set(v['colliders']for v in frames)),toggles=pairs,
    timingsMs=dict(start=round1(w[0]['t']),stamp=round1(w[1]['t']),finished=round1(w[-1]['t']),
        observedMountWindow=round1(w[-1]['t']-w[0]['t']),containingLongTaskMs=owner['duration'],
        laterSlowTaskStart=round1(task['start']),laterSlowTask=task['duration'],longestLoafRenderStart=round1(loaf['renderStart']),
        longestLoafBlocked=loaf['blocked'],ready=round1(m['navReady']),firstEventDelay=round1(first['processingStart']-first['start']),
        firstEventProcessing=round1(first['processingEnd']-first['processingStart']),firstEventDuration=first['duration']),
    visibility='HUD verified. Inscription not discernible at sampled pose. No front-side raster comparison.')
if len(sys.argv)==4 and sys.argv[1]=='--private':
    from PIL import Image
    path,shots=map(Path,sys.argv[2:])
    d=path.read_bytes()
    assert sha(d)=='a520f31194cf2bab3d704835b53ab80ef7c6fda4fdfc04d66c1278da02dd1a7e'
    delta=json.loads(d)
    s=delta['insertDescending'][-1][1]
    rec,_=json.JSONDecoder().raw_decode(s[s.rindex('"{\\"schema\\":'):])
    assert sha(rec.encode())==delta['seal']
    data=json.loads(rec);rows=data['rows']
    assert data['key']==target and data['bytes']==4316556
    assert [(sha(k.encode()),sha(json.dumps(v,separators=(',',':')).encode()) if v else None)for k,v in rows]==[tuple(t)for t in choices]
    assert rows[1][0]=='ring-west' and rows[0][1] is None
    # Same sign-facing normal and clearance as the original CaveGuide constructor.
    mounts=[[x-.226*i for x,i in zip(b[:3],b[3:6])]for k,b in rows if b]
    n=[-x for x in rows[1][1][3:6]]
    def distance(p):return math.dist(p,mounts[0])
    def side(p):return sum((x-y)*a for x,y,a in zip(p,mounts[0],n))
    assert all(math.dist(t['p'],m1)>19 for t in underground for m1 in mounts[1:])
    assert all(side(t['p'])<0 for t in underground)
    assert all((not t['route'])==(enabled(t['step']) and distance(t['p'])<10)for t in underground)
    bands=[]
    for x in underground:
        dist=distance(x['p'])
        b='far' if dist>=19 else 'near' if dist>=10 else 'local'
        if not bands or bands[-1][0]!=b:bands.append([b,x['step']])
    def measure(t):return dict(step=t['step'],metres=round(distance(t['p']),4),signedPlaneMetres=round(side(t['p']),4))
    last=next(i for i,x in enumerate(underground)if not x['route'])
    edges=[measure(k)for k in [m['landing'],underground[last-1],underground[last],near]]
    png=[]
    for t in m['shots']:
        path=shots/(t['name']+'.png')
        assert sha(path.read_bytes())==t['hash'] and path.stat().st_size==t['bytes']
        with Image.open(path)as im:
            assert im.format=='PNG'and im.size==(844,390)
            png.append(im.convert('RGB'))
    def differences(rect):
        x0,y0,x1,y1=rect
        def pixels(image):
            return [image.getpixel((x,y))for y in range(y0,y1)for x in range(x0,x1)]
        p,q=map(pixels,png)
        gold=lambda a:sum(r>=145 and g>=133 and r>b+10 for r,g,b in a)
        return dict(xyxy=rect,pixels=len(p),warmLightOnOff=[gold(p),gold(q)],
            countDelta45=sum(max(abs(i-j)for i,j in zip(x,y))>=45 for x,y in zip(p,q)))
    label=differences([120,80,262,94])
    wall=differences([272,136,468,235])
    assert label['warmLightOnOff'][0]==0 and label['warmLightOnOff'][1]>0 and label['countDelta45']>0
    obs['private']={'firstSamples':bands,'marker':edges,'HUD':label,'wallControl':wall,
        'framesBehindPlane':len(underground),'signedDistanceBasis':'player origin, not camera','allHudMatches':True}
    print(encode(obs),end='')
else:
    assert len(sys.argv)==1
    saved=load('route.json')
    private=saved.pop('private')
    assert saved==obs and private['allHudMatches'] and private['framesBehindPlane']==len(underground)
    print('Record checks OK. Recompute private geometry and PNG measurements with --private.')
