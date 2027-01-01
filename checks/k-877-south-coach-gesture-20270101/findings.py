"""Diagnose the archived HOLD without editing either original test or changing the angle threshold.
An exit code of zero from this script means the discrepancy is reproduced. It cannot award a game PASS.
"""
import sys,json,lzma,math,hashlib,subprocess
from pathlib import Path
if not __debug__:raise SystemExit('enable assertions')
here=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def load(k):return json.loads((here/k).read_bytes())
def unpack(k,raw,archive):
 b=(here/(k+'.jsonl.xz')).read_bytes()
 assert sha(b)==archive
 d=lzma.decompress(b)
 assert sha(d)==raw
 return list(map(json.loads,d.splitlines()))
def one(log,k,v):
 selected=[e for e in log if e[k]==v]
 assert len(selected)==1
 return selected[0]
def unit(a):return math.degrees(math.atan2(a[0],-a[2]))
def diff(end,start):return [e-s for e,s in zip(end,start)]
def length(a):return math.hypot(a[0],a[2])
def total(v):return list(map(math.fsum,zip(*v)))
def extent(v):return [min(v),max(v)]
def motion(a,b):
 u=diff(b['p'],a['p'])
 return dict(steps=[a['n'],b['n']],fromPosition=a['p'],toPosition=b['p'],horizontalM=length(u),degrees=unit(u))
assert sha((here/'smoke.mjs').read_bytes())=='f88484d239199517f56e89a84dbf0b538d0dd4666bfb45aadfd1a979cdd8daf3'
assert sha((here/'audit.py').read_bytes())=='24980d60aacf2f27c43616c27efc4e3a9abf947d5a1cbf0fa40e96c3b4176a7d'
first=subprocess.run([sys.executable,'-B',str(here/'audit.py')],capture_output=True,text=True)
assert first.returncode==1 and not first.stdout and 'line 105' in first.stderr and 'abs(angle(start,take)-aim)<.12'in first.stderr
lease=load('lease.json')
assert lease['exit']==2 and lease['attempts']==1 and lease['exclusive'] and lease['started']
s=load('stream.json')
web=unpack('touch',s['streamSHA256'],s['archiveSHA256'])
assert one(web,'tag','hold')['call']=='smoke.mjs:264:2'
assert not any(r['tag']=='complete'for r in web)
closed=one(web,'tag','closed')
assert closed['closed']and closed['disconnected']and closed['onlyExpected']and not any(closed[k]for k in ('nav','loadedErrors','exportsMade','filePicker','download','observerFailure'))
events=[x for x in web if x['tag']=='input']
frames=[x for x in web if x['tag']=='frame']
f={x['n']:x for x in frames if not x['open']}
info=load('native-streams.json')
stop,cpu=[unpack(k,info[k]['raw'],info[k]['archive'])for k in ('host-stop','replay')]
assert stop[-1]==dict(event='failure',n=444,message='AssertionError [ERR_ASSERTION]: absent callback',at=444)
assert stop[1:-1]==cpu[1:len(stop)-1] and stop[-2]['key']=='dodge' and stop[-2]['type']=='pointerup'and not stop[-2]['handler']
assert stop[0]['pin']['driver']=='0340706f40b0cda7d1d498a5164c7a663a739d2e69063fadeafdbabb2cf5ea67'
assert cpu[0]['pin']['driver']==sha((here/'explain.mjs').read_bytes())
for dataset in (stop,cpu):
 assert dataset[0]['empty']and dataset[0]['pin']['trace']==s['streamSHA256'] and dataset[0]['pin']['web']==lease['candidate']
assert cpu[-1]==dict(event='end',n=600,received=23,captures=0,errors=0)
handled=[x for x in cpu if x['event']=='callback']
assert len(events)==len(handled)==23
assert all(a['trusted']and a['hit']and a['device']=='touch'and not b['trusted'] and
 (a['n'],a['event'],a['control'],a['id'])==(b['n'],b['type'],b['key'],b['pointer'])for a,b in zip(events,handled))
