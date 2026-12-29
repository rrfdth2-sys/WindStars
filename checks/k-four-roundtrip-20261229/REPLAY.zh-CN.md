# 127K Four 连续行程的复核与复跑

## 无需游戏即可复核

在本目录执行下列 Bash 命令。用 Python 3.12 并保留断言。W 为仓库外的私有空目录，写成绝对路径。

~~~sh
set -eu
umask 077
REPORT="$PWD"
S="$W/tools"
sha256sum -c --quiet SHA256SUMS
python3 -B - "$S" <<'PY'
import re,sys
from pathlib import Path
out=Path(sys.argv[1])
out.mkdir()
parts=re.findall(r"~~~(?:python|js|ts)\n# file: ([a-z]+\.(?:py|mjs|ts))\n(.*?)\n~~~",Path("REPLAY.zh-CN.md").read_text(),re.S)
assert sorted(n for n,_ in parts)==['audit.py','bindings.ts','export.py','native.mjs','prepare.py','round.mjs','seal.py','verify.py']
for name,source in parts:(out/name).write_text(source)
PY
python3 -B "$S/verify.py" "$REPORT"
python3 -B "$S/audit.py" "$REPORT"
~~~

原生与 Web 是两次独立启动。各自从空白资料正常出生。编号连续的分片按序解压得到 UTF-8 JSON Lines。保留所有原始行及换行符，便可按顺序重算 SHA-256。清单覆盖本目录各交付文件，不包含清单自身和仓库根部的进度文件。

原生的 steps 每次求解一行，n、solve 和 restore 一致。events 的 hash 为截至 n 行的累计摘要，action 是操作时刻，done 是完成时刻，prefix 是每 1,200 步一条的中间检查。actions 是排入队列的操作计划，按实际 events、keys、stick 和 steps 判定进度。切勿把未执行的计划计入结果。巡游后步行、站台和两趟车程由原角色及原物理更新。里程 s 表示轨道纵向坐标，升降井垂直升程单独报告。

网页的 frames 是新的渲染回调中实际观察到的求解序号。touch 的 input 来自浏览器的可信事件，sim 是发生时的游戏求解序号。proof 的 hash 为截至相应 samples 的累计摘要。连接中断，现场最后一个检查点为 1,542 步，另有 23 个原始样本止于 1,680 步，末段只在事后计算摘要。不可由这些稀疏样本推断每一个中间物理步或环境硬件性能。

## 在私有环境重新运行原生玩法

沿用 [Four 的复建步骤](../k-127-four-20261228/REPLAY.zh-CN.md)。G 为 Four 的 coach 目录，OBS 为相应构建的 observed.json，INPUTS 为原 field-habitat-v1 和 flora.json 所在目录，BOOT 为私有原包完整解压后含 play.mjs 的目录。需要原工程依赖与 Node 24。准备脚本只在独立目录生成宿主并读取原树，逐项核对整树、构建标志、两份地形输入、启动器和清单。无须提供档案。

~~~sh
cd "$REPORT"
cp actions.jsonl "$W/plan.jsonl"
nice -n 14 ionice -c 3 taskset -c "$CORE" python3 -B "$S/prepare.py" "$G" "$OBS" "$INPUTS" "$BOOT" "$W/native" "$W/plan.jsonl"
~~~

在本机选一个可用的云端 CPU 编号作为 CORE。若仅有未完成前缀，最后一批运行完会出现 AWAIT，等待向 W/native/actions.jsonl 追加下一批合法游戏输入，也可以追加一行 `[["finish"]]` 结束当前会话。等待前后核对世界对象、角色、车辆、输入控制器和状态摘要。原生指针来自模拟 DOM，键盘与摇杆处理片段取自同版 main.ts。Adventure、WorldCore、M02 控制器、联锁与 Rapier 来自原游戏模块。宿主使用固定干燥天气，内存资料，存档请求只计数。没有恢复位置、设置角色坐标、设置车速、直接改岔、替换车体或跳过求解。此宿主不能验证 Web 浏览器触摸、GPU、正式存档持久化或 Android。

新建空目录导出自己的证据。仍在运行时，将 complete 替换为已观察到的事件步号。导出器会取不超过该步的最后一个现场摘要。

~~~sh
mkdir "$W/audit"
python3 -B "$S/export.py" "$W/native" "$W/audit" complete
python3 -B "$S/audit.py" "$W/audit" --summary
~~~

## 在真实 Web 入口复跑

检查 source.json 的私有包摘要，BOOT 指向同一完整解压目录。CHROME 是同版本的云端 Chromium 158.0.8127.0。WS_OUT 为新建私有目录，须在另一个终端单独追加下一批输入。原包的 high 分支通过菜单设置高画质，再通过菜单关闭自适应分辨率。仅改变 Playwright 启动的横屏、触摸与区域设置，使用离线软件图形。脚本不读取档案，不改游戏模块、渲染或求解循环。

~~~sh
export CHROMIUM_BIN="$CHROME" WS_OUT="$W/web"
mkdir "$WS_OUT"
cp "$REPORT/commands.jsonl" "$WS_OUT/commands.jsonl"
cd "$BOOT"
node play.mjs --verify
flock /tmp/windstars-render-serial.lock nice -n 12 ionice -c 3 taskset -c 0-6 node --v8-pool-size=1 "$S/round.mjs"
~~~

网页初始输入批次包括后续步行目标，独立复跑可以超出中断点。在 AWAIT 后可追加 `[["controls"]]` 观察可用按钮，追加 `[["finish"]]` 正常退出。两次开局时机与机器负担会影响观测位置，触控目标以实际页面为准。seal.py 可按现场状态标签、done 或 interrupted 导出记录。不要将游戏、浏览器目录或个人现场日志直接上传。

## verify.py

~~~python
# file: verify.py
"""Recheck a published session from sampled rendered observations and real trusted inputs. Python 3.12."""
from pathlib import Path
import hashlib,json,math,gzip,re,sys,collections
if not __debug__:raise SystemExit('Do not disable assertions')
d=Path(sys.argv[1])
sha=lambda b:hashlib.sha256(b).hexdigest()
source=json.loads((d/'source.json').read_text())
assert source['candidate']=='63de75b59f15aaf1cebbc80daa60313360e010ab'
assert source['priorEvidence']=='f48d1be6aec6ed7c4dcc84283d63269b670fc4a6'
assert source['zipSha256']=='57ea5f16fb6283ec742c7835789a96ab4fd03ee663e4c52723421d16511c5ec4'
assert (source['members'],source['zipBytes'])==(127,17924106)
assert source['web']==[101,'c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06']
assert source['runtime']==[17,'a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99']
assert source['launcher']=='647b797d0bbc33dfe15cd4480c93fc97de7715c207150233fbe2c34b4179c749'
def parts(k):
 files=sorted(d.glob(k+'-*.jsonl.gz'))
 assert files
 for i,path in enumerate(files,1):
  assert path.name==f'{k}-{i:03}.jsonl.gz'
  with gzip.open(path,'rb') as src:
   for line in src:
    assert line.endswith(b'\n')
    yield line
def trace(k):
 return [json.loads(line) for line in (d/(k+'.jsonl')).read_bytes().splitlines()]
proof,commands=trace('proof'),trace('commands')
touch=list(map(json.loads,parts('touch')))
def events(kind,**test):
 return [e for e in touch if e['kind']==kind and all(e.get(k)==v for k,v in test.items())]
def once(arr):
 assert len(arr)==1,('expected unique',len(arr))
 return arr[0]
def first(arr):
 assert arr
 return arr[0]
def at(tag):
 return events('state',tag=tag)
def goal(k):
 return events('arrive',key=k)
meta=once(events('meta'))
assert meta['fresh'] and meta['offline'] and meta['entry'] and meta['viewport']==dict(width=844,height=390)
assert meta['manifest']==source['web'][1] and meta['check']==101 and meta['launcher']==source['launcher']
for event in events('op'):
 assert event['op']==commands[event['line']-1][event['index']-1]
assert all(e['trusted'] for e in events('input'))
assert all(e['quality']==2 and not e['auto'] for e in events('state'))
tags=[(e['kind'],e.get('tag',e.get('key')),e.get('n')) for e in touch if e['kind'] in ('state','arrive')]
stamps=[(e['event'],e.get('tag',e.get('key')),e['observed']) for e in proof if e['event'] in ('state','arrive')]
assert tags==stamps
assert len(proof)>3 and all(not any(e[k] for k in ('nav','extraPage','crashes','closed')) for e in proof)
for a,b in zip(proof,proof[1:]):assert a['samples']<=b['samples']
final=proof[-1]['event']=='done'
if final:
 end=once(events('done'))
 assert end['fresh'] and end['pages']==1 and end['entry'] and end['errors']==0 and end['seen']>=80 and end['check']==101
 assert end['launcher']==source['launcher']
 assert {k:v for k,v in end.items() if k!='kind'}.items()<=proof[-1].items()
else:
 assert not events('done')
prefix=hashlib.sha256()
rows=[]
checkpoints=collections.defaultdict(list)
for e in proof:checkpoints[e['samples']].append(e)
high='m02.silver-ridge.a'
low='m02.tide-ledge.b'
home=1.8000000000000007
upper=131.10034580084422
def near(a,b,tol=.00001):
 return abs(a-b)<=tol
for i,line in enumerate(parts('frames'),1):
 prefix.update(line);r=json.loads(line);n=r['n']
 for chk in checkpoints.pop(i,[]):
  assert chk['n']==n and chk['hash']==prefix.hexdigest(),(n,i,chk['event'])
 assert not r.get('bad'),(n,r.get('bad'))
 assert r['solve']==r['restore']==n and r['bypass']==0
 assert r['high'] and r['peer'] and r['buffers']==[1,1] and r['receiver']==[1]*6
 assert not r['fallback'] and r['fleet']==[5,2]
 assert r['count']==106+r['live']-r['retired']
 assert abs(r['v'])<=1.15001 and home-.00001<=r['s']<=upper+.00001
 if rows:
  before=rows[-1];dn=n-before['n']
  assert dn>0 and abs(r['s']-before['s'])<=dn*(1.15/60+1e-6),(n,dn,r['s'])
 if r['active']:
  assert not r.get('fault') and r['cap']!=r['busy']
  if r.get('call'):assert not r['board'] and r['cap'] and not r['busy']
  if r.get('occupied'):
   assert r['lock']==r['seated']=='west' and not r['switching'] and r['proved']
  if abs(r.get('dy',0))>1e-9:
   assert r['gate']==r['pins']==[False,False] and not r['permit'] and not r['v'] and r['fit'] and r['owner']=='m02.ridge-tide.loaded'
   if r['dy']<0:assert r['rider'] and r['phase']=='ride' and r['arm']=='brake' and not r['call']
   else:assert not r['rider'] and r.get('call')
  if r.get('btn') and '站台中部' in r['hud']:
   assert r['disabled'] and not r.get('call')
 rows.append(r)
assert not checkpoints and (len(rows)==proof[-1]['samples'] if final else len(rows)>=proof[-1]['samples'])
def segment(a,b):
 seq=[r for r in rows if a<=r['n']<=b]
 assert seq,(a,b)
 return seq
def dist(rr):
 return sum(math.dist(a['p'],b['p']) for a,b in zip(rr,rr[1:]))
def distance_s(rr):
 return sum(abs(a['s']-b['s']) for a,b in zip(rr,rr[1:]))
def span(rr):
 return [rr[0]['n'],rr[-1]['n']]
def blocks(rr,fn):
 runs=[]
 for r in rr:
  if fn(r):
   if not runs or runs[-1] is None:runs.append([])
   runs[-1].append(r)
  elif runs and runs[-1]!=None:runs.append(None)
 return [g for g in runs if g]
ground=once(events('spawn'))
assert math.hypot(ground['p'][0],ground['p'][2]-115)<2.5
bodies=set(r['body'] for r in rows if r['active'])
assert len(bodies)<=1
assert len(set(r['railID'] for r in rows))==1
inputs=events('input')
ticks=[b['n']-a['n'] for a,b in zip(rows,rows[1:])]
metrics=dict(captureClosed=final,range=span(rows),solverSteps=rows[-1]['n']-rows[0]['n'],samples=len(rows),maxInterval=max(ticks),meanInterval=round(sum(ticks)/len(ticks),3),
 hadNavigation=False,progressHash=proof[-1]['hash'],prefixChecks=len(proof),touchRows=len(touch),inputEvents=len(inputs),onlyTrusted=True,
 halt=[[h['n'],h['line'],h['index'],h['op']] for h in events('halt')],body=next(iter(bodies),None),railID=rows[0]['railID'],spawn=ground['p'],
 activeRange=[min(r['count'] for r in rows),max(r['count'] for r in rows)],fixed106=all(r['count']==106 for r in rows),peerUnchanged=True,buffers=[1,1],fleet=[5,2],
 sampledDistanceS=round(distance_s(rows),6))
