"""Read both recorded Chromium sessions. A boot-only assertion is kept as a failed check.
The timed station session is a functional test, not a GPU benchmark.
"""
from pathlib import Path
import json,base64,hashlib,gzip,sys,math
if not __debug__:raise SystemExit('enable assertions')
base=Path(__file__).resolve().parent
def read(n):return (base/n).read_bytes()
def get(n):return json.loads(read(n))
def sha(b):return hashlib.sha256(b).hexdigest()
def at(k):return [r for r in rows if r['tag']==k]
def only(k):
 row,=at(k)
 return row
def common(lease,driver):
 assert lease['exit']in [0,2] and lease['exclusive']and lease['attempts']==1 and lease['started']
 assert lease['build']==sha(read('launcher.json'))and lease['driver']==sha(driver)
 boot=only('boot');cfg=only('config');opened=only('opened');closed=only('closed')
 assert boot['empty']and boot['web']==lease['candidate']==app['web']
 assert boot['launcher']==app['launcher'] and boot['source']==app['source'] and boot['main']==build['indexSHA']
 assert cfg['coarse']and cfg['loadedScript']=='./'+app['index']and 'SwiftShader'in cfg['renderer']
 assert opened['fresh']and opened['entry']and opened['onlyExpected']and opened['freshPath']
 assert closed['closed']and closed['disconnected']and closed['onlyExpected']
 assert not any(closed[k]for k in ['loadedErrors','nav','download','filePicker','observerFailure','exportsMade'])
 assert all(r['ready']and r['webgl']and r['quality']==2 and not r['adaptive']and r['viewport']==[844,390,844,390,1]and r['actor']==[65,28]for r in at('frame'))
 assert all(r['guard']==[7784,5,2]and r['buffers']==[True,True]and r['solver']==[r['n'],r['n'],0]and not r['unsafe']and r['closeBoth']and r['health']=='100%'for r in at('frame'))
 at54=next(r for r in at('frame')if r['n']==54 and not r['open'])
 assert at54['colliders']==19374 and at54['bodies']==627
 assert {k for k in ctrl if ctrl[k]!=at54[k]}=={'time','ms','colliders'}
 assert ctrl['colliders']-at54['colliders']==262
 return at54
build=get('build.json');app=get('launcher.json')
ctrl=get('compare.json')['webControl']['baseline']
rows=list(map(json.loads,read('boot-only.jsonl').splitlines()))
delta=read('recover-first-driver.patch').splitlines(keepends=True)[3:]
before=b''.join(l[1:]for l in delta if l.startswith((b' ',b'-')))
after=b''.join(l[1:]for l in delta if l.startswith((b' ',b'+')))
assert read('smoke.mjs').count(before)==1
driver=read('smoke.mjs').replace(before,after)
first=common(get('boot-lease.json'),driver)
assert only('hold')['call']=='smoke.mjs:203:2'and not at('input')
assert b'first.colliders===19368'in driver
assert not any(b in read('smoke.mjs')for b in (b'setItem(',b'setInputFiles',b'game.warp',b'.route(',b'addInitScript(',b'game.p=',b'page.reload(',b'localStorage['))
raw=gzip.decompress(base64.b64decode(read('dock.jsonl.gz.b64')))
rows=list(map(json.loads,raw.splitlines()))
lease=get('lease.json')
at54=common(lease,read('smoke.mjs'))
frames=at('frame');inputs=at('input');platform=only('platform')
assert all(i['trusted']and i['hit']for i in inputs)
assert [i['event']for i in inputs if i['device']=='keyboard']==['keydown','keyup']
assert [i['event']for i in inputs if i['device']=='mouse']==['wheel']*3
clicks=[i['control']for i in inputs if i['event']=='click']
assert clicks[:4]==['L+1','atlas','ws-land','召唤客车']
assert all(i['device']=='touch'for i in inputs if i['event']=='click')
atlas=only('atlas');assert atlas['zoom']==6
p=platform['p'];target=atlas['aim']
assert platform['normalY']>=.96 and math.hypot(p[0]-target[0],p[2]-target[1])<.02
p0=next(f for f in frames if f['n']==platform['n'])
assert p0['level'].startswith('L+1') and p0['offer']and p0['platform']and p0['ground']and p0['deck']>=.96
coach=[f for f in frames if f['coach']]
assert coach and all(f['n']>platform['n']for f in coach)
assert all(f['ground']and f['capsule']=='true'and not f['busy'] and f['coach']['same']and f['coach']['deck'] and not f['coach']['hold'] for f in coach)
assert all(not f['coach']['door']for f in coach if f['coach']['speed']>0)
assert all(f['coach']['phase']=='docked'and f['coach']['brake']=='brake'and f['coach']['speed']==0 for f in coach if f['coach']['door'])
moving=[f for f in coach if f['coach']['speed']>0]
assert moving
report=dict(log=sha(raw),bytes=len(raw),bootOnlyFailure='Guard sampled step 6 streaming count at step 54. No controls operated.',web=app['web'],browser=only('opened')['browser'],renderer=only('config')['renderer'],screen=only('config')['screen'],trustedEvents=len(inputs),clicks=clicks,
 n54=dict(control=ctrl['colliders'],merged=at54['colliders'],drawn=at54['drawn'],actor=at54['actor'],active=at54['active']),atlas=atlas,platform=platform,
 firstAfterTravel=next(f for f in frames if f['level'].startswith('L+1')),frames=len(frames),moving=len(moving),coachSamples=len(coach),peakSpeed=max(f['coach']['speed']for f in coach),last=coach[-1],closed=only('closed'))
if lease['exit']==0:
 end=only('complete');park=only('docked')
 assert not at('hold')and clicks[4:]==['开门放踏板','收起踏板']
 assert end['landed']<end['parked']<end['deployed']<end['retracted']
 assert end['trusted']and end['high']and end['logBook']=={'v':2,'notes':0}
 dock=park['coach']
 assert dock['phase']=='docked'and dock['brake']=='brake'and dock['speed']==0 and not dock['door']and dock['travel']>18
 assert next(f for f in coach if f['n']==end['deployed'])['coach']['door']
 assert not next(f for f in coach if f['n']==end['retracted'])['coach']['door']
 assert park['n']==end['parked'] and park['n']-coach[0]['n']>=680
 report.update(status='PASS short empty recall, stop, open and close',parked=park,receipt=end)
else:
 report.update(status='HOLD partial, see last recorded sample',reason=only('hold'))
print(json.dumps(report,ensure_ascii=False,indent=1))