c={s['n']:s for s in cpu if s['event']=='solve'}
assert list(c)==list(range(1,601)) and len([s for s in cpu if s['event']=='solve'])==600
assert all(s['solver']==[n,n,0] and s['guards']==[7784,5,2]and s['buffers']==[True,True]for n,s in c.items())
assert len(frames)==94
assert all(x['p']==c[x['n']]['p'] and x['ground']==c[x['n']]['ground']and x['anim']==c[x['n']]['anim'] for x in frames)

assert all(abs(c[x['n']]['model']-x['controlYaw'])<1e-12 for x in frames)
assert all(r['hit']and r['trusted']and r['device']=='touch' for r in events)
assert all(r['phase']=='walk'and r['ground']==(not 187<=r['n']<277)and r['solver']==[r['n'],r['n'],0]for r in frames)
assert [n for n,r in c.items()if not r['ground']]==[1,2,3]+list(range(187,277))
assert [x['n']for x in frames if x['open']]==[498]
assert all(not x['axis']and x['anim']=='idle'and x['ground']for x in frames if 486<=x['n']<=522)
assert [d['n']for d in events if d['event']=='pointerdown']==[84,144,186,348,396,432,498,498,522]
assert [d['n']for d in events if d['event']=='pointerup']==[120,204,204,384,444,444,498,498,558]
assert all(not e['open']or e['control']=='close' for e in events)
assert [x['x']for x in events if x['control']=='world']==[389,461,461,497,353,353]
assert len(set(x['id']for x in events if x['event']=='pointerdown'))==9
assert all(e['control'] in ('world','stick','jump','dodge','close','settings')for e in events)
assert all(r['anim']==r['pose']for r in frames)
assert all(r['anim']in ('idle','start','run','jump','air','fall','land','dodge','brake')for r in frames)
assert all(f[n]['ground']and f[n]['pose']=='idle'and not f[n]['axis']for n in (48,300,324,462,486,510,522,576,600))
assert all(f[i]['axis']and f[i]['anim']=='run'for i in (168,186,420,432,546))
assert all(not f[n]['axis']for n in (210,450,564))
assert f[192]['anim']=='jump'and f[282]['anim']=='land'and f[438]['anim']=='dodge'and f[564]['anim']=='brake'
apex=max((r for r in frames if 186<r['n']<282),key=lambda x:x['p'][1])
gain=apex['p'][1]-f[186]['p'][1]
assert gain>1 and f[432]['energy']=='100%'and float(f[438]['energy'][:-1])<92 and f[600]['energy']=='100%'
assert length(diff(f[462]['p'],f[432]['p']))>2.3
windows=[]
for i,j in [(300,324),(462,486),(576,600)]:
 assert all(c[n]['anim']=='idle'and c[n]['ground']for n in range(i,j+1))
 gap=max(length(diff(c[n]['p'],c[i]['p']))for n in range(i,j+1))
 assert gap<.05
 windows.append(dict(steps=[i,j],maxXZmetres=gap))
assert all(f[n]['ground']and not f[n]['axis']for n in (498,504,510))
assert length(diff(f[510]['p'],f[486]['p']))<.05
angleTests=[]
for i,j,ref in [(126,168,.36),(384,420,-.36),(420,462,-.36),(510,546,math.pi-.36)]:
 measured=motion(f[i],f[j])
 err=abs(math.radians(measured['degrees'])-ref)
 angleTests.append(dict(**measured,expectedDeg=math.degrees(ref),errorDeg=math.degrees(err),
  errorRad=err,limitRad=.12,strict='PASS'if err<.12 else'FAIL'))