assert not events('input',key='KeyP')
assert all(r['railID']=='m02.ridge-tide' for r in rows)
startPos=at('startup')[0]
assert all(a['stock'][:2]==startPos['stock'][:2] and a['yard']==startPos['yard'] for a in events('state'))
assert all(r['p'] and len(r['p'])==3 and all(math.isfinite(t) for t in r['p']) for r in rows)
maxJump=max((math.dist(a['p'],b['p']),b['n']) for a,b in zip(rows,rows[1:]))
metrics['maxObservedDisplacement']=[round(maxJump[0],5),maxJump[1]]
metrics['tripCount']=len(goal('out'))
metrics['maps']=[e.get('title') for e in events('map')]
metrics['trustedTouches']=len(events('input',ev='pointerdown',type='touch'))
metrics['wingFirstStart']=first(events('input',ev='keydown',key='KeyR'))['sim']
metrics['wingLastEnd']=events('input',ev='keyup',key='KeyR')[-1]['sim']
metrics['endOfFlight']=once(events('flightEnd'))['n']
assert metrics['wingFirstStart']<metrics['endOfFlight']
assert any(x['anim']=='flight' for x in rows)
assert all(e['type']=='touch' for e in inputs if e['ev'].startswith('pointer'))
assert not any(e.get('action') and re.search(r'读档|载入|瞬移|传送|重来|重生',e['action']) for e in inputs)
assert all(e['key'] in ('KeyR','KeyF','KeyM','Space','ShiftLeft','ControlLeft','KeyW','KeyA','KeyD','KeyS','Escape') for e in inputs if 'key' in e)
def clicked(key):
 return events('input',ev='click',id=key)
def pressed(key):
 return events('input',ev='pointerdown',id=key)
def released(key):
 return events('input',ev='pointerup',id=key)
def measure(start,end):
 rr=segment(start,end)
 return dict(start=start,end=end,steps=end-start,samples=len(rr),sampledChord3D=round(dist(rr),3),
  sampledDeltaS=round(distance_s(rr),6),first=rr[0]['p'],last=rr[-1]['p'])
def airborne(rr):
 return [span(seq) for seq in blocks(rr,lambda r:not r['ground'])]
metrics['lastSealedSample']=proof[-1]['n']
metrics['tailSampleCount']=len(rows)-proof[-1]['samples']
metrics['rawDigest']=prefix.hexdigest()
metrics['lastPoint']=rows[-1]['p']
metrics['lastOperation']=events('op')[-1]['op']
metrics['lastCompleteState']=events('state')[-1]['tag']
metrics['landed']=first(goal('still'))['p']
metrics['walked']=measure(first(goal('still'))['n'],rows[-1]['n'])
if len(sys.argv)>2 and sys.argv[2]=='--summary':
 print(json.dumps(metrics,indent=1,ensure_ascii=False))
else:
 assert json.loads((d/'summary.json').read_bytes())==metrics
 print('VERIFIED',len(rows),'frames,',len(inputs),'real input events,',metrics['tripCount'],'lower dismounts, interval',metrics['range'],'closed',final)



~~~

## audit.py

~~~python
# file: audit.py
"""Verify native telemetry from independently recorded steps. No game files or profiles needed."""
from pathlib import Path
import gzip,hashlib,sys,math,json,collections,itertools
if not __debug__:raise RuntimeError('assertions required')
d=Path(sys.argv[1])
home,upper=1.8000000000000007,131.10034580084422
high='m02.silver-ridge.a'
low='m02.tide-ledge.b'
def split(prefix):
 parts=sorted(d.glob(prefix+'-*.jsonl.gz'))
 assert parts
 for i,path in enumerate(parts,1):
  assert path.name==f'{prefix}-{i:03}.jsonl.gz'
  with gzip.open(path,'rb') as src:
   for line in src:
    assert line.endswith(b'\n')
    yield line
def lines(f):return [json.loads(x) for x in (d/(f+'.jsonl')).read_bytes().splitlines()]
def native_rows(lines,events,full=True):
 check=hashlib.sha256()
 indexed=collections.defaultdict(list)
 for e in events:indexed[e['n']].append(e)
 rows=[];peers=set();bodies=set();prev=None
 for n,line in enumerate(lines,1):
  p=json.loads(line)
  assert p['identity'] and not p['donor'] and p['guard']==[5,2] and not p['wall'] and not p['wet'], (n,p['phase'])
  if p['r']:assert p['line']=='m02.ridge-tide.loaded' and p['live'] and p['telemetry'] and p['shell']
  if prev and prev['shell']:assert prev['shell']==p['shell'] and prev['parent']==p['parent']
  assert p['n']==p['solve']==p['restore']==n and p['bypass']==0
  check.update(line)
  for e in indexed.get(n,[]):
   assert e['hash']==check.hexdigest() and e['s']==p['s'] and e['v']==p['v'] and e['p']==p['p']
  assert p['active']==106+p['wake']-p['retire'] and p['buffers']==[1,1] and p['receiver']==[True]*5 and p['hp']==100
  assert p['cap']!=p['busy'] and p['load']=='m02.ridge-tide'
  peers.add(p['peer'])
  if p.get('shell'):bodies.add((p['shell'],p['parent']))
  if p['call']:
   assert p['r'] and p['foot']=='ready' and p['nav']!='home' and p['ground'] and not p['calling'] and not p['air']
   assert not p['busy'] and not set(p['keys']).intersection(['KeyW','KeyA','KeyS','KeyD']) and p['vFoot']<=.1
   assert p['button'] in ('原地换向','召唤潮汐矿车')
  if p['button']=='等候站稳':
   assert not p['call'] and not p['calling'] and p['foot'] in ('guide','move')
  if p['nav']=='home':
   assert not p['call'] and not p['calling'] and not p['busy'] and p['foot']=='guide'
  if p['calling']:assert not p['mounted'] and not p['board'] and not p['busy'] and p['cap']
  if p['mounted']:assert p['busy'] and not p['board'] and not p['calling'] and not p['cap']
  if p['r']:
   assert p.get('fault')=='' and p['reason'] not in ('OBSTACLE','QUERY_FAULT') and p.get('lift')!='fault'
   if p.get('occupied'):
    assert p['lock']==p['seated']=='west' and p['proved'] and not p['moving'] and not p['pending']
   if abs(p.get('dy',0))>1e-9:
    assert p['owner']=='m02.ridge-tide.loaded' and p['gate']==p['pins']==[False]*2 and not p['permit'] and p['fit'] and p['v']==0 and p['brake']=='brake'
    if p['dy']>0:assert p['calling'] and not p['mounted'] and not p['rider']
    else:assert p['mounted'] and p['rider'] and not p['calling']
  if prev:assert abs(p['s']-prev['s'])<=1.15/60+1e-6
  assert abs(p['v'])<=1.15001
  prev=p;rows.append(p)
 assert len(peers)==len(bodies)==1
 assert max(indexed)<=len(rows)
 return rows,check.hexdigest()

def spans(path,pred):
 out=[]
 for k,group in itertools.groupby(path,key=pred):
  if k:
   block=list(group)
   out.append([block[0]['n'],block[-1]['n']])
 return out
def num(spans):return sum(b-a+1 for a,b in spans)
def pick(tag,kind='done'):return [e for e in ev if e['event']==kind and e['label']==tag]
def marks(tag,kind='done'):return [e['n'] for e in pick(tag,kind)]
def at(n):
 assert 1<=n<=len(rows)
 return rows[n-1]
def seg(i,j):
 assert 1<=i<=j<=len(rows)
 return rows[i-1:j]
def travel(rr):
 return sum(math.dist(r['p'],t['p']) for r,t in zip(rr,rr[1:]))
def rail(rr):
 return sum(abs(r['s']-t['s']) for r,t in zip(rr,rr[1:]))
def describe(i,j):
 rr=seg(i,j)
 return dict(start=i,end=j,steps=j-i,xyzMeters=round(travel(rr),6),railMeters=round(rail(rr),6),
   fromPoint=rr[0]['p'],toPoint=rr[-1]['p'],air=spans(rr,lambda r:not r['ground']))
ev=lines('events');keys=lines('keys');batches=lines('actions')
rows,digest=native_rows(split('steps'),ev)
last=rows[-1]
assert last['n']==ev[-1]['n'] and digest==ev[-1]['hash']
assert all(e['n']<=q['n'] for e,q in zip(ev,ev[1:]))
assert marks('wait:24')==[24] and math.dist(at(24)['p'],[0,18.298,115])<.04
assert len(marks('flight:to-slope'))==1 and marks('flight:to-slope')[0]<marks('nav:east')[0]
flight=marks('flight:to-slope')[0]
assert any(r['flight'] for r in rows[:flight]) and not any(r['flight'] or r['glide'] for r in rows[flight:])
assert not any(r['flight'] and r['phase']!='flight:to-slope' for r in rows)
assert all(k[1] in ('KeyA','KeyS','KeyW','KeyD','KeyR','KeyF','Space','ShiftLeft') and 0<=k[0]<=len(rows) for k in keys)
assert not any(k[0]>=flight and k[1] in ('KeyR','Space') for k in keys)
stick=list(map(json.loads,split('stick')))
gestures=collections.Counter(a[3] for a in stick)
held=False
for item in stick:
 if item[3]=='pointerdown':assert not held;held=True
 elif item[3]=='pointerup':assert held;held=False
 else:assert item[3]=='pointermove' and held
assert gestures['pointermove']>0 and gestures['pointerup']>0
if held:
 assert not (d/'complete.json').exists() and stick[-1][0]==len(rows) and stick[-1][3]=='pointerdown'
for n,x,z,op,sx,sz in stick:
 assert 0<=n<=len(rows) and math.hypot(x,z)<1.000001 and math.hypot(sx,sz)<1.000001
 if op=='pointerup':assert sx==sz==0
 elif n<len(rows):
  assert op in ('pointermove','pointerdown')
  assert at(n+1)['stick']==[sx,sz]
entry=marks('nav:east')[0]
assert len(set(r['peer'] for r in rows))==1
first=next(r for r in rows if r['shell'])
active=spans(rows,lambda r:r['active']!=106)
calls=pick('call','action')
assert [e['button'] for e in calls] in (['召唤潮汐矿车'],['召唤潮汐矿车','原地换向'],['召唤潮汐矿车','原地换向','召唤潮汐矿车'])
dispatch=[e['n'] for e in calls if e['button']=='召唤潮汐矿车']
turn=[e['n'] for e in calls if e['button']=='原地换向']
assert all(at(e['n'])['call'] and at(e['n'])['gear']==e['gear'] and e['s']==home and not e['v'] and at(e['n'])['arm']=='brake' for e in calls)
assert all(not r['calling'] and r['s']==home and not r['v'] for r in seg(1,dispatch[0]))
out=dict(source='701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae',closed=(d/'complete.json').is_file(),steps=len(rows),trace=digest,events=len(ev),
 keys=len(keys),gestures=gestures,lastInputNotYetStepped=held,requestedBatches=len(batches),interruptions=[[e['n'],e['label']] for e in ev if e['event']=='not-ready'],
 spawn=at(24)['p'],flight=describe(24,flight),walkToPlatform=describe(flight,dispatch[0]),
 dispatch=dispatch,turn=turn,entity=[first['n'],first['load'],first['line'],first['shell'],first['parent']],
 peer=last['peer'],guard=[5,2],buffers=[1,1],receiver=last['receiver'],bypass=0,solve=last['solve'],restore=last['restore'],
 peakSteps=[min(r['active'] for r in rows),max(r['active'] for r in rows)],stepsNot106=num(active),
 observedRailM=round(rail(rows),6),worldHp=last['hp'],walkOffGround=spans(rows,lambda r:not r['ground'] and not r['flight'] and not r['glide'] and not r['busy']),
 riderOffVehicle=spans(rows,lambda r:r.get('rider') and not r['mounted'] and not r['busy']),
 last={k:last.get(k) for k in ['n','phase','p','s','v','lock','station','gear','arm','busy','mounted','calling','side','rider','cap','ground','button','board','fault']})

guard=[]
for i,(a,b) in enumerate(zip(marks('disabled:touch'),marks('release:stale'),strict=True)):
 c=calls[i]['n']
 assert a<b<c
 assert not at(a)['call'] and at(a)['nav']=='home' and at(b)['call'] and not at(b)['nav']
 assert all(not r['calling'] and not r.get('grant') and not r['v'] and r['s']==home and r['gear']==(1 if not i else -1) for r in seg(a,c))
 assert any(r['foot']=='move' and not r['call'] and not r['nav'] for r in seg(a,b))
 assert at(c)['button']==calls[i]['button']
 passage=seg(marks('nav:east')[i],c)
 guide=spans(passage,lambda r:r['button']=='等候站稳' and r['foot']=='guide')
 moving=spans(passage,lambda r:r['button']=='等候站稳' and r['foot']=='move')
 assert len(guide)==len(moving)==1
 guard.append(dict(navigation=marks('nav:east')[i],guide=guide[0],move=moving[0],staleDown=a,afterRelease=b,fresh=c,button=calls[i]['button']))
out['buttonGuards']=guard
if turn:
 t=turn[0];u=marks('until:aligned')[0];c=dispatch[1]
 assert t<u<c and all(r['s']==home and not r['v'] and not r.get('grant') and r['gear']==(-1 if r['n']<u else 1) for r in seg(t,c))
 assert all(r['arm']=='brake' and not r['calling'] for r in seg(u,c))
 out['turnInterlock']=dict(start=t,complete=u,nextTap=c,steps=u-t,brakedSteps=c-u)
for i,a in enumerate(dispatch):
 assert at(a+1)['calling'] and at(a+1)['gear']==1
 c=next(r['n'] for r in rows[a:] if r['v']>0)
 assert c>a
