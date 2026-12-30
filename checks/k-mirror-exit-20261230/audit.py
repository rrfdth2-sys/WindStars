"""Recheck the signed direction, stage sequence, motion and permissions offline.
Run with --collect only against the already completed isolated host session.
"""
from pathlib import Path
import hashlib,json,math,sys,lzma,itertools
assert __debug__
base=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def load(name):return json.loads((base/name).read_bytes())
def put(name,obj):(base/name).write_text(json.dumps(obj,indent=2,ensure_ascii=False)+'\n')
def lines(data):return list(map(json.loads,data.splitlines()))
collect=len(sys.argv)>1
if collect:
 assert len(sys.argv)==3 and sys.argv[1]=='--collect'
 root=Path(sys.argv[2])
 src=root/'north03/optional'
 for name in ('start.json','events.jsonl','inputs.jsonl'):
  (base/name).write_bytes((src/name).read_bytes())
 (base/'web-status.json').write_bytes((root/'ride/status.json').read_bytes())
 raw=(src/'steps.jsonl').read_bytes().splitlines(keepends=True)
 assert len(raw)==2720
 for i in range(0,len(raw),750):
  (base/('steps-%02d.jsonl.xz'%(i//750+1))).write_bytes(lzma.compress(b''.join(raw[i:i+750])))
 partial=[]
 for run,reason in [('north01','unbounded collider enumeration in observer activated fallback before call'),
                    ('north02','240-step restart observation limit reached before manual brake')]:
  old=root/run/'optional'
  trace=(old/'steps.jsonl').read_bytes()
  count=len(trace.splitlines())
  assert trace==b''.join(raw[:count])
  partial.append(dict(run=run,reason=reason,partialRows=count,sha256=sha(trace),lastEvent=lines((old/'events.jsonl').read_bytes())[-1],
                  replayedPrefixEqual=True,usedInMetrics=False))
 put('aborted.json',partial)
files=sorted(base.glob('steps-*.jsonl.xz'))
assert len(files)==4
raw=b''.join(lzma.decompress(f.read_bytes())for f in files)
records=lines(raw)
assert [r['n']for r in records]==list(range(26,2746))
for prior,count in zip(load('aborted.json'),[32,2265],strict=True):
 assert prior['partialRows']==count and not prior['usedInMetrics'] and prior['replayedPrefixEqual']
 assert sha(b''.join(raw.splitlines(keepends=True)[:count]))==prior['sha256']
start=load('start.json');src=load('identity.json');web=load('web-status.json')
assert web['manifest']==src['web'][1] and web['singleAttempt'] and not web['started'] and web['exit']==73
assert src['onlyDifference']=='src/perf-travel.ts' and src['sourceCount']==861 and src['publicIdentical']==70
assert src['pins']==87 and src['flags']==57 and src['entriesPerBuild']==101
events=lines((base/'events.jsonl').read_bytes())
inputs=lines((base/'inputs.jsonl').read_bytes())
ev={r['id']:r for r in events}
assert len(ev)==len(events)==17
assert [r[1:3]for r in inputs if r[1] not in ('pointermove','pointerup','pointerdown')]==[
 ['map','L0'],['click','call'],['click','board'],['down','back'],['up','back'],['click','exit'],
 ['down','back'],['up','back'],['click','brake'],['click','exit'],['click','board'],['click','exit']]
assert start['open']==[0] and start['start']['steps']==24 and inputs[0][0]==24 and inputs[0][3:]==start['aim']
assert math.dist(start['start']['p'][::2],[0,115])<.1 and ev['land']['n']==25
assert start['station']=='m02.mirror-lake.north-bank'
S={r['n']:r for r in records}
for r in events:
 if r['n']<26:continue
 other=S[r['n']]
 for k in other:
  # The physical body was identified once, just after reading the station offer.
  if k=='leg' or (r['id']=='call' and k=='body'):continue
  assert r[k]==other[k],(r['id'],k)
for n,t,k,*args in inputs:
 if t=='map':continue
 if k=='stick':
  assert t in ('pointerdown','pointermove','pointerup') and S[n]['cap'] and S[n]['g']
  assert 2462<=n<=2573 and math.hypot(*args)<=1.000001
 else:
  assert k in S[n]['buttons']
  if t=='click' and k=='board':assert S[n]['car'][2]==0
  if t in ('up','down'):assert t in ('up','down') and S[n]['phase']=='ride'
def span(a,b):return [S[i]for i in range(a,b+1)]
def s(i):return S[i]['car'][1]
def v(i):return S[i]['car'][2]
def foot(i):
 r=S[i]
 return r['cap'] and r['g'] and not r['air'] and not any(r['actor'])
def occupied(i):
 r=S[i]
 return not r['cap'] and r['actor']==[False,True,True] and r['phase']=='ride'
assert start['trains'][0][0]=='m02.silver-foothills'
assert all(r['car'][0]==start['trains'][0][0] and r['peer']==start['peerPin'][:16] for r in records)
assert all(r['solve']==[r['n'],r['n'],0] and r['guard'][:4]==[7784,5,2,0] and r['guard'][5:]==[True,True]
  and r['closed']==[True]*6 and not r['blocker'] and r['hp']==100 and not r['wall'] and not r['wet'] and r['layer']=='L0'
  and r['cap']!=r['actor'][1] and (r['motion'] is None or r['motion'][-1]==0) for r in records)
assert [r['n']for r in records if not r['g'] or r['air']]==[26,27,28]
assert all(foot(i) and s(i)==3.6 and v(i)==0 for i in range(29,58))
assert 'call' in S[57]['buttons'] and '请求召车' in S[57]['output']
assert all(r['actor']==[True,False,False] and r['cap'] and r['g'] and not r['buttons'] and r['car'][2]>=0 for r in span(58,1889))
assert v(1888)>0 and v(1889)==v(1890)==0 and s(1889)==s(1890)
assert S[1889]['motion'][2]=='power' and S[1890]['motion'][2]=='brake'
assert foot(1890) and S[1890]['station']==start['station'] and S[1890]['buttons']==['board']
assert all('board' not in r['buttons'] or (foot(r['n']) and r['car'][2]==0) for r in records)
assert all(occupied(i) for i in range(1922,2381))
assert v(2008)<-1 and S[2008]['gear']==-1 and S[2008]['motion'][2]=='coast'
assert all('请先在任一站台停稳再下车' in r['output'] and r['motion'][2]=='brake' and r['rev']==1 for r in span(2009,2050))
assert v(2009)<0 and v(2040)<0 and v(2041)==0 and s(2041)==s(2050)
assert all(v(i)<=0 for i in range(1890,2746)) and v(2057)<0
assert v(2330)<-1 and '建议制动' in S[2330]['output']
assert all(r['motion'][2]=='brake' and r['cmd']=='PARK' for r in span(2331,2380))
assert v(2364)<0 and all(v(i)==0 and s(i)==s(2365)for i in range(2365,2746))
assert 78.32<=s(2380)<=81.04 and not S[2380]['station'] and '检查左侧干地' in S[2380]['output']
for a,b in [(2380,2442),(2659,2721)]:
 assert occupied(a) and all(r['phase']=='exit' and not r['cap'] for r in span(a+1,b-1))
 assert foot(b) and 'board' in S[b]['buttons'] and S[b]['rev']==(2 if b==2442 else 4)
assert all(foot(i) for i in [*range(2442,2588),*range(2721,2746)])
assert not S[2526]['buttons'] and S[2587]['buttons']==['board'] and '跨栏上车' in S[2587]['output']
assert all(r['phase']=='board' and not r['cap'] for r in span(2588,2648))
assert all(occupied(i) and S[i]['rev']==3 for i in range(2649,2660))
assert all(ev[k]['canStand'] and ev[k]['footDry'] and not ev[k]['block'] for k in ('call','walk','return','reboard','free'))
assert all(ev[k]['block'] for k in ('reverse','moving-exit','refusal','restart','brake','safe-request','reboarded'))
shell=ev['call']['body'][0]
assert all(r['body'] and r['body'][0]==shell for r in span(58,2745))
offset=[math.dist(r['body'][1:],r['rail'])for r in records if r['body'] and r['rail']]
assert min(offset)>.60 and max(offset)<.66
largest=max(math.dist(a['body'][1:],b['body'][1:]) for a,b in itertools.pairwise(span(58,2745)))
assert largest<.10
assert all(v(i)==0 or (S[i]['actor'][0] if v(i)>0 else occupied(i)) for i in S)
def xyz(i):return S[i]['p']
def delta(a,b):return math.dist(xyz(a)[::2],xyz(b)[::2])
def distance(a,b):return sum(delta(i-1,i) for i in range(a+1,b+1))
assert delta(2462,2526)>2.4 and delta(2462,2587)<.2 and delta(2721,2745)<.03
def path(a,b):return sum(abs(s(i)-s(i-1))for i in range(a+1,b+1))
assert math.isclose(path(57,1890),s(1890)-s(57)) and math.isclose(path(1890,2745),s(1890)-s(2745))
metrics=dict(status='CPU adapter PASS / Web NOT RUN (busy) / Android NOT RUN',candidate=src['source'][1],
 traceSha256=sha(raw),scope='One isolated session, public game controls with CPU DOM stand-ins. No browser, Android, visual or hardware result.',
 rawSampleSpan=[26,2745],rawSamples=len(records),initialSolved=24,oneMenuSolve=1,totalSolved=S[2745]['solve'][0],
 firstGroundAfterMenu=29,initialAirSteps=3,airAfterStanding=0,inputs=len(inputs),
 call=57,atZeroStillClosed=1889,available=1890,emptySteps=1890-57,emptyM=path(57,1890),emptyMovingSteps=sum(v(i)>0 for i in S),
 aboard=1922,misexit=2008,misexitMps=v(2008),refusal=S[2009]['output'],held=2041,restartInput=2050,
 manualBrake=2330,manualBrakeMps=v(2330),stopped=2365,stopM=s(2365),stopDistanceM=path(2330,2365),
 passengerM=path(1890,2745),passengerMovingSteps=sum(v(i)<0 for i in S),ridePeakMps=-min(v(i) for i in S),
 offRequest=2380,off=2442,walkOutXZ=distance(2462,2526),walkBackXZ=distance(2526,2587),walkTotalXZ=distance(2462,2587),
 returnGapXZ=delta(2462,2587),boardAgain=2587,seatedAgain=2649,offAgain=2721,last=2745,finalDriftXZ=delta(2721,2745),
 colliderId=shell,continuousBodyRange=[58,2745],maxBodyStep=largest,bodyOffsetRange=[min(offset),max(offset)],peerDigest=start['peerPin'],
 vehicles=5,lifts=2,guardOwned=7784,activeRange=[min(r['guard'][4]for r in records),max(r['guard'][4]for r in records)],
 safetyInterventionsVisible=0,bypassed=0,blocked=0,dualBuffers=True,addedRailM=0)
if collect:put('metrics.json',metrics)
else:assert load('metrics.json')==metrics
print(json.dumps(metrics,ensure_ascii=False))