assert [x['strict']for x in angleTests]==['PASS','PASS','PASS','FAIL']
assert 1.10<=angleTests[-1]['horizontalM']<3.5
assert all(x['buffers']==[True,True] and x['closeBoth'] and not x['unsafe'] for x in frames)
assert all(r['ground'] and not r['special'] and r['computed']==r['applied']for n,r in c.items()if n>510)
# Raw incoming control and exact solver outputs, from the actual press until the original failed check.
pressed=[c[n]for n in range(523,547)]
assert all(r['collisions']and r['from']==c[r['n']-1]['p']for r in pressed)
assert all(abs(unit(r['requested'])-math.degrees(math.pi-.36))<1e-6 for r in pressed)
contacts=[v for r in pressed for v in r['collisions']]
assert all(v['type']==7 and v['fixed']and not v['sensor'] and .7<v['normal'][1]<1 for v in contacts)
assert all(r['yaw']==-.36 for r in pressed)
assert [(n,t['yaw'])for n,t in c.items()if n==1 or c[n-1]['yaw']!=t['yaw']]==[(1,0),(103,.36),(367,-.36)]
assert all(c[n]['ground'] and c[n]['anim']=='idle'for n in range(486,523))
assert not any(f['axis'] for f in frames if f['n']>=564)
assert all(0<x['alpha']<=1 and x['visible']and x['owns']and not x['disabled'] for q in web if q['tag']=='surface'and not q['modal'] for k,x in q['buttons'].items()if k!='close')
assert all(b['hit']=='DIALOG'and not b['owns']for q in web if q['tag']=='surface'and q['modal']for k,b in q['buttons'].items()if k!='close')
req,solved,applied=[total([r[k]for r in pressed])for k in ('requested','computed','applied')]
actual=diff(f[546]['p'],f[522]['p'])
assert solved==applied and math.dist(solved,actual)<.0001
assert abs(unit(req)-unit(solved))>math.degrees(.12)
assert abs(unit(solved)-unit(actual))<.01
lastModel=math.degrees(-c[558]['model'])
assert abs(lastModel-unit(req))<.1
assert all(c[n]['requested'][0]==c[n]['requested'][2]==0 for n in range(511,523))
assert all(c[n]['requested'][0]==c[n]['requested'][2]==0 for n in range(576,601))
# All tests above are independent checks of evidence. Never upgrade the strict Web result.
out=dict(webVerdict='HOLD',assertion='FAIL uphill reverse XZ heading',firstFailure='smoke.mjs:264',
 originalAudit='FAIL audit.py:105',identity=lease['candidate'],scope='fresh high Chromium, touch, software renderer',
 browser=one(web,'tag','opened')['browser'],device=one(web,'tag','config')['screen'],chromiumProcessClosed=closed,
 webEvents=len(events),webContacts=9,webSamples=len(frames),webSteps=[frames[0]['n'],frames[-1]['n']],
 webAnimations=list(dict.fromkeys(r['anim']for r in frames)),
 touchDelayToListenerMs=extent([e['time']-e['stamp']for e in events if e['event']!='click']),
 idleWindows=windows,positionChecks=angleTests,
 firstRun=motion(f[144],f[186]),jump=motion(f[186],f[282]),jumpPeakGain=gain,jumpPeakStep=apex['n'],
 secondRun=motion(f[396],f[432]),dodge=motion(f[432],f[462]),dodgeEnergyAt438=f[438]['energy'],
 settingsAt=498,modalCenterOwners={k:v['hit']for k,v in next(r for r in web if r.get('stage')=='settings')['buttons'].items()},
 uphillPress=motion(f[522],f[558]),uphillThroughIdle=motion(f[522],f[576]),
 cpu=dict(scope='empty newly started replay / callbacks untrusted / no graphics',earlyStop=stop[-1],steps=600,
  exactWebMovementAndAnimationMatches=len(frames),nonJumpGroundMissing=[1,2,3],
  jumpMissing=[187,276],firstContactAfterJump=277,strictAllSteps='FAIL',
  buffers=[True,True],cameraYawAfterDrag=[[103,c[103]['yaw']],[367,c[367]['yaw']]],uphill=dict(steps=[523,546],contactSteps=len(pressed),contacts=len(contacts),type='Rapier HeightField 7',
   normalsY=extent([v['normal'][1] for v in contacts]),cameraYawRad=-.36,modelDirectionDegAtRelease=lastModel,
   requested=req,computed=solved,applied=applied,webMeasured=actual,requestedDeg=unit(req),computedDeg=unit(solved),
   measuredDeg=unit(actual),computedVsMeasuredMetres=math.dist(solved,actual),initialAndFinalHorizontalRequestsZero=True)),
 limits=['No pixel judgement or phone input latency','No Windows or Android hardware','No vehicle menu or atlas exercise',
 'No zero-slope A/B','Earlier strict ground failure stands'])
print(json.dumps(out,indent=1,ensure_ascii=False))