out['firstMotion']=[next(r['n'] for r in rows[a:] if r['v']>0) for a in dispatch]
out['switchWestOccupied']=spans(rows,lambda r:r.get('occupied') and r.get('lock')=='west')
out['liftRise']=spans(rows,lambda r:r.get('dy',0)>1e-9)
out['liftDescent']=spans(rows,lambda r:r.get('dy',0)<-1e-9)

out['highArrivals']=marks('until:high')
out['runs']=[]
assert len(out['highArrivals'])<=2
for index,hi in enumerate(out['highArrivals']):
 dep=dispatch[index]
 r=at(hi);run=seg(dep,hi)
 assert r['station']==high and r['board'] and not r['v'] and not r['calling'] and r['s']==upper and r['cap'] and r['ground']
 assert r['lock']=='west' and r['seated']=='west' and r['proved'] and not r['moving']
 assert r['side']=='high' and r['level']>0 and r['permit'] and r['pins'][1] and r['gate'][1]
 assert all(not t['mounted'] and not t['busy'] and not t.get('rider') and t['cap'] for t in run[1:])
 assert all(t['calling'] and t['stop'] and not t['board'] for t in run[1:-1])
 assert all(a['s']<=b['s'] for a,b in zip(run,run[1:]))
 assert abs(rail(run)-(upper-home))<1e-6
 # Waiting is a position bound. Repeated vertical contact corrections are a separate diagnostic.
 peak=max(math.dist(a['p'],run[0]['p']) for a in run)
 drift=max(math.hypot(a['p'][0]-run[0]['p'][0],a['p'][2]-run[0]['p'][2]) for a in run)
 yRange=max(a['p'][1] for a in run)-min(a['p'][1] for a in run)
 assert peak<.25 and all(a['ground'] and a['vFoot']<=.1 for a in run)
 up=spans(run,lambda r:r.get('dy',0)>1e-9)
 assert len(up)==1 and any(t.get('occupied') for t in run)
 vert=sum(t.get('dy',0) for t in run)
 assert abs(vert-r['level'])<1e-5
 upA,upB=up[0];assert at(upA)['s']==at(upB)['s']
 item=dict(dispatch=dep,high=hi,outwardSteps=hi-dep,emptyRailM=round(rail(run),6),emptyTravel=round(r['travel']-at(dep)['travel'],6),
  waitingFootM=round(travel(run),8),cumulativeUnderQuarter=travel(run)<.25,peakStandOffset=peak,maxXZ=drift,standYRange=yRange,rise=up[0],riseSteps=num(up),verticalM=round(vert,6),highS=r['s'],deckS=at(upA)['s'],
  stand=at(hi)['p'],upLock=spans(run,lambda p:p.get('occupied')),upSpeed=max(a['v'] for a in run))
 out['runs'].append(item)
 if len(marks('until:out'))<=index:continue
 board,seated,deck,ready,lift,down,dock,signal,main,target,park,exit,leave=[marks(n,k)[index] for n,k in [
    ('board','action'),('until:seated','done'),('reverse:deck','done'),('until:ready','done'),('lift','action'),('until:down','done'),('until:dock','done'),
    ('reverse:signal','done'),('until:main','done'),('until:target','done'),('reverse:low','done'),('exit','action'),('until:out','done')]]
 assert hi<=board<seated<deck<=ready<=lift<down<dock<signal<main<target<park<exit<leave
 assert at(seated)['mounted'] and at(seated)['rider'] and not at(seated)['cap'] and at(seated)['station']==high
 back=seg(seated,park)
 assert all(a['mounted'] and a['rider'] and a['busy'] and not a['cap'] and not a['calling'] for a in seg(seated,exit))
 assert all(a['s']>=b['s'] for a,b in zip(back,back[1:]))
 assert abs(rail(back)-(upper-home))<1e-6
 assert at(deck)['s']==at(dock)['s']==at(upA)['s'] and at(lift)['fit'] and at(lift)['ready'] and at(lift)['brake']=='brake'
 assert at(dock)['side']=='low' and at(dock)['permit'] and at(dock)['pins'][0] and at(dock)['gate'][0] and at(dock)['aligned'][0]
 assert at(signal)['s']==at(main)['s']==2.55 and not at(signal)['occupied'] and at(main)['lock']=='main' and at(main)['proved']
 assert at(target)['target']==low and at(target)['mode']=='MANUAL'
 assert at(park)['s']==home and at(park)['lock']=='main' and not at(park).get('target') and not at(park)['v']
 assert at(exit)['gear']==-1 and at(exit)['arm']=='brake'
 assert all(p['s']==home and p['v']==0 for p in seg(park,leave))
 off=at(leave)
 assert off['ground'] and off['cap'] and off['board'] and not off['busy'] and not off['mounted'] and off['station']==low
 downRun=spans(back,lambda r:r.get('dy',0)<-1e-9)
 assert len(downRun)==1 and num(downRun)==num(up) and downRun[0][0]==down and any(t.get('occupied') for t in back)
 assert abs(sum(t.get('dy',0) for t in back)+vert)<1e-5
 assert any(z==[seated+5,'KeyS',True] for z in keys)
 assert [p for p in keys if seated<=p[0]<=park and p[1]=='KeyS' and not p[2]]==[[n,'KeyS',False] for n in [deck,signal,park]]
 item.update(board=board,seated=seated,deck=deck,lift=lift,down=downRun[0],downSteps=num(downRun),dock=dock,signal=signal,main=main,target=target,park=park,exit=exit,
  onFoot=leave,rideSteps=park-seated,returnRailM=round(rail(back),6),returnTravel=round(at(park)['travel']-at(seated)['travel'],6),
  returnLocks=spans(back,lambda p:p.get('occupied')),downSpeed=min(a['v'] for a in back),lowPoint=off['p'])
out['ridesCompleted']=len(marks('until:out'))
if turn:
 firstOff=out['runs'][0]['onFoot'];atTurn=turn[0];hike=seg(firstOff,atTurn)
 assert all(r['cap'] and not r['busy'] and not r['mounted'] and not r['calling'] and not r['flight'] and not r['glide'] and not r['v'] and r['s']==home for r in hike)
 ore=spans(hike,lambda r:r['ore'])
 assert len(ore)==1
 m,n=ore[0];assert any(k[:2]==[m-1,'KeyF'] for k in keys)
 assert all(r['support'] for r in seg(m,n))
 dz=at(n+1)['p'][1]-at(m-1)['p'][1]
 assert abs(dz-18.9)<.07
 assert marks('nav:east')[1]>n and at(marks('nav:east')[1])['i']==22
 out['returnOnFoot']=describe(firstOff,atTurn)|dict(ore=ore[0],oreRiseM=round(dz,5),oreSupportedSteps=n-m+1)
if out['closed']:
 assert len(dispatch)==len(out['highArrivals'])==out['ridesCompleted']==2 and len(guard)==2
 assert len(turn)==1 and not out['interruptions']
 assert last['s']==home and not last['v'] and last['ground'] and not last['busy'] and last['cap'] and last['board'] and last['station']==low
 assert all(r['ground'] and r['cap'] and not r['busy'] and not r['calling'] and r['s']==home for r in seg(out['runs'][1]['onFoot'],last['n']))
 assert abs(rail(rows)-4*(upper-home))<1e-5
 out['settledSteps']=len(rows)-out['runs'][1]['onFoot']
 out['totalVerticalM']=round(sum(abs(a.get('dy',0)) for a in rows),6)

 # Compare independent observations on each trip, starting one step after the fresh tap.
 # This comparison does not change the gameplay acceptance limits.
 fields='s v lock occupied proved seated gear arm block side lift dy rider busy mounted cap calling call board stop station body parent shell'.split()
 a,b=dispatch
 path1=seg(a+1,out['runs'][0]['onFoot']+out['settledSteps'])
 path2=seg(b+1,out['runs'][1]['onFoot']+out['settledSteps'])
 diff=collections.Counter()
 for r,t in zip(path1,path2):
  for field in fields:
   if r.get(field)!=t.get(field):diff[field]+=1
 out['paired']=dict(first=[a+1,path1[-1]['n']],second=[b+1,path2[-1]['n']],compared=min(len(path1),len(path2)),fields=fields,
  different=dict(diff),unpaired=abs(len(path1)-len(path2)),occupiedSteps=num(out['switchWestOccupied']),trackedBodySteps=sum(r['shell'] is not None for r in rows))
 assert len(out['switchWestOccupied'])==4 and len(out['liftRise'])==len(out['liftDescent'])==2
 assert all(p['s']==home and not p['v'] for p in seg(out['runs'][0]['park'],b))
 for item in out['runs']:
  assert abs(item['emptyRailM']-item['emptyTravel'])<1e-6 and abs(item['returnRailM']+item['returnTravel'])<1e-6
 assert [e['label'] for e in ev if e['event']=='action']==['call','board','lift','main','auto','low','exit','call','call','board','lift','main','auto','low','exit']

if out['closed']:
 end=json.loads((d/'complete.json').read_bytes())
 assert end['live'] and end['fresh'] and end['source']==out['source']
 assert end['trace']==digest and end['n']==end['solves']==len(rows)
 assert end['body']==first['shell'] and end['peer'].startswith(last['peer'])
 assert end['controls']=='42e79c3ed5007e8c8ae8a88f96299d83f1afe310aa3cf4ccce28bad3001f9dd6'
 assert end['buffers']==[True,True] and end['batches']==len(batches)
 assert end['keys']==len(keys)+len([e for e in ev if e['event']=='action'])
 assert ev[-1]['label'].startswith('finish') and ev[-1]['event']=='done'
if '--summary' in sys.argv:print(json.dumps(out,indent=1,ensure_ascii=False))
else:
 assert json.loads((d/'native.json').read_bytes())==out
 print('OK native',len(rows),'continuous solves',len(ev),'checkpoints',last['phase'],'closed',out['closed'])


~~~

## seal.py

~~~python
# file: seal.py
"""Export only captured telemetry from one offline session. No game files, profile, or saved data."""
import hashlib, json, gzip, shutil, sys, re, zipfile, io, collections
from pathlib import Path
from datetime import datetime
assert __debug__
out,tgt,pack,selector=Path(sys.argv[1]),Path(sys.argv[2]),Path(sys.argv[3]),sys.argv[4]
sha=lambda b:hashlib.sha256(b).hexdigest()
def write(f,s):
 if isinstance(s,str):s=s.encode()
 (tgt/f).write_bytes(s)
def dump(f,a):
 write(f,json.dumps(a,ensure_ascii=False,indent=1)+'\n')
for f in (out/'frames.jsonl',out/'touch.jsonl',out/'proof.jsonl',out/'commands.jsonl'):
 assert f.is_file() and not f.is_symlink()
def lines(k):
 return (out/(k+'.jsonl')).read_bytes().splitlines(keepends=True)
proof=lines('proof')
if selector=='done':
 assert json.loads(proof[-1])['event']=='done'
elif selector=='interrupted':
 assert json.loads(proof[-1])['event']!='done'
else:
 tag,count=selector.split('@')
 i=[i for i,x in enumerate(proof) if json.loads(x).get('tag')==tag][int(count)-1]
 proof=proof[:i+1]
cut=json.loads(proof[-1])
frames=lines('frames')[:cut['samples']]
assert sha(b''.join(frames))==cut['hash']
assert json.loads(frames[-1])['n']==cut['n']
touch=lines('touch')
if selector=='done':
 assert json.loads(touch[-1])['kind']=='done'
elif selector=='interrupted':
 assert not any(json.loads(r)['kind']=='done' for r in touch)
 frames=lines('frames')
else:
 index=[i for i,x in enumerate(touch) if json.loads(x).get('tag')==tag][int(count)-1]
 touch=touch[:index+1]
 assert json.loads(touch[-1])['n']==cut['observed']
ops=[json.loads(r) for r in touch if json.loads(r)['kind']=='op']
commands=lines('commands')[:ops[-1]['line']]
# Exact pre-cut input batches. Some may contain a tail never run after a halt.
def sanitize(parts):
 for line in parts:
  assert line.endswith(b'\n')
  if re.search(rb'(?i)(?:/(?:workspac[e]|hom[e]|tm[p])/|[A-Za-z]:\\|libfile_|https?://|[Gg]ithub_pat_|bearer |password|token"|secret"|cookie"|localStorage|sessionStorage|-----BEGIN)',line):
   raise AssertionError('check captured fields')
  json.loads(line)
def chunks(key,parts,n):
 sanitize(parts)
 for a in range(0,len(parts),n):
  name=f'{key}-{a//n+1:03}.jsonl.gz'
  body=b''.join(parts[a:a+n])
  data=gzip.compress(body,compresslevel=8,mtime=0)
  assert len(data)<425000,(name,len(data))
  p=tgt/name
  if p.exists():
   prev=gzip.decompress(p.read_bytes())
   assert body.startswith(prev),(key,a)
   if body==prev:continue
  write(name,data)
chunks('frames',frames,1500)
chunks('touch',touch,450)
for key,parts in [('proof',proof),('commands',commands)]:
 sanitize(parts);p=tgt/(key+'.jsonl');raw=b''.join(parts)
 assert not p.exists() or raw.startswith(p.read_bytes())
 write(p.name,raw)
blob=pack.read_bytes()
assert sha(blob)=='57ea5f16fb6283ec742c7835789a96ab4fd03ee663e4c52723421d16511c5ec4'
with zipfile.ZipFile(io.BytesIO(blob)) as z:
 files=[k for k in z.namelist() if not k.endswith('/')]
 assert z.testzip()==None and len(files)==len(set(files))==127
 def manifest(d):
  r=[]
  for f in files:
   name=f.split('/',1)[-1]
   if not name.startswith(d+'/'):continue
   b=z.read(f)
   r.append({'name':name[len(d)+1:],'bytes':len(b),'sha256':sha(b)})
  r.sort(key=lambda x:x['name'])
  return [len(r),sha(json.dumps(r,ensure_ascii=False,separators=(',',':')).encode())]
 web=manifest('web');runtime=manifest('runtime')
 launch=sha(z.read(next(f for f in files if f.split('/',1)[-1]=='play.mjs')))
 assert web==[101,'c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06']
 assert runtime==[17,'a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99']
 assert launch=='647b797d0bbc33dfe15cd4480c93fc97de7715c207150233fbe2c34b4179c749'
dump('source.json',dict(candidate='63de75b59f15aaf1cebbc80daa60313360e010ab',priorEvidence='f48d1be6aec6ed7c4dcc84283d63269b670fc4a6',zipBytes=len(blob),zipSha256=sha(blob),members=len(files),web=web,runtime=runtime,launcher=launch))
print('Exported:',selector,len(frames),len(touch),len(proof),len(commands),cut)



~~~

## export.py

~~~python
# file: export.py
"""Seal one complete prefix of a running native session. Include no game bytes or storage values."""
from pathlib import Path
import json,gzip,sys,hashlib,re
if not __debug__:raise ValueError('assertions required')
src,d,limit=Path(sys.argv[1]),Path(sys.argv[2]),sys.argv[3]
def lines(k):
 p=src/(k+'.jsonl')
 assert p.is_file() and not p.is_symlink()
 with p.open('rb') as f:
  for b in f:
   if not b.endswith(b'\n'):break
   yield b
def clean(s):
 assert not re.search(rb'(?i)(?:/(?:workspac[e]|hom[e]|tm[p])/|[A-Za-z]:\\|libfile_|https?://|[Gg]ithub_pat_|bearer |password|token"|secret"|cookie"|localStorage|sessionStorage|-----BEGIN)',s)
def emit(name,data,z=False):
 p=d/name
 clean(data)
 if p.exists():
  old=gzip.decompress(p.read_bytes()) if z else p.read_bytes()
  assert data.startswith(old),name
  if data==old:return
 data=gzip.compress(data,compresslevel=8,mtime=0) if z else data
 assert len(data)<480000,(name,len(data))
 p.write_bytes(data)
def shards(k,it,count):
 group=[];idx=1
 for b in it:
  group.append(b)
  if len(group)==count:
   emit(f'{k}-{idx:03}.jsonl.gz',b''.join(group),True)
   group=[];idx+=1
 if group:emit(f'{k}-{idx:03}.jsonl.gz',b''.join(group),True)
events=list(lines('events'))
if limit!='complete':
 i=int(limit)
 events=[b for b in events if json.loads(b)['n']<=i]
else:
 info=json.loads((src/'complete.local.json').read_bytes())
 assert info['live'] and info['fresh']
 kept={k:info[k] for k in ('spawn','fresh','colliders','source','controls','trace','batches','live','n','solves','peer','keys','body','notes','saves','buffers')}
 emit('complete.json',json.dumps(kept,indent=1).encode()+b'\n')
end=json.loads(events[-1]);m=end['n']
dig=hashlib.sha256()
def stepSeq():
 for i,b in enumerate(lines('steps'),1):
  if i>m:break
  assert json.loads(b)['n']==i
  dig.update(b)
  yield b
shards('steps',stepSeq(),3000)
assert dig.hexdigest()==end['hash']
emit('events.jsonl',b''.join(events))
emit('actions.jsonl',b''.join(lines('actions')))
emit('keys.jsonl',b''.join(b for b in lines('keys') if json.loads(b)[0]<=m))
shards('stick',(b for b in lines('stick') if json.loads(b)[0]<=m),2800)
print('PREFIX',m,end['event'],end['label'],dig.hexdigest())


~~~

## prepare.py

~~~python
# file: prepare.py
"""Construct a CPU-only adapter from the pinned offline Four host. No writes to the input game tree."""
from pathlib import Path
import os,sys,json,re,subprocess,hashlib
if not __debug__:raise ValueError('Assertions required')
D=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
def digest(root):
 paths=sorted((f.relative_to(root).as_posix(),f) for k in root.iterdir() if k.name!='node_modules' for f in ([k] if k.is_file() else k.rglob('*')) if f.is_file())
 assert len(paths)==857 and all(not p.is_symlink() for k,p in paths)
 h=hashlib.sha256()
 for k,p in paths:h.update(k.encode()+b'\0'+p.read_bytes()+b'\0')
 return h.hexdigest()
def replace(s,a,b):
 assert s.count(a)==1,a[:75]
 return s.replace(a,b,1)
def section(s,a,b):
 i=s.index(a);return s[i:s.index(b,i+len(a))]
def make(root,observed,inputs,launcher,dest,actions):
 src='701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae'
 web=launcher/'web'
 assert src==digest(root)
 assert sha((launcher/'play.mjs').read_bytes())=='647b797d0bbc33dfe15cd4480c93fc97de7715c207150233fbe2c34b4179c749'
 assert subprocess.check_output(['node','play.mjs','--verify'],cwd=launcher,text=True).strip()=='OK 101 c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06'
 flags=json.loads(observed.read_bytes())['effective']
 assert len(flags)==57 and sha(json.dumps(flags,sort_keys=True,separators=(',',':')).encode())=='ce58fb639873a53c7ebdc5670906234263a0ed8d9cb401a3faecfc830c25f7a8'
 assert flags['VITE_WS_PRIVATE_P0_TIDE_127K']=='1' and flags['VITE_WS_PRIVATE_P0_RAIL_127']=='1'
 base=dict(disk=str(inputs/'field-habitat-v1/districts.json'),flora=str(inputs/'flora.json'),web=str(web))
 assert sha(Path(base['disk']).read_bytes())=='5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4'
 assert sha(Path(base['flora']).read_bytes())=='6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c'
 script=(root/'tools/m04-a/native-host.mjs').read_text()
 assert sha(script.encode())=='c77807c23b4cbe4eea52cc1a68457a2257d3606e7d0890c7d229a9a5f0b41b13'
 script=replace(script,'import {verify,pins,buildEnv} from "./pins.mjs";','')
 block=script[script.index('const flags={'):script.index('function browserAdapter')]
 script=replace(script,block,'const flags='+json.dumps(flags)+';\n')
 script=replace(script,'const base=verify(recovery,atlas)','const base='+json.dumps(base))
 script=replace(script,'"import.meta.env.VITE_"+k','"import.meta.env."+k')
 script=replace(script,'cacheDir:resolve(".m04-a-cache")','cacheDir:join(process.argv[2],"cache"),envFile:false')
 script=replace(script,'class UI extends EventTarget{','''const nodes=[];
 class UI extends EventTarget{
   constructor(){super();nodes.push(this)}
   get parentElement(){return this.parent}
   get isConnected(){return true}
   getBoundingClientRect(){return {width:844,height:390,left:0,top:0}}
   get parts(){return this.children}
   capture=new Set()
   setPointerCapture(id){this.capture.add(id)} releasePointerCapture(id){this.capture.delete(id)} hasPointerCapture(id){return this.capture.has(id)}
 ''')
 script=replace(script,'child.parent=this;','child.parent=this;const id=k.match(/data-m02="([^"]+)"/);if(id)child.dataset.m02=id[1];')
 script=replace(script,'append(...c){this.children.push(...c)}','append(...c){for(const b of c)if(b instanceof UI)b.parent=this;this.children.push(...c)}')
 script=replace(script,'getElementById(k){return this.querySelector(k);}','getElementById(k){return nodes.find(n=>n.id===k)??this.querySelector(k);}')
 script=replace(script,'globalThis.matchMedia=', 'globalThis.HTMLElement=UI;globalThis.HTMLButtonElement=UI;globalThis.innerWidth=844;globalThis.innerHeight=390;globalThis.matchMedia=')
 script=replace(script,'globalThis.self=globalThis;', 'globalThis.window.matchMedia=globalThis.matchMedia;globalThis.window.document=globalThis.document;globalThis.self=globalThis;')
 script=replace(script,'const zone=(await mod("valley")).valley(scene,phys,house,far,collection);','')
 script=replace(script,'    if(tour&&book.data.visits','    const zone=(await mod("valley")).valley(scene,phys,house,far,collection,book.data.position);\n    if(tour&&book.data.visits')
 script=replace(script,'sky.quality(0)','sky.quality(2)')
 script=replace(script,'terrain(0)','terrain(2)')
 script=replace(script,'paintWorld(scene,new T.Texture(),collection,0);','''paintWorld(scene,new T.Texture(),collection,2);
    const {compileRelief}=await studio("m04b-relief")
    const {sites}=compileRelief(JSON.parse(read("studio/examples/m04b-lamina.json")),JSON.parse(read(disk)))
    assert.equal(createHash("sha256").update(JSON.stringify(sites)).digest("hex"),"17089d61919e401b4993d8bb7e2f5fe218099f75073603283bc1b203c2258352")
    ;(await mod("cartography/m04b-lamina.local")).mountRelief(scene,sites)
    ;(await mod("cartography/m04-a-surface")).mountHabitat(scene,collection,JSON.parse(read("checks/m04-a/receipts/pair/habitat.plan.json")))
 ''')
 script=replace(script,'const handle=await rail.openM02WorldRail({scene,phys,canvas,game,hero,save(){},','''let controls,notify=()=>{}
    const messages=[]
    let saves=0
    const handle=await rail.openM02WorldRail({scene,phys,canvas,game,hero,save(){saves++},dryGroundWorld:world,coachLook:()=>controls?.read().yaw??0,
      tideFoot:()=>controls?.tideFoot()??"move",''')
 script=replace(script,'    const forge=JSON.parse','''    const m04d=(await mod("preview/m04-d/ridge")).mountRidge({scene,collection,height:land.height,world,toast(){},
       clearance:(o,d,l)=>lod.clearance(o,d,phys.ray(o,d,l))},{visual:true,discovery:true},canvas.dataset)
    const m04tour=(await mod("preview/m04-tour/tea")).makeTour(()=>world.layer(game.p),canvas.dataset,{
       ridge:()=>m04d.visit?.snapshot().phase??"idle",star:()=>!!m04d.base.session?.snapshot().collected.length},()=>{},()=>false,m04d.visual,collection)
    const forge=JSON.parse''')
 script=replace(script,'    (await mod("cartography/m02-forge-cold-cohort.local")).armColdForge(phys,canvas);','''    controls=makeControls({game,rail:handle,world,school,m04tour,m04d,phys,controls:await mod("controls")})
    const beforeArm=phys.world.colliders.len()

    ;(await mod("world/sealed-cells")).armSealedCells(phys,canvas)
 ''')
 script=replace(script,'return await run({...context,scene','return await run({...context,beforeArm,io:controls,m04d,m04tour,messages,nSaved:()=>saves,onMessage:fn=>{notify=fn},scene')
 script=replace(script,'if(tour&&seed)await seed(localStorage,saveModule);','assert(tour&&!seed&&localStorage.length===0&&sessionStorage.length===0);')
 script=replace(script,section(script,'      if(book.data.position){','      copy.confirm('),'      assert(!book.data.position,"fresh start required");\n')
 script=replace(script,'clearFootInput(){if(tour)game.resetFootActions()}','clearFootInput(){controls?.releaseControls();game.resetFootActions()}')
 script=replace(script,'dryRail:()=>true,toast(){}','dryRail:()=>true,toast:t=>notify(t)')
 script=replace(script,'},()=>{},()=>false,m04d.visual,collection)','},t=>notify(t),()=>false,m04d.visual,collection)')
 main=(root/'src/main.ts').read_text()
 build=(root/'tools/m04-69.mjs').read_text()
 assert sha(main.encode())=='95f0230173cc990f558b3af24f7fdd143d7f13860d090be018577afee9b47d89'
 assert sha(build.encode())=='4cba592dfb6ba14e076c2403d1e59ba3df5ef3128e945e6b1c6a140aab3eea13'
 expr=re.findall(r"^ *'  readTideFoot=\(\)=>([^\n]+);'\);$",build,re.M)
 assert len(expr)==1
 # Verbatim main keyboard, joystick, input shaping and simulation sections.
 parts=[section(main,a,b) for a,b in [
 ('  let keys = new Set','  const free = new V'),
 ('  const commands: Record','  const swordMode='),
 ('  function releaseControls()','  onblur = releaseControls'),
 ('  let stick = el("stick");','    if (zone.opened && record(')]]
 parts[-1]=replace(parts[-1],'    world.tick(p);','''    world.tick(p);
    const safe=!transported&&!rail?.busy()&&phys.grounded&&!game.air&&!game.climb&&!game.glide&&!game.fly&&!game.swim
    m04d.step(p,safe)
    if(m04tour.active())m04tour.step(p,safe,yaw,!!rail?.busy())
 ''')
 controls=(D/'bindings.ts').read_text().replace('// CONTROLS', '\n'.join(parts)+'  }\n').replace('/* CONDITION */',expr[0])
 assert '/* CONDITION */' not in controls
 script+='\n'+(D/'native.mjs').read_text()+'\n'
 assert not any(x in script for x in ('game.warp(','world.restore(','game.p.set(','game.p.copy(','setTranslation(','setNextKinematic','setEnabled(','__inject','shaft.request(','setVelocity(','control.command('))
 dest.mkdir(mode=0o700);(dest/'node_modules').symlink_to(root/'node_modules')
 (dest/'bindings.ts').write_text(controls)
 (dest/'host.mjs').write_text(script)
 (dest/'actions.jsonl').write_bytes(actions.read_bytes())
 env=dict(HOME=str(dest),LANG='C.UTF-8',NODE_ENV='production',PATH=os.environ['PATH'],GOMAXPROCS='1',UV_THREADPOOL_SIZE='1',RAYON_NUM_THREADS='1',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1')
 subprocess.run(['node','--check',dest/'host.mjs'],cwd=root,env=env,check=True)
 print('Verified Four, 857 source files, 57 flags, original 101 Web files',flush=True)
 result=subprocess.run(['node','--v8-pool-size=1',dest/'host.mjs',dest],cwd=root,env=env)
 assert digest(root)==src
 result.check_returncode()
if __name__=='__main__':make(*(Path(x).resolve() for x in sys.argv[1:]))


~~~

## bindings.ts

~~~ts
# file: bindings.ts
export default function bind({game,rail,world,school,m04tour,m04d,phys,controls,T}) {
 const {StandardPad,gain,followHeading}=controls
 const {sin,cos}=Math,V=T.Vector3,clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
 const el=(k:string)=>document.getElementById(k)
 const p=game.p,quality=2,dialog={open:false},start=()=>{},androidPreviewScope=false
 const pointers=new Map()
 let yaw=0,pitch=.115,lens=false,onkeydown,onkeyup
 const stickNode=el("stick")
 stickNode.firstChild=stickNode.firstElementChild=document.createElement("div")
 // CONTROLS
 const tideFoot=()=>/* CONDITION */
 return {
  simulate,releaseControls,tideFoot,
  key(code,pressed){(pressed?onkeydown:onkeyup)({code,repeat:false,preventDefault(){}})},
  stick(x,y,type) {
   const r=stick.getBoundingClientRect()
   const evt={type,pointerId:3,button:0,isPrimary:true,pointerType:"touch",
    clientX:r.left+r.width*(.5+.355*x),clientY:r.top+r.height*(.5-.355*y)}
   stick["on"+type](evt)
   if(type==="pointerup"||type==="pointercancel")stick.releasePointerCapture(evt.pointerId)
  },
  read:()=>({keys:Array.from(keys),stickX,stickY,yaw,stickId})
 }
}


~~~

## native.mjs

~~~js
# file: native.mjs

import {createHash} from 'node:crypto'
import {writeFileSync as write,appendFileSync as append} from 'node:fs'
import ts from 'typescript'
const dir=resolve(process.argv[2]),local=k=>join(dir,k),here=k=>read(local(k),'utf8')
const flush=(f,obj)=>write(local(f),JSON.stringify(obj)+'\n')
const sha=b=>createHash('sha256').update(b).digest('hex')
const code=ts.transpileModule(here('bindings.ts'),{reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}})
assert.equal(code.diagnostics?.length??0,0)
write(local('bindings.mjs'),code.outputText)
const {default:bind}=await import('./bindings.mjs')
const makeControls=ctx=>bind({...ctx,T})
const run=async({canvas,game,phys,world,handle:rail,hero,io,m04tour:guide,waters,zone,shaft,onMessage,nSaved,beforeArm,book})=>{
 const w=phys.world,d=canvas.dataset,V=T.Vector3
 const j=k=>JSON.parse(d[k]??'null')
 const high={id:'m02.silver-ridge.a',platform:{center:[-94.56,29.068896,-194.12]}}
 const low={id:'m02.tide-ledge.b'}
 const trip={spawn:game.p.toArray(),fresh:!book.data.position,colliders:beforeArm,source:'701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae',controls:sha(here('bindings.ts'))}
 assert(trip.fresh&&Math.hypot(game.p.x,game.p.z-115)<.02)
 const report={ticks:0},inputs=[],pendingInput=[],messages=[]
 onMessage(t=>messages.push([report.ticks,t]))
 const widget=()=>nodes.find(b=>b.id==='m02-rail-controls'&&!b.hidden)
 const control=k=>nodes.find(b=>b.parent===widget()&&b.dataset?.m02===k)
 const trains=()=>j('m02DualTrains'),car=()=>trains()[2],role=()=>d.m02DualActive==='m02.ridge-tide'
 const status=()=>j('m02UnifiedYard'),tide=()=>j('m02TideCall'),lift=()=>j('m02LiftRide'),points=()=>j('m02TideSwitch')
 const pack=x=>x/Number.MIN_VALUE,v3=p=>[p.x,p.y,p.z]
 let shell72=null,snap121,worldSteps=0,firstPeer
 const key72=(key,down)=>{
   io.key(key,down)
   inputs.push([report.ticks,key,down]);append(local('keys.jsonl'),JSON.stringify(inputs.at(-1))+'\n')
 }
 const saveRaw=()=>flush('progress.local.json',{n:report.ticks,inputs:inputs.length,notes:messages.length,source:trip.source})
 const common72=()=>{
  const r=status(),a=canvas.__p0SealedRead(),g=canvas.__p0Guard53(),n=report.ticks
  const peers=sha(JSON.stringify([trains().slice(0,2),r.mine,r.passenger]));firstPeer??=peers
  assert(a.steps===n&&worldSteps===n&&a.total===7784&&g.owned===7784&&g.vehicles===5&&g.lifts===2&&!a.fallback&&!g.fallbacks)
  assert(a.active===106+a.wokenHandles-a.retiredHandles&&a.buffers.length===2&&a.buffers.every(Boolean))
  assert(r.receiver.closed&&r.receiver.bufferEnabled&&r.receiver.bufferSolid&&!r.receiver.authority&&!r.routeGrant&&!r.receiver.donorMounted&&firstPeer===peers)
  if(role()){
   const t=tide()
   if(!shell72)console.log('FIRST VEHICLE',JSON.stringify(t),shaft.id)
   assert(t.live&&!t.fault&&t.id==='m02.ridge-tide.loaded'&&car()[0]==='m02.ridge-tide',JSON.stringify(t))
   shell72??=w.getCollider(t.body*Number.MIN_VALUE)
   assert(shell72&&pack(shell72.handle)===t.body&&shell72===w.getCollider(shell72.handle),JSON.stringify([t.body,shell72&&pack(shell72.handle)]))
  }
  if(shell72)assert(shell72.isValid()&&shell72.isEnabled()&&!shell72.isSensor())
  return [n]
 }
 const tick=(count=1)=>{
   for(let i=0;i<count;i++){
     const step=1/60,n=++report.ticks
     io.simulate(step);worldSteps++
     hero.root.position.copy(game.p);hero.root.rotation.y=game.yaw;phys.draw(0)
     rail.restoreHero()
     hero.update(step,n*step,game.anim,Math.hypot(game.v.x,game.v.z),phys,!game.air,game.traversalAnim,game.motion,0)
     rail.draw(0);rail.updateUI();zone.tick(n*step,step)
     snap121()
   }
 }
 const finish72=()=>{
   flush('complete.local.json',{...trip,n:report.ticks,solves:worldSteps,peer:firstPeer,keys:inputs.length,body:shell72&&pack(shell72.handle),notes:messages.length,saves:nSaved(),buffers:canvas.__p0SealedRead().buffers})
   console.log('END',report.ticks,trip.trace)
 }
 rail.updateUI()
 console.log('FRESH',trip.spawn,trip.fresh,trip.colliders,d.m02DualActive,car(),Object.keys(shaft))
// Input-only driver, in the same world until both trips finish. Unavailable inputs stop the current batch.
assert.equal(world.layer(game.p),'L0')
let userStop75=false,last76,phase76='start',outcome76='running',ptr76=4,hand76=null
const stationary76=()=>phys.grounded&&!game.air&&!rail.busy()&&phys.capsule.isEnabled()
const gap76=()=>game.p.distanceTo(new V(...high.platform.center))
const ore76=phys.carriers.find(c=>c.line?.id==='ore-lift')
const identity76=[w,game,phys,rail,hero,io,phys.capsule]
const again76=()=>[w,game,phys,rail,hero,io,phys.capsule].every((x,i)=>x===identity76[i])
const picker76=()=>widget()?.parts?.find(x=>x.dataset?.m02Picker==='true')
const action76=k=>k==='main'?widget()?.parts?.find(x=>x.dataset.m02Shaft==='main'):
 k==='low'?picker76()?.parts?.find(x=>x.dataset.m02Destination===low.id):control(k)
const offered76=k=>{
 const b=action76(k)
 return !!(role()&&!widget()?.hidden&&b&&!b.disabled&&!b.hidden&&typeof b.onclick==='function'&&(k!=='low'||!picker76().hidden))
}
const read76=()=>{
 const n=report.ticks,r=role(),t=r?tide():null,l=r?lift():null,z=r?points():null,body=shell72,s=canvas.__p0SolverRead(),a=canvas.__p0SealedRead()
 const state=guide.snapshot(),u=io.read(),foot=io.tideFoot(guide)
 const b=r?control('call'):null,view=r?widget().querySelector('output'):null
 const y=status()
 return {n,phase:phase76,p:game.p.toArray(),vFoot:Math.hypot(game.v.x,game.v.z),ground:phys.grounded,air:game.air,wall:!!phys.wall,
  wet:!!waters.sample(game.p,game.time),cap:phys.capsule.isEnabled(),layer:rail.liveLayer?.()??world.layer(game.p),hp:game.health,
  busy:rail.busy(),mounted:rail.mounted(),calling:rail.calling(),r,nav:state.leg??'',i:state.index,cue:guide.hint(game.p,u.yaw)??'',foot,
  keys:u.keys,stick:[u.stickX,u.stickY],gap:gap76(),call:offered76('call'),stop:offered76('stop-tide'),board:offered76('board'),
  button:b&&!b.hidden?b.textContent:'',hint:b&&!b.hidden?view?.textContent:'',station:r?d.m02Station:'',riding:r?d.m02RidePhase:'',
  arm:t?.arm,reason:t?.reason,gear:t?.direction,fault:t?.fault,block:t?.block,age:t?.age,grant:l?.emptyGrant,
  s:car()[1],v:car()[2],body:body&&v3(body.translation()),shell:body&&pack(body.handle),parent:body&&pack(body.parent().handle),
  side:l?.side,dy:l?.dy,level:l?.y,lift:l?.phase,brake:l?.brake,owner:l?.owner,rider:l?.rider,fit:l?.deckFit,
  gate:l?.gate,pins:l?.pins,permit:l?.permit,ports:l?.ports,ready:l?.ready,lock:z?.real?.locked,seated:z?.real?.seated,
  proved:z?.real?.proved,moving:z?.real?.moving,selected:z?.selected,occupied:z?.real?.occupied,pending:z?.pending,
  load:car()[0],peer:sha(JSON.stringify([trains().slice(0,2),y?.mine,y?.passenger])).slice(0,16),
  target:r?d.m02Target:'',mode:r?d.m02StopMode:'',receiver:y&&[y.receiver.closed,y.receiver.bufferEnabled,y.receiver.bufferSolid,!y.routeGrant,!y.receiver.authority],
  ore:!!ore76?.moving,support:!!ore76&&phys.support===ore76,solve:s.steps,restore:s.restored,bypass:s.bypass,
  active:a.active,wake:a.wokenHandles,retire:a.retiredHandles,buffers:a.buffers.map(Number),saves:nSaved(),guideActive:guide.active(),flight:game.fly,glide:game.glide,anim:game.anim,
   line:t?.id,travel:t?.travel,rack:l?.custody,aligned:l?.align,moveSteps:l?.movingSteps,live:t?.live,
   identity:again76(),donor:y.receiver.donorMounted,guard:[canvas.__p0Guard53().vehicles,canvas.__p0Guard53().lifts],telemetry:!!r&&t?.body===pack(body?.handle)}
}
const latch76=createHash('sha256')
let lastRef76=null
const event76=(event,label,note=null)=>{
 const r=read76(),rec={event,label,n:r.n,p:r.p,s:r.s,v:r.v,gear:r.gear,button:r.button,call:r.call,stop:r.stop,board:r.board,foot:r.foot,
    overlay:r.nav,leg:r.i,goal:r.target,ride:r.riding,lift:r.lift,lock:r.lock,hash:latch76.copy().digest('hex'),note}
 append(local('events.jsonl'),JSON.stringify(rec)+'\n',{flush:true})
 console.log('event',event,label,r.n,r.p.map(v=>+v.toFixed(3)),r.s.toFixed(4),r.gear,r.button,r.foot,r.i,r.lock,r.lift,note??'')
}
const live76=()=>{
 const info=read76()
 flush('current.local.json',{...info,inputs:inputs.slice(-6),messages:messages.slice(-4),status:outcome76})
}
snap121=()=>{
 const [n]=common72(),r=read76()
 assert(again76()&&r.solve===n&&r.restore===n&&r.bypass===0)
 if(r.calling)assert(!r.busy&&!r.mounted&&!r.board&&r.cap)
 if(r.mounted)assert(!r.cap&&!r.calling&&!r.board)
 if(r.r&&r.occupied)assert(r.lock==='west'&&r.seated==='west'&&r.proved&&!r.moving&&!r.pending)
 if(r.r&&Math.abs(r.dy)>1e-9){
  assert(r.owner===shaft.id&&!r.gate.some(Boolean)&&!r.pins.some(Boolean)&&!r.permit&&r.fit&&r.v===0)
  if(r.dy<0)assert(r.mounted&&r.rider&&r.brake==='brake')
  else assert(!r.mounted&&r.calling&&!r.rider)
 }
 if(r.r&&r.call)assert(r.foot==='ready'&&!r.calling&&r.nav!=='home'&&r.ground&&!r.air&&!r.busy)
 if(r.r&&r.lift==='fault')throw Error('physical shaft fault')
 const raw=JSON.stringify(r)+'\n';append(local('steps.jsonl'),raw);latch76.update(raw)
 if(n%300===0){live76();console.log('step',n,phase76,r.s.toFixed(4),r.v.toFixed(4),r.lift,r.side,r.level)}
 if(n%1200===0){event76('prefix',phase76);saveRaw()}
 last76=r

}
const reach76=(pred,budget)=>{
 for(let i=0;i<=budget;i++){if(pred())return true;if(i<budget)tick()}
 return false
}
const until76=k=>{
 const stop=x=>car()[2]===0&&Math.abs(car()[1]-x)<.00001
 const lock=side=>points()?.real.locked===side&&points().real.seated===side&&!points().real.moving&&points().real.proved
 switch(k){
 case 'high':return offered76('board')&&d.m02Station===high.id&&!rail.calling()&&car()[2]===0&&lift()?.side==='high'&&lock('west')
 case 'seated':return rail.mounted()&&lift()?.rider&&d.m02Station===high.id
 case 'deck':return stop(shaft.deck)
 case 'ready':return stop(shaft.deck)&&lift()?.ready&&lift().brake==='brake'&&lift().side==='high'&&lift().deckFit&&lift().rider&&offered76('lift')
 case 'down':return lift()?.dy<0&&lift().phase==='transfer'&&lift().rider
 case 'dock':return lift()?.phase==='dock'&&lift().side==='low'&&lift().permit&&lift().pins[0]&&lift().gate[0]&&lift().align[0]&&stop(shaft.deck)
 case 'signal':return stop(shaft.signal)&&!points()?.real.occupied
 case 'main':return stop(shaft.signal)&&lock('main')
 case 'target':return d.m02Target===low.id&&d.m02StopMode==='MANUAL'
 case 'low':return stop(shaft.home)&&d.m02Station===low.id&&lock('main')&&!d.m02Target
 case 'out':return stationary76()&&offered76('board')&&d.m02Station===low.id&&stop(shaft.home)
 case 'aligned':return offered76('call')&&!rail.calling()&&tide().direction===1
 default:throw Error('unknown input target '+k)
 }
}
const press76=(id,down)=>{
 assert(['KeyW','KeyA','KeyS','KeyD','KeyF','ShiftLeft','KeyR','Space'].includes(id))
 key72(id,down)
}
const aim76=(x,z,type)=>{
 io.stick(x,-z,type)
 append(local('stick.jsonl'),JSON.stringify([report.ticks,x,-z,type,io.read().stickX,io.read().stickY])+'\n')
}
const move76=(x,z,run=false,tol=.17,limit=800)=>{
 if(rail.busy()||rail.calling()||!Number.isFinite(x+z)||tol<.04||limit>1500)return false
 const distance=()=>Math.hypot(x-game.p.x,z-game.p.z)
 let held=false,fast=false,count=0,last=0,best=distance()
 while(distance()>tol){
  if(count>=limit||count-last>=26)break
  const len=distance(),sprint=!!run&&len>1.65
  if(sprint!==fast){press76('ShiftLeft',sprint);fast=sprint}
  const amp=Math.min(phys.wall?.4:1,Math.max(.4,len*1.45))
  aim76((x-game.p.x)*amp/len,(z-game.p.z)*amp/len,held?'pointermove':'pointerdown')
  held=true;tick();count++
  if(phys.wall)break
  if(distance()<best-.06){best=distance();last=count}
 }
 if(held)aim76(0,0,'pointerup')
 if(fast)press76('ShiftLeft',false)
 tick(12)
 return stationary76()&&distance()<=tol+.20
}
const do76=cmd=>{
 const [op,k,...args]=cmd
 if(op==='wait'){assert(Number.isInteger(k)&&k<=300&&k>0);tick(k);return true}
 if(op==='until')return reach76(()=>until76(k),args[0])
 if(op==='reverse'){
   if(!rail.mounted())return false
   press76('KeyS',true);const ok=reach76(()=>until76(k),args[0]);press76('KeyS',false);return ok
 }
 if(op==='keys'){for(const code of k)press76(code,true);tick(args[0]);for(const code of k)press76(code,false);tick(12);return true}
 if(op==='flight'){
   if(rail.busy()||rail.calling()||!stationary76()||game.wing<.92)return false
   const [x,z]=args
   const distance=()=>Math.hypot(x-game.p.x,z-game.p.z)
   let held=false,key='',descend=false
   press76('KeyR',true);press76('KeyR',false);tick()
   for(let i=0;i<1030&&game.fly&&distance()>3;i++){
     const r=distance(),h=game.p.y
     if(r<Math.max(34,h-21))descend=true
     const c=descend?(h>25?'ShiftLeft':''):(h<53?'Space':'')
     if(c!==key){if(key)press76(key,false);key=c;if(key)press76(key,true)}
     const power=Math.min(1,.26+.072*r)
     aim76(power*(x-game.p.x)/r,power*(z-game.p.z)/r,held?'pointermove':'pointerdown')
     held=true;tick()
   }
   if(held)aim76(0,0,'pointerup')
   if(key)press76(key,false)
   if(game.fly){press76('KeyR',true);press76('KeyR',false)}
   if(!reach76(()=>stationary76()&&!game.fly,980))return false
   tick(20)
   return stationary76()&&distance()<25
 }
 if(op==='walk')return move76(...args)
 if(op==='ore'){
   if(!stationary76()||ore76.moving||!ore76.aboard(game.p)||ore76.station!==0||!world.interact(game.p)?.prompt.includes('→ 银松林站'))return false
   press76('KeyF',true);press76('KeyF',false);tick()
   if(!ore76.moving||ore76.destination!==1)return false
   for(let j=0;j<340&&ore76.moving;j++){
     assert(ore76.supported(game.p)&&ore76.aboard(game.p)&&phys.support===ore76)
     tick()
   }
   tick(12);return ore76.station===1&&stationary76()
 }
 if(op==='nav'||op==='end'){
  if(!stationary76()||rail.calling())return false
  const list=document.createElement('div');let closed=false
  guide.menu(list,game.p,()=>{closed=true})
  const panel=list.parts[0]
  const text=q=>typeof q==='string'?q:[q.textContent??'',...(q.parts??[]).map(text)].join('')
  const matches=(panel.parts??[]).filter(q=>typeof q.onclick==='function'&&text(q).includes(op==='nav'?'松岭南站':'结束指引'))
  if(matches.length!==1||matches[0].disabled||matches[0].hidden)return false
  matches[0].click();assert(closed)
  tick();return guide.active()===(op==='nav')
 }
 if(op==='steer'){
  if(!guide.active())return false
  let held=false
  for(let j=0;j<(k??80)&&guide.active()&&!phys.wall;j++){
    const cue=guide.hint(game.p,io.read().yaw),m=/^([↑↗→↘↓↙←↖]) (.+) · (\d+) m$/.exec(cue)
    if(!m)break
    const dir="↑↗→↘↓↙←↖".indexOf(m[1])*Math.PI/4,amp=Number(m[3])<=1?.52:1
    aim76(Math.sin(dir)*amp,-Math.cos(dir)*amp,held?'pointermove':'pointerdown');held=true
    for(let i=0;i<6&&guide.active()&&!phys.wall;i++)tick()
  }
  if(held)aim76(0,0,'pointerup')
  tick(14)
  return !guide.active()&&stationary76()&&gap76()<.50
 }
 if(op==='click'){
   if(!['call','board','main','low','lift','auto','exit','stop-tide'].includes(k)||!offered76(k))return false
   const b=action76(k)
   event76('action',k,b.textContent??null)
   inputs.push([report.ticks,k]);pendingInput.push(['rail',k])
   if(k==='call'){
    const id=++ptr76
    const event={isPrimary:true,button:0,pointerId:id,detail:1}
    b.onpointerdown(event);b.onclick(event)
    return rail.calling()
   }
   b.click()
   return true
 }
 if(op==='disabled'){
   if(!role()||control('call')?.hidden||!control('call').disabled||rail.calling())return false
   // Disabled native buttons do not issue a click. Try a contact that outlives the disabled state.
   const id=++ptr76
   control('call').onpointerdown({isPrimary:true,button:0,pointerId:id,detail:1})
   hand76=id
   return !rail.calling()
 }
 if(op==='release'){
   if(!hand76||!offered76('call'))return false
   control('call').onclick({isPrimary:true,button:0,pointerId:hand76,detail:1})
   hand76=null;tick()
   return !rail.calling()
 }
 if(op==='finish'){outcome76='complete';return true}
 throw Error('unknown command '+op)
}
assert(ore76)
const stamp76=()=>sha(JSON.stringify([read76(),worldSteps,game.time,latch76.copy().digest('hex'),inputs.length]))
let line76=0
const barrier76=new Int32Array(new SharedArrayBuffer(4))
const start76=Date.now()
while(outcome76!=='complete'){
 const rows=here('actions.jsonl').split('\n')
 if(line76>=rows.length-1){
  const original=stamp76();live76();saveRaw();console.log('AWAIT',line76,report.ticks,original)
  while(line76>=here('actions.jsonl').split('\n').length-1){
   if(Date.now()-start76>21600000)throw Error("idle limit")
   Atomics.wait(barrier76,0,0,480)
  }
  assert.equal(original,stamp76());assert(again76())
  event76('resume',String(line76),original)
  continue
 }
 const batch=JSON.parse(rows[line76++])
 for(const cmd of batch){
  phase76=cmd.slice(0,2).join(':')
  const ok=do76(cmd)
  event76(ok?'done':'not-ready',phase76)
  live76()
  if(!ok||outcome76==='complete')break
 }
}
trip.messages=messages;trip.trace=latch76.digest('hex');trip.batches=line76
trip.live=again76()
finish72()


}
await withHost(null,null,run,'tour')


~~~

## round.mjs

~~~js
# file: round.mjs
// Offline Chromium test of the pinned production pages. No network, production edit, camera writes or game API inputs.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,appendFileSync as add} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import {loadavg} from 'node:os'
const sha=b=>createHash('sha256').update(b).digest('hex'),json=f=>JSON.parse(read(f))
const {WS_OUT:out,CHROMIUM_BIN:chrome}=process.env
const root=process.cwd(),boot=join(root,'play.mjs')
assert.equal(sha(read(boot)),'647b797d0bbc33dfe15cd4480c93fc97de7715c207150233fbe2c34b4179c749')
assert.equal(sha(read(chrome)),'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121')
const game=await import(pathToFileURL(boot)),{chromium}=createRequire(boot)('./runtime/index.js'),launch=chromium.launchPersistentContext
const stock=game.validate()
assert.equal(stock.length,101)
assert.equal(game.expected,'c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06')
import {mkdirSync,mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
const origin=new URL(game.entry).origin,directory=mkdtempSync(join(tmpdir(),'ws-four-round-')),viewport={width:844,height:390}
const mobile={hasTouch:true,isMobile:true,locale:'zh-CN'}
const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
chromium.launchPersistentContext=async function(dir,options){return launch.call(this,dir,{...options,...mobile})}
const {page,ctx,errors,seen,fresh}=await game.openWorld({high:true,test:{directory,browser:chrome,viewport,args}})
chromium.launchPersistentContext=launch
let nav=0,extraPage=0,closed=0,crashes=0
const seq=createHash('sha256')
let samples=0,sampled=-1,lastRow
const listeners=new Set()
const log=(kind,data)=>add(join(out,'touch.jsonl'),JSON.stringify({kind,...data})+'\n')
const stamp=(event,more={})=>{
 const row={event,n:sampled,samples,hash:seq.copy().digest('hex'),nav,extraPage,closed,crashes,...more}
 add(join(out,'proof.jsonl'),JSON.stringify(row)+'\n')
}
page.on('framenavigated',f=>{if(f===page.mainFrame()){nav++;stamp('navigation')}})
page.on('close',()=>closed++)
page.on('crash',()=>crashes++)
ctx.on('page',()=>extraPage++)

try{
 assert(fresh&&page.url()===game.entry)
 const cdp=await ctx.newCDPSession(page), ui=s=>page.locator(s),tour=ui('#wayList details[data-m04-tour="m04-six-walks"]')
 const target=k=>k==='main'?ui('#m02-rail-controls [data-m02-shaft="main"]'):k==='low'?ui('#m02-rail-controls [data-m02-destination="m02.tide-ledge.b"]'):['board','exit','call','stop-tide','lift','auto','forward','back'].includes(k)?ui('#m02-rail-controls [data-m02="'+k+'"]'):k==='east'?tour.locator('button').filter({hasText:'松岭南站'}):k==='summary'?tour.locator('summary'):k==='cancel'?tour.locator('button').filter({hasText:'结束指引'}):ui('#'+k)
 const uiOpts={timeout:180000}
 if(await ui('#adaptive').isChecked()){
   await page.keyboard.press('Escape')
   await ui('dialog[open] #adaptive').waitFor(uiOpts)
   await ui('#adaptive').tap(uiOpts)
   await ui('#close').tap(uiOpts)
   await ui('dialog[open]').waitFor({state:'hidden',...uiOpts})
   console.log('Selected fixed high through settings')
 }
 const meta={manifest:game.expected,check:stock.length,launcher:sha(read(boot)),initial:"new browser profile, no fixture or saved location",entry:page.url()===game.entry,viewport,fresh,version:ctx.browser().version(),offline:await page.evaluate(()=>!navigator.onLine&&!navigator.serviceWorker?.controller)}
 log('meta',meta)
 page.on('console',m=>{if(m.text().startsWith('touch76 ')){log('input',JSON.parse(m.text().slice(8)))}})
 // Passive capture only. No page-side writes to game, storage, scheduler or controller.
 await page.evaluate(()=>{
  for(const ev of ['pointerdown','pointerup','pointercancel','click','keydown','keyup'])document.addEventListener(ev,e=>{
   const c=document.querySelector('#world'),d=c.dataset,b=e.target?.closest?.('button,#stick')??e.target
   console.log('touch76 '+JSON.stringify({ev:e.type,key:e.code,primary:e.isPrimary,detail:e.detail,pointer:e.pointerId,type:e.pointerType,trusted:e.isTrusted,id:b?.id||b?.dataset?.m02||b?.dataset?.m02Shaft||b?.dataset?.m02Destination||b?.tagName,
    disabled:b?.disabled,action:b?.tagName==="BUTTON"?b.textContent?.slice(0,40):undefined,sim:c.__p0SealedRead().steps,x:e.clientX,y:e.clientY,call:JSON.parse(d.m02TideCall??'null')?.calling}))
  },{capture:true,passive:true})
 })
 // Watch real displayed frames in a private closure. Never park a draw or write to the page.
 page.on('console',m=>{if(m.text().startsWith('rail76 ')){
   const r=JSON.parse(m.text().slice(7))
   const line=JSON.stringify(r)+'\n'
   add(join(out,'frames.jsonl'),line)
   seq.update(line);samples++;sampled=r.n;lastRow=r
   for(const wake of listeners)wake(r)
   if(samples%200===0)stamp('prefix')

   if(r.bad&&(samples<4||samples%300<1))console.log('GUARD',r.n,r.bad)
   if(r.n%480<6)console.log('AT',r.n,r.phase,r.s,r.v,r.side,r.level,r.dir,r.btn,r.disabled)
 }})
 await page.evaluate(()=>{
  const c=document.querySelector('#world'),d=c.dataset,j=k=>JSON.parse(d[k]??'null')
  let first,ref=-1,body
  const tick=()=>{
   try{
    const p=c.__p0SealedRead(),g=c.__p0Guard53(),n=p.steps,solver=c.__p0SolverRead()
    if(ref===n){requestAnimationFrame(tick);return}
    const stock=j('m02DualTrains'),w=j('m02UnifiedYard'),active=d.m02DualActive==='m02.ridge-tide'
    const h=c.c03ReadOnly,ctrl=k=>document.querySelector('#m02-rail-controls [data-m02="'+k+'"]')
    const visible=k=>!!ctrl(k)?.getClientRects().length,b=ctrl('call')
    const [,s,v]=stock[2],peer=JSON.stringify([stock.slice(0,2),w.mine,w.passenger]);first??=peer
    const t=active?j('m02TideCall'):null,l=active?j('m02LiftRide'):null,z=active?j('m02TideSwitch'):null
    if(t?.body)body??=t.body
    const cap=d.m02AvatarCollider==='true',phase=active?d.m02RidePhase:'',r=w.receiver
    const hud=document.querySelector('#route')?.textContent,station=d.m02Station,dialog=document.querySelector('dialog')?.open
    const bad=[]
    if(ref>n||solver.bypass||solver.steps!==solver.restored||p.fallback||g.fallbacks||g.vehicles!==5||g.lifts!==2||
        !p.buffers.every(Boolean)||p.buffers.length!==2||g.owned!==7784||p.total!==7784||p.active!==106+p.wokenHandles-p.retiredHandles)bad.push('ledger')
    if(peer!==first||!r.closed||!r.bufferEnabled||!r.bufferSolid||r.authority||w.routeGrant||r.donorMounted)bad.push('yard')
    if(navigator.onLine||document.querySelector('#quality').selectedIndex!==2||document.querySelector('#adaptive').checked)bad.push('settings')
    if(active){
     if(!t?.live||body!==t?.body||t.fault||l?.movingWithPin||l?.phase==='fault')bad.push('rail')
     if(phase==='ride'&&(cap||!h.busy))bad.push('rider')
     if(t?.calling&&(d.m02CanBoard==='true'||!cap||h.busy))bad.push('dispatch')
     if(l&&Math.abs(l.dy)>1e-9&&(l.owner!=='m02.ridge-tide.loaded'||l.pins.some(Boolean)||l.gate.some(Boolean)||l.permit||!l.deckFit||v!==0||
        (l.dy<0&&(phase!=='ride'||!l.rider||l.brake!=='brake'))||(l.dy>0&&(!t?.calling||l.rider))))bad.push('lift')
     if(z?.real.occupied&&(z.real.moving||!z.real.proved||z.real.locked!=='west'||z.real.seated!=='west'))bad.push('points')
     if(!dialog&&visible('call')&&!b.disabled&&hud?.includes('站台中部'))bad.push('overlap')
    }
    const row={n,p:h.p,anim:h.anim,ground:h.grounded,busy:h.busy,phase,cap,active,station,board:visible('board'),
     btn:visible('call')?b.textContent:'',disabled:b?.disabled,stop:visible('stop-tide'),hud,dialog,canBoard:d.m02CanBoard==='true',hint:active?document.querySelector('#m02-rail-controls > output')?.textContent:undefined,
     s,v,travel:t?.travel,fault:t?.fault,dir:t?.direction,arm:t?.arm,reason:t?.reason,body:t?.body,pos:t?.position,call:t?.calling,section:t?.block,
     grant:l?.emptyGrant,lift:l?.phase,side:l?.side,level:l?.y,dy:l?.dy,rider:l?.rider,owner:l?.owner,
     lock:z?.real?.locked,occupied:z?.real?.occupied,proved:z?.real?.proved,seated:z?.real?.seated,switching:z?.real?.moving,selected:z?.selected,pending:z?.pending,
     brake:l?.brake,ready:l?.ready,permit:l?.permit,pins:l?.pins,gate:l?.gate,fit:l?.deckFit,rack:l?.custody,aligned:l?.align,liftSteps:l?.movingSteps,
     target:active?d.m02Target:undefined,stopMode:active?d.m02StopMode:undefined,
     railID:stock[2][0],buffers:p.buffers.map(Number),receiver:[+r.closed,+r.bufferEnabled,+r.bufferSolid,+!r.authority,+!w.routeGrant,+!r.donorMounted],fleet:[g.vehicles,g.lifts],fallback:p.fallback||g.fallbacks||null,
     high:document.querySelector('#quality').selectedIndex===2&&!document.querySelector('#adaptive').checked,
     solve:solver.steps,restore:solver.restored,bypass:solver.bypass,peer:first===peer,count:p.active,live:p.wokenHandles,retired:p.retiredHandles}
    if(bad.length)row.bad=bad
    ref=n;console.log('rail76 '+JSON.stringify(row))
   }catch(e){console.log('rail76 '+JSON.stringify({n:ref,bad:['observer',String(e.message).slice(0,72)]}));return}
   requestAnimationFrame(tick)
  }
  tick()
 })

 const state=async tag=>{
  const a=await page.evaluate(()=>{
   const query=s=>document.querySelector(s),c=query('#world'),d=c.dataset,j=k=>JSON.parse(d[k]??'null'),hero=c.c03ReadOnly,w=j('m02UnifiedYard'),p=c.__p0SealedRead(),g=c.__p0Guard53()
   const ctrl=k=>query('#m02-rail-controls [data-m02="'+k+'"]'),result=b=>b&&({label:b.textContent,visible:!!b.getClientRects().length,disabled:b.disabled})
   const ps=hero.p
   return {n:p.steps,p:ps,anim:hero.anim,actions:[...document.querySelectorAll('#m02-rail-controls button')].filter(x=>x.getClientRects().length).map(a=>[a.dataset.m02||a.dataset.m02Shaft||a.dataset.m02Destination||'',a.textContent,a.disabled]),ground:hero.grounded,busy:hero.busy,role:d.m02DualActive,phase:d.m02RidePhase,
    hud:query('#route')?.textContent,hint:query('#m02-rail-controls > output')?.textContent,dialog:query('dialog')?.open,
    call:result(ctrl('call')),stop:result(ctrl('stop-tide')),board:result(ctrl('board')),stock:j('m02DualTrains'),tide:j('m02TideCall'),lift:j('m02LiftRide'),dismount:j('m02ShaftDismount'),stops:j('m02TideShaft'),points:j('m02TideSwitch'),
    yard:w&&[w.mine,w.passenger,w.receiver?.bufferEnabled,w.receiver?.bufferSolid],fleet:[g.vehicles,g.lifts],fallback:p.fallback||g.fallbacks||null,
    quality:query('#quality')?.selectedIndex,auto:query('#adaptive')?.checked}
  })
  log('state',{tag,...a});stamp('state',{tag,observed:a.n})
  console.log('STATE',tag,a.n,a.p.map(v=>Number(v.toFixed(3))),a.anim,a.dialog,a.hud,a.call?.label,a.call?.disabled,a.hint,a.tide?.calling,a.tide?.fault)
  return a
 }
 const pos=async (k,dx=0,dy=0)=>{
  const readPosition=()=>page.evaluate(([k,dx,dy])=>{
   const scope='#m02-rail-controls ',tour='#wayList details[data-m04-tour="m04-six-walks"] '
   const s=k==='main'?scope+'[data-m02-shaft="main"]':k==='low'?scope+'[data-m02-destination="m02.tide-ledge.b"]':['board','exit','call','stop-tide','lift','auto','forward','back'].includes(k)?scope+'[data-m02="'+k+'"]':k==='east'||k==='cancel'?tour+'button':k==='summary'?tour+'summary':'#'+CSS.escape(k)
   const nodes=Array.from(document.querySelectorAll(s)).filter(el=>k==='east'?el.textContent.includes('松岭南站'):k==='cancel'?el.textContent.includes('结束指引'):true)
   if(nodes.length!==1)return {count:nodes.length}
   const b=nodes[0],r=b.getBoundingClientRect(),x=r.x+r.width*(.5+dx),y=r.y+r.height*(.5+dy),hit=document.elementFromPoint(x,y)
   return {x,y,w:r.width,h:r.height,hit:b===hit||b.contains(hit),top:hit?.id||hit?.tagName,disabled:b.disabled}
  },[k,dx,dy])
  let p=await readPosition()
  if(!p.hit&&p.w&&p.h){
   await target(k).scrollIntoViewIfNeeded({timeout:105000})
   p=await readPosition()
  }
  log('point',{k,...p})
  assert(p.hit&&p.w&&p.h,'hit test '+k+' '+JSON.stringify(p))
  return p
 }
 const pt=async(k,dx=0,dy=0)=>{const {x,y}=await pos(k,dx,dy);return {x,y}}
 const send=(type,touchPoints)=>{
  assert(touchPoints.every(p=>[p.x,p.y,p.id].every(Number.isFinite)),'invalid touch coordinates')
  return cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
 }
 let active=[],idx=0,line=0
 const quick=()=>page.evaluate(()=>{
  const c=document.querySelector('#world'),d=c.dataset,h=c.c03ReadOnly,j=k=>JSON.parse(d[k]??'null')
  const [,s,v]=j('m02DualTrains')[2],l=j('m02LiftRide'),t=j('m02TideCall'),z=j('m02TideSwitch')
  const q=j('m02TideShaft'),b=document.querySelector('#m02-rail-controls [data-m02="call"]')
  return {p:h.p,anim:h.anim,n:c.__p0SealedRead().steps,ground:h.grounded,busy:h.busy,station:d.m02Station,phase:d.m02RidePhase,owner:d.m02DualActive,s,v,l,t,z,
   deck:q?.deck,home:q?.home,signal:q?.signal,grant:l?.emptyGrant,ride:d.m02RidePhase==='ride',cap:d.m02AvatarCollider==='true',canBoard:d.m02CanBoard==='true',
   door:j('m02ShaftDismount'),to:d.m02Target,mode:d.m02StopMode,call:b&&!b.disabled&&!!b.getClientRects().length,text:b?.textContent,hud:document.querySelector('#route')?.textContent,dialog:document.querySelector('dialog')?.open}
 })
 const through=end=>new Promise((ok,fail)=>{
  if(sampled>=end)return ok()
  const expire=setTimeout(()=>{listeners.delete(wake);fail(Error('no observation at '+end))},220000)
  const wake=q=>{if(q.n>=end){clearTimeout(expire);listeners.delete(wake);ok()}}
  listeners.add(wake)
 })
 const advance=async count=>through(sampled+count)
 const low='m02.tide-ledge.b',high='m02.silver-ridge.a'
 const matches=(key,p)=>{
  const {l,z,t,s,v,phase}=p,stop=x=>v===0&&Math.abs(s-x)<1e-5,lock=k=>z?.real?.locked===k&&z.real.seated===k&&z.real.proved&&!z.real.moving
  switch(key){
   case 'boarded-low':return p.ride&&l?.rider&&!p.cap&&p.station===low
   case 'forward':return s>p.home+.17
   case 'park':return p.ride&&p.station===low&&v===0&&t?.direction===-1&&t.arm==='brake'&&stop(p.home)
   case 'out':return phase==='walk'&&p.ground&&!p.busy&&p.cap&&p.canBoard&&p.station===low&&stop(p.home)
   case 'ore':return p.p[1]>8.85&&p.ground
   case 'turn':return p.call&&!t?.calling&&t?.direction===-1&&p.text==='原地换向'
   case 'aligned':return p.call&&!t?.calling&&t?.direction===1&&p.text==='召唤潮汐矿车'
   case 'depart':return t?.calling&&s>1.801&&v>0
   case 'still':return p.ground&&!p.busy
   case 'arrival':return p.canBoard&&!p.busy&&p.cap&&!t?.calling&&v===0&&Math.abs(s-131.1003458)<.05
   case 'high':return p.station===high&&p.canBoard&&!p.busy&&p.cap&&!t?.calling&&v===0&&l?.side==='high'&&lock('west')
   case 'seated':return p.ride&&l?.rider&&!p.cap&&p.station===high
   case 'deck':return stop(p.deck)
   case 'ready':return stop(p.deck)&&l?.ready&&l.brake==='brake'&&l.side==='high'&&l.deckFit&&l.rider
   case 'down':return l?.dy<0&&l.phase==='transfer'&&l.rider
   case 'dock':return l?.phase==='dock'&&l.side==='low'&&l.permit&&l.pins[0]&&l.gate[0]&&l.align[0]&&stop(p.deck)
   case 'signal':return stop(p.signal)&&!z?.real?.occupied
   case 'main':return stop(p.signal)&&lock('main')
   case 'target':return stop(p.signal)&&p.to===low&&p.mode==='MANUAL'
   case 'level':return l?.side==='low'&&l?.phase==='dock'
   case 'low':return stop(p.home)&&p.station===low&&lock('main')&&!p.to
   default:throw Error('invalid goal '+key)
  }
 }
 const wait=async(key,budget=145)=>{
  let q=await quick(),start=q.n
  while(!matches(key,q)){
   if(q.dialog||q.n-start>budget||q.t?.fault||nav||extraPage||crashes||closed)throw Error('observed before '+key+': '+JSON.stringify([q.n,q.p,q.phase,q.station,q.s,q.v,q.l?.phase,q.t?.fault]))
   await advance(Math.min(54,Math.max(2,Math.floor((budget-(q.n-start))/24))))
   q=await quick()
  }
  log('arrive',{key,start,n:q.n,p:q.p,phase:q.phase,s:q.s,v:q.v,dir:q.t?.direction,side:q.l?.side,station:q.station,cap:q.cap,tide:q.t,lift:q.l,points:q.z,dismount:q.door,body:q.t?.body,stopMode:q.mode,target:q.to,deck:q.deck,home:q.home,signal:q.signal});stamp('arrive',{key,observed:q.n})
 }

 
 const fly=async (x,z,alt=54,landing=25,budget=1015)=>{
  const center=await pos('stick'),rect=center
  const start=lastRow;assert(!start.busy&&!start.dialog&&start.ground)
  const dist=q=>Math.hypot(x-q.p[0],z-q.p[2])
  const id=++idx
  let held=false,key='',q=start,best=dist(q),last=q.n,lower=false
  try{
   await page.keyboard.press('r')
   for(;;){
    q=lastRow;const r=dist(q),y=q.p[1]
    if(r<4||q.n-start.n>budget)break
    if(q.busy||q.dialog||q.n-last>180||q.n-start.n>50&&q.ground)throw Error('flight ended at '+JSON.stringify([q.n,q.p,r,q.anim]))
    if(r<best-.12){best=r;last=q.n}
    if(r<Math.max(32,y-landing+4))lower=true
    const change=lower?y>landing?'ShiftLeft':'':y<alt?'Space':''
    if(key!==change){if(key)await page.keyboard.up(key);if(change)await page.keyboard.down(change);key=change}
    const power=.355*Math.min(1,.18+r*.085)
    const aim={x:center.x+rect.w*power*(x-q.p[0])/r,y:center.y+rect.h*power*(z-q.p[2])/r,id}
    if(!held||Math.hypot(aim.x-active[0].x,aim.y-active[0].y)>.5){
     active=[aim];await send(held?'touchMove':'touchStart',active);held=true
    }
    log('wing',{n:q.n,p:q.p,anim:q.anim,r,key,point:active[0]})
    await through(q.n+(r>46?24:r>14?11:5))
   }
  }finally{
   if(held){active=[];await send('touchEnd',[])}
   if(key)await page.keyboard.up(key)
  }
  q=lastRow
  log('flightEnd',{n:q.n,p:q.p,anim:q.anim,ground:q.ground,gap:dist(q)})
  if(!q.ground&&q.n-start.n<1070)await page.keyboard.press('r')
 }

 const walk=async(label,x,z,run=false,tol=.24,limit=850)=>{
  const center=await pos('stick'),rect=center
  const start=lastRow;assert(!start.busy&&!start.dialog&&!start.call)
  const dist=q=>Math.hypot(x-q.p[0],z-q.p[2])
  let held=false,sprint=false,best=dist(start),last=start.n,q=start,pointer=++idx
  try{
   for(;;){
    q=lastRow;const r=dist(q)
    if(r<tol)break
    if(q.busy||q.dialog||q.n-start.n>limit||q.n-last>182)throw Error('blocked at '+label+' '+JSON.stringify([q.n,q.p,r]))
    if(r<best-.035){best=r;last=q.n}
    const fast=run&&r>4.8
    if(fast!==sprint){if(fast)await page.keyboard.down('ShiftLeft');else await page.keyboard.up('ShiftLeft');sprint=fast}
    const radius=.355*Math.min(1.0,.064+Math.max(.089,.51*r))
    const point={x:center.x+rect.w*radius*(x-q.p[0])/r,y:center.y+rect.h*radius*(z-q.p[2])/r,id:pointer}
    if(!held||Math.abs(point.x-active[0].x)>.7||Math.abs(point.y-active[0].y)>.7){
      active=[point]
      await send(held?'touchMove':'touchStart',active);held=true
      log('aim',{label,n:q.n,p:q.p,point,sprint})
    }
    const end=q.n+(r>6.5?15:5)
    await through(end)
   }
  }finally{
   if(held){active=[];await send('touchEnd',[])}
   if(sprint)await page.keyboard.up('ShiftLeft')
  }
  await advance(12)
  const at=lastRow
  log('leg',{label,start:start.n,n:at.n,p:at.p,gap:dist(at),ground:at.ground})
  if(dist(at)>tol+.26||!at.ground)throw Error('check footing '+label+' '+JSON.stringify(at.p))
 }

 const steer=async(x=-94.56,z=-194.12,reach=.31)=>{
  assert(active.length===1)
  const start=lastRow,dist=q=>Math.hypot(x-q.p[0],z-q.p[2])
  assert(start.ground&&!start.busy&&start.disabled&&!start.call&&dist(start)<1.9)
  await page.keyboard.down('ControlLeft')
  const keys=['KeyA','KeyW']
  try{
   await Promise.all(keys.map(k=>page.keyboard.down(k)))
   for(;;){
    const q=lastRow
    if(dist(q)<reach||q.p[2]<z-.14||q.p[0]<x-.17){
     log('midmove',{n:q.n,p:q.p,disabled:q.disabled,hint:q.hint,btn:q.btn})
     break
    }
    if(q.n-start.n>134)throw Error('stopped approaching centre')
    await through(q.n+1)
   }
  }finally{
   await Promise.all(keys.map(k=>page.keyboard.up(k)))
   await page.keyboard.up('ControlLeft')
  }
  await advance(12)
 }
 const command=async ([kind,k,a,b,...extra])=>{
  if(kind==='until')await wait(k,a)
  else if(kind==='fly')await fly(k,a,b,...extra)
  else if(kind==='ride'){
   const point=await pt('back')
   active=[{...point,id:++idx}]
   try{
    await send('touchStart',active)
    await wait(k,a)
   }finally{active=[];await send('touchEnd',[])}
  }
  else if(kind==='controls'){
   const layout=await page.evaluate(()=>Array.from(document.querySelectorAll('button,summary,#stick')).filter(b=>b.getClientRects().length).map(b=>{
    const {x,y,width,height}=b.getBoundingClientRect()
    return [b.id||b.dataset.m02||b.dataset.m02Shaft||b.dataset.m02Destination||b.tagName,b.textContent.trim().slice(0,28),x,y,width,height,b.disabled]
   }))
   log('layout',{layout});console.log('LAYOUT',JSON.stringify(layout))
  }
  else if(kind==='steer')await steer(k,a,b)
  else if(kind==='walk')await walk(k,a,b,...extra)
  else if(kind==='drive'){
   await page.keyboard.down(k)
   try{await wait(a,b)}finally{await page.keyboard.up(k)}
  }
  else if(kind==='tap'){const {x,y}=await pt(k,a,b);await page.touchscreen.tap(x,y)}
  else if(kind==='down'){active.push({...await pt(k,a,b),id:++idx});await send('touchStart',active)}
  else if(kind==='move'){
   assert(active.length===1&&k==='stick')
   active[0]={...await pt(k,a,b),id:active[0].id}
   await send('touchMove',active)
  }
  else if(kind==='up'){active.pop();await send('touchEnd',active)}
  else if(kind==='cancel'){active=[];await send('touchCancel',[])}
  else if(kind==='key')await page.keyboard.press(k)
  else if(kind==='hold')await page.keyboard.down(k)
  else if(kind==='letgo')await page.keyboard.up(k)
  else if(kind==='frames'){
   await advance(k)
  }else if(kind==='center'){
   await page.waitForFunction(()=>{const p=document.querySelector('#world').c03ReadOnly.p;return Math.hypot(p[0]+94.56,p[2]+194.12)<.31||p[2]< -194.33},null,{timeout:155000})
  }else if(kind==='map'){
   await page.keyboard.press('m');await ui('#wayNavigate').waitFor({timeout:120000})
   log('map',await page.evaluate(()=>{
    const q=s=>document.querySelector(s),t=q('#wayList details[data-m04-tour="m04-six-walks"]')
    return {title:q('#title').textContent,walk:q('#wayNavigate').textContent,summary:t?.querySelector('summary')?.textContent,open:t?.open,options:[...(t?.querySelectorAll('button')??[])].map(b=>b.textContent)}
   }))
  }else if(kind==='pic'){
   assert(/^[a-z0-9-]+$/.test(k));const img=await page.screenshot({path:join(out,k+'.jpg'),type:'jpeg',quality:90,timeout:155000})
   log('screen',{k,sha:sha(img)})
  }else if(kind==='finish')return 'end'
  else if(kind!=='check')throw Error('unknown '+kind)
  return state([kind,k].join(':'))
 }

 const orig=await state('startup')
 assert.equal(orig.quality,2);assert(!orig.auto)
 const first=await quick();log('spawn',{n:first.n,p:first.p,home:first.home,signal:first.signal,deck:first.deck,station:first.station})
 console.log('SPAWN',first.p)
 assert(Math.hypot(first.p[0],first.p[2]-115)<2.5)
 console.log('AWAIT',line)
 for(;;){
  const lines=read(join(out,'commands.jsonl'),'utf8').trim().split('\n').filter(Boolean)
  if(line===lines.length){await new Promise(r=>setTimeout(r,480));continue}
  let done=false,index=0
  for(const op of JSON.parse(lines[line++])){
   log('op',{line,index:++index,op,n:sampled})
   console.log('RUN',line,index,op.join(' '),sampled)
   try{
    if((await command(op))==='end'){done=true;break}
   }catch(e){
    console.error('STOP',op,String(e).slice(0,260))
    log('halt',{line,index,op,error:e.name,n:sampled})
    await state('halt');break
   }
  }
  if(done)break
  console.log('AWAIT',line)
 }
 await state('final')
 const final={seen:seen.size,fresh,errors:errors.length,entry:page.url()===game.entry,nav,extraPage,crashes,closed,pages:ctx.pages().length,check:game.validate().length,launcher:sha(read(boot)),single:true}
 log('done',final);stamp('done',final)
 console.log('Complete',final)
 assert(fresh&&!errors.length&&seen.size>=80&&final.entry&&final.check===101&&meta.launcher===final.launcher&&!nav&&!extraPage&&!crashes&&!closed&&final.pages===1)
}finally{await ctx.close()}


~~~
