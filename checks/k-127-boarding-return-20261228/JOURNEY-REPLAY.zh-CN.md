# 连续记录复核

## 无需游戏的复核

先按 [REPLAY](REPLAY.zh-CN.md) 第一节在私有目录提取基础脚本，保持 REPORT、S、W 不变。以下命令只读本目录的脱敏材料。verify.py 逐行校验求解、车体、指针、岔区、升降与步行状态。jourcheck.py 从记录重算摘要并确认断点。Python 不得用 -O。

~~~sh
cd "$REPORT"
sha256sum -c --quiet SHA256SUMS
python3 -B - "$S" <<'PY'
import re,sys
from pathlib import Path
out=Path(sys.argv[1])
parts=re.findall(r"~~~(?:python|js)\n# file: ([a-z]+\.(?:py|mjs))\n(.*?)\n~~~",Path('JOURNEY-REPLAY.zh-CN.md').read_text(),re.S)
assert len(parts)==7 and len({k for k,_ in parts})==7
for k,src in parts:(out/k).write_text(src)
PY
python3 -B "$S/jourcheck.py" "$REPORT"
~~~

原始记录按分片号解压后顺次读取。n 为求解序号。actions.jsonl 和 web-actions.jsonl 是当时排队的输入，命令可因前序等待超时或采集结束而未执行。events.jsonl 的 hash 是对应原生 n 行的累计 SHA-256。截止点没有第二次上站或最后关闭回执。不得把未执行的命令算为实测。

## 有授权输入时复建

沿用本候选 REPLAY 的环境及 [父版](../k-127-recall-return-20261228/REPLAY.zh-CN.md) 的 H、D、R、G66、J、C 和已提取的 OLD_TOOLS。保留 J 同级的 web 子目录。先复建 N、W/web 和 W/entry，再执行以下可选步骤。静态采样需要 NumPy、SciPy。template.py 只取已校验模板的生成阶段，不启动原游戏，也不读历史轨迹。

~~~sh
cp "$REPORT/actions.jsonl" "$S/actions.jsonl"
idle_rail_check python3 -B "$S/template.py" "$OLD_TOOLS" "$H" "$D" "$R" "$J" "$N" "$INPUTS" "$SEED" "$W"
idle_rail_check node --v8-pool-size=1 "$G66" "$J/coach" "$W/geometry.local.json"
OPENBLAS_NUM_THREADS=1 idle_rail_check python3 -B "$S/pathcut.py" "$W/geometry.local.json" "$N/coach" "$REPORT" > "$W/path.json"
cmp "$W/path.json" "$REPORT/path.json"
~~~

只验证已有记录无需再次运行游戏。独立重测到相同断点时，先在私有副本里截去原生队列尚未完成的第二次到站等待及后续动作。第二次点召车到截断相差 845 步，以下用等量正常求解结束新测试，不修改玩家或车辆。新测试最后阶段的标签和关闭状态与原记录有别。

~~~sh
python3 -B - "$S/actions.jsonl" <<'PY'
import json,sys
from pathlib import Path
p=Path(sys.argv[1])
a,b=map(json.loads,p.read_text().splitlines())
i=b.index(['until','high',11100])
assert b[i-1]==['click','call'] and b[:i].count(['click','call'])==2
b=b[:i]+[['wait',300],['wait',300],['wait',245],['finish']]
p.write_text(''.join(json.dumps(x)+'\n' for x in (a,b)))
PY
idle_rail_check python3 -B "$S/host.py" "$W/template" "$N" "$W/web" "$INPUTS" "$SEED" "$W/live"
~~~

网页重测使用原合成模板 WS_INPUT、原 Chromium 和独立空目录。header.py 恢复固定的公共合成键声明。命令采取逐行追加方式，每个 JSON 数组对应一批。依照 web-actions.jsonl 和实际界面，在 AWAIT 后确认上一批结果再追加下一行。制动要松开 S，待车停稳再点下车。步行到 stone-west 时停止新增行走，最后给出 [["finish"]] 正常关闭新局。首次记录在之后一段步行中按要求结束，未执行 finish。自然时钟下不同机器的步号和触屏落点会变化。

~~~sh
python3 -B "$S/header.py" "$C/web.mjs" "$S/trip.mjs"
mkdir "$W/trip"
touch "$W/trip/commands.jsonl"
export WS_OUT="$W/trip" CHROMIUM_BIN="$CHROME" WS_INPUT WS_SEED="$SEED" WS_CASE=trip
(cd "$W/entry" && flock -n /tmp/windstars-render-serial.lock nice -n 19 ionice -c 3 taskset -c "$BROWSER_CORES" node --v8-pool-size=1 "$S/trip.mjs")
~~~

## 可提取的校验及输入脚本


~~~python
# file: verify.py
"""Offline, dependency-free verification of the raw K handoff captures. No game or user save needed."""
import gzip,hashlib,itertools,json,math,sys,re,collections
from pathlib import Path
if not __debug__:raise RuntimeError('Assertions required')
sha=lambda b:hashlib.sha256(b).hexdigest()
manifest='f44e4bab812328eae4cc4487bdeb7581033df22a361289c549f67babc4ad3dc4'
src='452efaa36b4cad6b8058add8f0173dbf739f7fa6186bb55888b27af346d1e937'
parent='572114b3de2a4056110772acecb389cb04c9700f63aa1541c565640d00f81c85'
launch='3133d9548f14edfcb2ef3202dd004408a341c269dc9e8b059690e2b299f6fc6b'
lo,hi='m02.tide-ledge.b','m02.silver-ridge.a'
home,upper=1.8000000000000007,131.10034580084422
load=lambda p:json.loads(p.read_bytes())
def split(d,s):
 parts=sorted(d.glob(s+'-*.jsonl.gz'))
 assert len(parts)>0
 for n,p in enumerate(parts,1):
  assert p.name==f'{s}-{n:03}.jsonl.gz'
  with gzip.open(p,'rb') as f:
   for line in f:
    assert line.endswith(b'\n')
    yield line
def runs(rr):
 spans=[]
 for g in rr:
  if not spans or spans[-1][1]+1!=g:spans.append([g,g])
  else:spans[-1][1]=g
 return spans
def construction(d):
 a=load(d/'stage.json');on=load(d/'build.json');off=load(d/'off.json')
 b=load(d/'bounds.json');c=load(d/'entry.json')
 assert a['parent']==parent and a['source']==src and a['files']==854 and a['pins']==79
 assert a['patch']==sha((d/'handoff.patch').read_bytes())=='bdda4104d1bff8c237415e083879e5dc4f5a89dd24ee55fcc3e00ee6a57a008c'
 assert sorted(a['changed'])==['src/cartography/m02-world-ride.ts','tools/m04-69.mjs']
 assert a['entry']['lines']==3 and a['entry']['original']==a['entry']['off']!=a['entry']['candidate']
 assert a['history']==[[1,src],[-1,parent],[1,src]] and a['repeatRejected']==3
 for k in (on,off):
  assert (k['source'],k['sourceFiles'],k['entries'],k['unchangedAssets'],k['storage'],k['copyReject'])==(src,854,101,70,30,6)
  assert k['chunks']==k['reachable']==29 and k['verified'][-1]=='OK 101 '+k['manifest']
 assert on['manifest']==b['on']['manifest']==c['manifest']==manifest and c['verifiedMembers']==126 and c['candidateLauncher']==launch
 assert off['manifest']==b['off']['manifest']!=manifest
 assert b['defaultByteEqual'] and b['parentDefaultBytesMatch'] and not b['offSameBundleAsParent']
 assert b['off']['gateConstantFalse'] and not b['on']['gateConstantFalse'] and not b['off']['footBridge'] and b['on']['footBridge']
 u=load(d/'logic.json')['candidate'];r=load(d/'regression.json')
 assert u['source']==a['changed']['src/cartography/m02-world-ride.ts'][1]==r['candidate']['source']
 assert [q[0] for q in u['oldWindow']['checked']]==list(range(4705,4724))
 assert all(q[2:]==['等候站稳',False,0] for q in u['oldWindow']['checked'])
 assert len(u['handoff'])==6 and all(k['freshAccepted'] and len(k['blocked'])==7 for k in u['handoff'])
 assert len(u['denials']['beforeAndLastTickAndFreshRetry'])==63 and len(u['beforeDispatch'])==33
 assert r['original']['tickTide']==r['candidate']['tickTide'] and r['candidate']['revokeExact']==27
def browser(d,prefix,complete=True):
 a=list(map(json.loads,split(d,prefix)))
 meta=a[0];assert meta['manifest']==manifest and meta['launcher']==launch and meta['check']==101 and not meta['fresh'] and meta['offline']
 assert meta['viewport']==dict(width=844,height=390)
 if complete:assert a[-1]==dict(kind='done',seen=89,kept=[True]*8,errors=0,entry=True)
 u=[x for x in a if x['kind']=='input'];states=[x for x in a if x['kind']=='state'];points=[x for x in a if x['kind']=='point']
 assert all(e['trusted'] for e in u)
 assert [x['n'] for x in states]==sorted(x['n'] for x in states)
 p0=states[0]
 for z in states:
  assert z['quality']==2 and not z['auto'] and not z['fallback'] and z['fleet']==[5,2]
  assert z['yard']==p0['yard'] and z['yard'][2:]==[True,True] and z['stock'][:2]==p0['stock'][:2]
  if z['tide']:assert z['tide']['body']==p0['tide']['body']
 for z in a:
  if z['kind']=='screen':assert sha((d/(prefix+'-'+z['k']+'.jpg')).read_bytes())==z['sha']
 for e in u:
  if e['ev']=='click' and e.get('type')=='touch':
   assert any(k['ev']=='pointerdown' and k['pointer']==e['pointer'] and k['sim']<=e['sim'] and k['primary'] for k in u)
 return a,u,states,dict(observations=len(states),trusted=len(u),screens=[x['k'] for x in a if x['kind']=='screen'],
  touchClicks=sum(e['ev']=='click' and e.get('type')=='touch' for e in u),halts=[x['op'] for x in a if x['kind']=='halt'],
  failedHitTests=[x['k'] for x in points if not x['hit']],first=states[0]['n'],last=states[-1]['n'],oldKeys=8 if complete else None,requests=89 if complete else None)
def smoke(d):
 a,u,states,report=browser(d,'touch')
 def pick(name):return next(z for z in states if z['tag']==name)
 def at(n):return next(z for z in states if z['n']==n)
 assert any(x['kind']=='map' and x['walk']=='步行导航' and '六境游记' in x['summary'] and any('松岭南站' in s for s in x['options']) for x in a)
 assert any(x['ev']=='click' and x['id']=='wayClear' for x in u)
 for t in ['check:no-departure','down:call']:
  q=pick(t);assert q['call']['disabled'] and q['call']['visible'] and '在站台中部' in q['hud'] and q['call']['label']=='等候站稳'
 w=pick('center:');assert w['call']['disabled'] and '松开移动' in w['hint'] and '在站台中部' not in w['hud']
 assert math.dist(pick('down:call')['p'],w['p'])>.75
 c=[e for e in u if e['id']=='call' and e['ev']=='click'];assert len(c)==2
 stale,request=c
 assert stale['pointer']!=request['pointer'] and not stale['disabled'] and request['sim']>stale['sim']
 down=next(e for e in u if e.get('pointer')==stale['pointer'] and e['ev']=='pointerdown')
 assert down['disabled'] and down['sim']<w['n']<stale['sim']
 assert all(not z['tide']['calling'] and z['stock'][2][1:3]==[home,0] for z in states if z['n']<request['sim'])
 for k in ['check:held-then-released','check:two-finger-release','check:exit','check:centered-stick-released']:
  q=pick(k);assert not q['call']['disabled'] and q['call']['visible'] and not q['tide']['calling']
 secondary=[e for e in u if e['ev']=='pointerdown' and e['id']=='call' and not e['primary']]
 assert len(secondary)==2 and all(e['disabled'] for e in secondary)
 for e in secondary:
  assert any(t['id']=='stick' and t['ev']=='pointerdown' and t['primary'] and t['sim']<e['sim'] for t in u)
  assert any(t.get('pointer')==e['pointer'] and t['ev']=='pointercancel' for t in u)
 assert all(x['stock'][2][2]>0 and x['tide']['calling'] for x in [pick('check:moving'),pick('tap:stop-tide')])
 brake=next(e for e in u if e['ev']=='click' and e['id']=='stop-tide')
 assert brake['call'] and not brake['disabled']
 end=pick('stationary:')
 for x in [end,pick('check:emergency-held'),pick('check:denied-after-stop')]:
  assert x['tide']['fault']=='user-stop' and x['tide']['arm']=='brake' and not x['tide']['calling']
  assert x['stock'][2][2]==0 and x['stock'][2][1]==end['stock'][2][1] and x['call']['disabled']
 return report|dict(stale=[down['sim'],stale['sim']],stickConflicts=[x['sim'] for x in secondary],accepted=request['sim'],
  brakeTap=brake['sim'],stopObserved=end['n'],stopM=end['stock'][2][1],beforeV=pick('tap:stop-tide')['stock'][2][2])

def native_rows(lines,events,full=True):
 check=hashlib.sha256()
 indexed=collections.defaultdict(list)
 for e in events:indexed[e['n']].append(e)
 rows=[];peers=set();bodies=set();prev=None
 for n,line in enumerate(lines,1):
  p=json.loads(line)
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
def native(d):
 ev=[json.loads(v) for v in (d/'events.jsonl').read_bytes().splitlines()]
 rows,checksum=native_rows(split(d,'steps'),ev)
 last=rows[-1]
 def match(label,k='done'):return [e for e in ev if e['event']==k and e['label']==label]
 def indices(label,k='done'):return [e['n'] for e in match(label,k)]
 def frame(n):return rows[n-1]
 def seg(i,j):return rows[i-1:j]
 def blocks(q):return runs(r['n'] for r in rows if q(r))
 commands=match('call','action')
 assert [e['button'] for e in commands]==['召唤潮汐矿车','原地换向','召唤潮汐矿车']
 first,turn,second=[e['n'] for e in commands]
 for e in commands:
  r=frame(e['n'])
  assert r['call'] and r['s']==home and not r.get('grant') and not r['calling'] and not r['v'] and r['arm']=='brake'
 assert len(indices('release:stale'))==2
 for i,j in zip(indices('disabled:touch'),indices('release:stale'),strict=True):
  assert not frame(i)['call'] and frame(i)['nav']=='home' and frame(j)['call'] and not frame(j)['nav']
  assert all(not r['calling'] and not r.get('grant') and not r['v'] for r in seg(i,j))
  assert any(r['foot']=='move' and not r['call'] and not r['nav'] for r in seg(i,j))
 aligned=indices('until:aligned')[0]
 assert turn<aligned<second and aligned-turn==23
 assert all(r['s']==home and not r['v'] and not r.get('grant') and r['gear']==(-1 if r['n']<aligned else 1) for r in seg(turn,second))
 assert not any(r['calling'] for r in seg(aligned,second))
 assert all(r['gear']==1 and r['s']==home and r['arm']=='brake' for r in seg(aligned,second))
 guard=blocks(lambda r:r['button']=='等候站稳' and r['nav']=='home')
 motion=blocks(lambda r:r['button']=='等候站稳' and r['foot']=='move')
 assert len(guard)>=2 and any(frame(j)['gear']==-1 for i,j in guard)
 def same2(name,kind='done'):
  a=indices(name,kind)
  assert len(a)==1,(name,a)
  return a
 trips=[]
 for i,dispatch in enumerate([first]):
  high,board,seated,deck,lift,dock,signal,main,target,park,leave,out=(
    same2(name,k)[i] for name,k in [('until:high','done'),('board','action'),('until:seated','done'),('reverse:deck','done'),('lift','action'),
      ('until:dock','done'),('reverse:signal','done'),('until:main','done'),('until:target','done'),('reverse:low','done'),('exit','action'),('until:out','done')])
  assert dispatch<high<=board<seated<deck<=lift<dock<signal<main<target<park<leave<out
  q=frame(high)
  assert q['station']==hi and q['s']==upper and q['board'] and not q['calling'] and not q['v'] and q['lock']=='west'
  assert frame(seated)['mounted'] and frame(seated)['rider'] and not frame(seated)['cap']
  assert all(z['mounted'] and not z['cap'] for z in seg(seated,leave))
  assert frame(deck)['s']==frame(dock)['s'] and frame(lift)['fit'] and frame(lift)['ready']
  assert frame(dock)['side']=='low' and frame(dock)['permit'] and frame(dock)['pins'][0] and frame(dock)['gate'][0]
  assert frame(signal)['s']==frame(main)['s']==2.55 and not frame(signal)['occupied'] and frame(main)['lock']=='main'
  assert frame(target)['target']==lo and frame(target)['mode']=='MANUAL'
  assert frame(park)['s']==home and frame(park)['lock']=='main' and not frame(park).get('target')
  assert frame(leave)['gear']==-1 and frame(leave)['arm']=='brake'
  assert frame(out)['s']==home and frame(out)['ground'] and frame(out)['cap'] and frame(out)['board'] and not frame(out)['busy']
  up=[z['n'] for z in seg(dispatch,high) if z.get('dy',0)>1e-9]
  down=[z['n'] for z in seg(lift,dock) if z.get('dy',0)<-1e-9]
  assert up and down and len(up)==len(down)
  assert all(not r['busy'] and not r['mounted'] for r in seg(dispatch,high))
  assert any(r.get('occupied') for r in seg(dispatch,high)) and any(r.get('occupied') for r in seg(seated,park))
  assert all(r['s']>=frame(r['n']-1)['s'] for r in seg(dispatch+1,high))
  assert all(r['s']<=frame(r['n']-1)['s'] for r in seg(seated,park))
  trips.append(dict(dispatch=dispatch,up=[up[0],up[-1],len(up)],high=high,board=board,seated=seated,deck=deck,lift=lift,
    down=[down[0],down[-1],len(down)],dock=dock,signal=signal,main=main,target=target,park=park,exit=leave,onFoot=out))
 assert not indices('finish') and last['n']==26624
 assert last['phase']=='until:high' and last['s']>14 and last['v']>0 and last['grant'] and last['calling'] and last['side']=='low' and last['lock']=='west' and not last['occupied']
 assert all(not r['busy'] and not r['mounted'] and r['gear']==1 and r['calling'] and not r['rider'] and r['grant'] for r in seg(second+1,last['n']))
 assert any(r['occupied'] for r in seg(second+1,last['n']))
 a=trips[0]['onFoot'];b=turn
 assert a<b and all(not r['busy'] and not r['calling'] and r['s']==home and not r['v'] for r in seg(a,b))
 assert all(r['support'] for r in seg(a,b) if r['ore'])
 distance=sum(math.dist(frame(n-1)['p'],frame(n)['p']) for n in range(a+1,b+1))
 assert any(r['ore'] for r in seg(a,b))
 return dict(ticks=last['n'],raw=checksum,prefixes=len([e for e in ev if e['event']=='prefix']),peer=last['peer'],body=[last['shell'],last['parent']],
  trips=trips,turn=turn,aligned=aligned,fresh=second,guideLock=guard,movementLock=motion,heldRelease=indices('release:stale'),ore=blocks(lambda z:z['ore']),
  walkWindow=[a,b],transfer3D=distance,notGroundedOnFoot=blocks(lambda r:not r['busy'] and not r['ground']),
  airborneOnFoot=blocks(lambda r:not r['busy'] and r['air']),wall=blocks(lambda r:r['wall'] and not r['busy']),wet=blocks(lambda r:r['wet'] and not r['busy']),
  activeMinMax=[min(r['active'] for r in rows),max(r['active'] for r in rows)],changedActive=sum(r['active']!=106 for r in rows),
  prefixesVerified=len(ev),notReady=[[e['n'],e['label']] for e in ev if e['event']=='not-ready'],saves=last['saves'],
  firstStable=trips[0]['onFoot']+48,
  legacyNearSeat=blocks(lambda r:r['n']>=a and not r['busy'] and r.get('rider') is True), 
  turnSpan=aligned-turn,secondOccupied=blocks(lambda r:r['n']>=second and r.get('occupied')),firstRecalledMotion=next(r['n'] for r in rows if r['n']>second and r['v']>0),
  rejectedEarlyClicks=sum(e['label']=='release:stale' for e in ev if e['event']=='done'),
  lastPrefix=[ev[-1]['n'],ev[-1]['hash']],lastObserved={k:last[k] for k in ['n','s','v','side','gear','arm','lock','occupied','grant','calling','mounted','phase','button','fault']},
  end='operator stopped at budget cutoff while second empty trip was in progress, no full-run closing receipt', notRun=['second upper arrival','second boarding','second loaded return','second dismount'])

def check_web_frames(lines):
 prev=None;bodies=set();rows=[];seen=set()
 for line in lines:
  r=json.loads(line);n=r['n']
  assert 'bad' not in r,(n,r.get('bad'))
  assert r['solve']==r['restore']==n and r['bypass']==0 and r['peer']
  assert r['count']==106+r['live']-r['retired']
  if prev:
   steps=n-prev['n'];assert steps>0
   assert abs(r['s']-prev['s'])<=steps*(1.15/60+1e-6)
  assert abs(r['v'])<=1.15001
  if r['active']:
   bodies.add(r['body']);assert r['cap']!=r['busy']
   if r.get('call'):assert not r['board'] and r['cap'] and not r['busy']
   if r.get('occupied'):assert r.get('lock')=='west'
   if abs(r.get('dy',0))>1e-9:
    assert r['gate']==r['pins']==[False,False] and not r['permit'] and r['v']==0 and r['owner']=='m02.ridge-tide.loaded'
    if r['dy']<0:assert r['rider'] and r['phase']=='ride' and r['arm']=='brake'
    else:assert not r['rider'] and r.get('call')
   if r.get('btn') and '在站台中部' in r['hud']:
    assert r['disabled'] and not r.get('call')
  seen.add(n);rows.append(r);prev=r
 assert len(bodies)==1 and len(seen)==len(rows)
 return rows
def trip_web(d):
 a,u,states,report=browser(d,'web',False)
 rows=check_web_frames(split(d,'frames'))
 arrivals=[z for z in a if z['kind']=='arrive']
 def mark(k,last=False):
  found=[r for r in arrivals if r['key']==k];assert found,k
  return found[-1 if last else 0]
 def snap(k):
  found=[z for z in states if z['tag']==k];assert found,k
  return found[-1]
 def cut(i,j):return [r for r in rows if i<=r['n']<=j]
 def taps(name):return [e for e in u if e['ev']=='click' and e.get('id')==name and e['type']=='touch']
 def hand(e):
  start=next(z for z in u if z['ev']=='pointerdown' and z['pointer']==e['pointer'])
  assert start['sim']<=e['sim'] and start['trusted'] and start['primary']
  return start
 assert rows[0]['s']==home and rows[0]['dir']==1 and rows[0]['phase']=='walk'
 assert mark('boarded-low')['phase']=='ride' and mark('forward')['s']>home+.15
 assert mark('park')['dir']==-1 and mark('park')['v']==0 and mark('park')['s']==home
 start=mark('out')['n']
 assert len(taps('board'))==len(taps('exit'))==1
 assert taps('board')[0]['sim']<mark('boarded-low')['n']<mark('forward')['n']<mark('park')['n']<=taps('exit')[0]['sim']<start
 assert mark('ore')['p'][1]>8.85
 assert all(r['s']==home and r['v']==0 and not r['busy'] for r in cut(start,rows[-1]['n']))
 assert not taps('call') and not taps('stop-tide')
 assert any(t['key']=='KeyF' for t in u if 'key' in t)
 assert any(t['id']=='stick' for t in u)
 legs=[z for z in a if z['kind']=='leg']
 assert any(x['label']=='ore-upper' for x in legs)
 gaps=collections.Counter(b['n']-a['n'] for a,b in zip(rows,rows[1:]))
 return report | dict(body=rows[0]['body'],frames=len(rows),sampleRange=[rows[0]['n'],rows[-1]['n']],samplingSteps=dict(sorted(gaps.items())),
  activeMinMax=[min(r['count'] for r in rows),max(r['count'] for r in rows)],onFootUngroundedSamples=sum(not r['busy'] and not r['ground'] for r in rows),
  arrivals=arrivals,completedLegs=legs,lastFrame=rows[-1],end='operator cutoff on the surface, no end-of-session storage or error receipt',
  notRun=['Web upper station handoff in reverse gear','Web second dispatch or arrival','Web full loaded return','Web last 8-key comparison in this session'])


~~~

~~~python
# file: jourcheck.py
"""Check committed timings, raw bytes and recorded cutoff. Input queues are not proof of completion."""
from verify import *
d=Path(sys.argv[1]).resolve()
construction(d)
def digestlines(tag):
 h=hashlib.sha256()
 for row in split(d,tag):h.update(row)
 return h.hexdigest()
def compare(tag,data):
 stored=load(d/(tag+'.json'))
 for k,v in json.loads(json.dumps(data)).items():assert stored[k]==v,(tag,k)
 return stored
compare('touch',smoke(d)|dict(raw=digestlines('touch')))
a=compare('native',native(d)|dict(stick=digestlines('stick')))
b=compare('web',trip_web(d)|dict(raw=digestlines('web'),frameRaw=digestlines('frames')))
assert a['ticks']==26624 and a['lastPrefix'][0]==26400 and a['prefixes']==22 and a['prefixesVerified']==109
assert a['guideLock'][-1]==[25669,25716] and a['movementLock'][-1]==[25717,25721]
assert [a['turn'],a['aligned'],a['fresh'],a['firstRecalledMotion']]==[25744,25767,25779,25787]
assert len(a['trips'])==1 and a['trips'][0]['onFoot']==20919 and a['secondOccupied']==[[26075,26477]]
assert b['sampleRange']==[30,7364] and b['frames']==1224 and b['trusted']==81 and b['oldKeys'] is None
assert b['completedLegs'][-1]['label']=='stone-west'
print('VERIFIED',a['ticks'],b['frames'],'NOT RUN',a['notRun'],b['notRun'])

~~~

~~~js
# file: driver.mjs
// Input-only driver, in the same world until both trips finish. Unavailable inputs stop the current batch.
assert.equal(initial.layer,'L0')
let userStop75=false,last76,phase76='start',outcome76='running',ptr76=4,hand76=null
const stationary76=()=>phys.grounded&&!game.air&&!rail.busy()&&phys.capsule.isEnabled()
const gap76=()=>game.p.distanceTo(new V(...high.platform.center))
const ore76=phys.carriers.find(c=>c.line?.id==='ore-lift')
const identity76=[w,game,phys,rail,hero,io,phys.capsule]
const again76=()=>[w,game,phys,rail,hero,io,phys.capsule].every((x,i)=>x===identity76[i])
const picker76=()=>widget()?.parts?.find(x=>x.dataset?.m02Picker==='true')
const action76=k=>k==='main'?btn('exit')?.prev?.find(x=>x.dataset.m02Shaft==='main'):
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
  active:a.active,wake:a.wokenHandles,retire:a.retiredHandles,buffers:a.buffers.map(Number),saves}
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
 pace72()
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
 assert(['KeyW','KeyA','KeyS','KeyD','KeyF','ShiftLeft'].includes(id))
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


~~~

~~~python
# file: host.py
"""Build a fresh host from the previous proof. No replay samples or game state are read from log files."""
import json,os,sys,subprocess,shutil,re
from pathlib import Path
from stage import inventory,digest,sha
if not __debug__:raise ValueError('assertions required')
h,n,web,inputs,seed,out=map(lambda x:Path(x).resolve(),sys.argv[1:])
s=Path(__file__).resolve().parent
root=n/'coach'
assert os.sched_getscheduler(0)==os.SCHED_IDLE and os.getpriority(os.PRIO_PROCESS,0)==19 and len(os.sched_getaffinity(0))==1
candidate='452efaa36b4cad6b8058add8f0173dbf739f7fa6186bb55888b27af346d1e937'
manifest='f44e4bab812328eae4cc4487bdeb7581033df22a361289c549f67babc4ad3dc4'
assert digest(inventory(root))==candidate
assert json.loads((web/'proof.json').read_bytes())['manifest']==manifest
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=web/'runner',text=True).strip()=='OK 101 '+manifest
for name,value in {'yard.mjs':'958509b7ba97c76c7e05fc0261d5a676c76897bbd778179ea2c816686aa70a9b','input.json':'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6','host.ts':'ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef'}.items():
 assert sha((h/name).read_bytes())==value
src=(h/'yard.mjs').read_text()
def one(a,b):
 global src
 assert src.count(a)==1,a[:74]
 src=src.replace(a,b)
def part(a,b):
 x=src.index(a);return src[x:src.index(b,x+1)]
one('572114b3de2a4056110772acecb389cb04c9700f63aa1541c565640d00f81c85',candidate)
one('8b9dba583514dd49f275ea385bf23f66282f9263ebbcdb74fa9223146bee26f4',manifest)
one('caseName:"joint"','caseName:"handoff"')
# Standard upper station fixture used by 71, 73. No later restore or relocation.
one(part('  const originStation="tide";','  report.seedPosition=seedData.position;'),'''  const destination=[-94.5,29.068896,-194.057755];
  const datum=[-144,(await mod("land")).ground(-144,-12),-12];
  seedData.position={region:"windstars.base.site.silver",layer:"L0",xyz:destination.map((x,i)=>x-datum[i]),yaw:0};
  report.scope="One upper station restore, native Rapier, simulated DOM";
  const messages=[];let goodWeather=true;
''')
# Use exactly the production input predicate against the extracted original main controls.
expr=re.findall(r"^ *'  readTideFoot=\(\)=>([^\n]+);'\);$",(root/'tools/m04-69.mjs').read_text(),re.M)
assert len(expr)==1
one("    .replace('/* PHOTO */'",'''    .replace('    pad,\\n    /* CLEAR */', '    pad,\\n    tideFoot:(m04tour)=>'''+expr[0]+''',\\n    /* CLEAR */')
    .replace('/* PHOTO */' ''')
one('    uiAvailable: () => true,','    uiAvailable: () => true,\n    tideFoot:()=>io?.tideFoot(guide)??"move",')
one(' if(n<=452)assert(a.active===106)',' // Variable active count is recorded; keep both physical barriers and the full accounting.')
one(part('// Existing Tide platform. No hidden clicks,','} catch (e) {\n  console.error(e.stack?'),(s/'driver.mjs').read_text()+'\n')
assert src.count('game.warp(')==1 and 'game.warp=()=>assert.fail' in src and 'phys.warp=()=>assert.fail' in src
for bad in ['__inject','__before121','setTranslation(','setEnabled(','setNextKinematic','shaft.request(','control.command(','.box(','transform(src,id)','setVelocity(','game.p.set(','game.p.copy(','game.p.add(']:assert bad not in src,bad
out.mkdir()
for k in ['input.json','host.ts']:shutil.copyfile(h/k,out/k)
shutil.copyfile(s/'actions.jsonl',out/'actions.jsonl')
(out/'yard.mjs').write_text(src)
args=['node','--v8-pool-size=1',out/'yard.mjs',root,web/'runner/web',inputs/'field-habitat-v1/districts.json',inputs/'flora.json',seed]
env=dict(HOME=str(out),PATH=os.environ['PATH'],LANG='C.UTF-8',NODE_ENV='production',GOMAXPROCS='1',OPENBLAS_NUM_THREADS='1',OMP_NUM_THREADS='1',RAYON_NUM_THREADS='1',UV_THREADPOOL_SIZE='1')
subprocess.run(['node','--check',out/'yard.mjs'],check=True,env=env)
with (out/'run.log').open('x') as f:
 p=subprocess.run(args,cwd=root,env=env,stdout=f,stderr=subprocess.STDOUT,timeout=24000)
print((out/'run.log').read_text()[-1200:])
p.check_returncode()
assert json.loads((out/'complete.local.json').read_bytes())['state']=='HANDOFF_RECORDED'
assert digest(inventory(root))==candidate and sha((out/'yard.mjs').read_bytes())==sha(src.encode())

~~~

~~~python
# file: template.py
"""Rebuild the two drivers from the authorized upstream templates, stopping before any gameplay."""
from pathlib import Path
import json,sys,os,hashlib,subprocess
if not __debug__:raise RuntimeError('assertions required')
old,h,d,r,j,n,inputs,seed,w=map(lambda t:Path(t).resolve(),sys.argv[1:])
s=Path(__file__).resolve().parent
sha=lambda x:hashlib.sha256(x.read_bytes()).hexdigest()
assert sha(old/'native.py')=='e3e820cee0db0839ff153158b0c3794cbb972eba332ff75356162fdcbfbf5f60'
def before(source,anchor):
 a=source.read_text()
 assert a.count(anchor)==1
 return a[:a.index(anchor)]
prefix=before(old/'native.py'," cmd=['node','--v8-pool-size=1',out/'yard.mjs'")
out=w/'template'
subprocess.run([sys.executable,'-B','-c',prefix+'\nrun(*(Path(x).resolve() for x in sys.argv[1:]))\n',h,d,r,j,j.parent/'web',inputs,seed,out],cwd=old,check=True)
assert sha(out/'yard.mjs')=='958509b7ba97c76c7e05fc0261d5a676c76897bbd778179ea2c816686aa70a9b'
script=w/'template-check'
head=before(s/'host.py',"args=['node','--v8-pool-size=1',out/'yard.mjs'")
subprocess.run([sys.executable,'-B','-c',head.replace('Path(__file__).resolve().parent','Path.cwd()'),out,n,w/'web',inputs,seed,script],cwd=s,check=True)
subprocess.run(['node','--check',script/'yard.mjs'],check=True)
assert sha(script/'yard.mjs')=='d61f46c238471c588865bb34237de23de6ecd513956f54069d9fb3ec51fa52e7'
print('Prepared two pinned templates only, no world launch')


~~~

~~~js
# file: trip.mjs
// Offline Chromium test of the pinned production pages. No network, production edit, camera writes or game API inputs.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,appendFileSync as add} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import {loadavg} from 'node:os'
const sha=b=>createHash('sha256').update(b).digest('hex'),json=f=>JSON.parse(read(f))
const {WS_OUT:out,CHROMIUM_BIN:chrome,WS_INPUT:fixture,WS_SEED:seed,WS_CASE:mode}=process.env
const root=process.cwd(),boot=join(root,'play.mjs')
assert.equal(mode,'trip')
assert.equal(sha(read(chrome)),'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121')
assert.equal(sha(read(seed)),'c64ae69d60628d943c991247f6f513e050419756c9abcebb6309933e3f856ed0')
assert.equal(sha(read(fixture)),'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6')
const data=json(fixture),SLOT='windstars.save.2'
const lowPlatform=[-90.02000000001307,-25.586,-198.24]
data.position={region:'windstars.base.network.tide-hall',layer:'L-2',xyz:lowPlatform.map((x,i)=>x-[-106,-26,-199][i]+(i===1?.015:0)),yaw:0}
data.prefs.quality=2
// REUSE_PUBLIC_FIXTURE_DECLARATIONS
const game=await import(pathToFileURL(boot)),{chromium}=createRequire(boot)('./runtime/index.js'),launch=chromium.launchPersistentContext
const stock=game.validate()
assert.equal(stock.length,101)
assert.equal(game.expected,'f44e4bab812328eae4cc4487bdeb7581033df22a361289c549f67babc4ad3dc4')
import {mkdirSync,mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
const origin=new URL(game.entry).origin,directory=mkdtempSync(join(tmpdir(),'ws-k-touch-')),viewport={width:844,height:390}
const mobile={hasTouch:true,isMobile:true,locale:'zh-CN'}
const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
const pre=await chromium.launchPersistentContext(join(directory,'Profile'),{executablePath:chrome,headless:true,chromiumSandbox:false,offline:true,serviceWorkers:'block',args,...mobile})
try{
 await pre.setStorageState({cookies:[],origins:[{origin,localStorage:Object.entries(copy).map(([name,value])=>({name,value}))}]})
}finally{await pre.close()}
chromium.launchPersistentContext=async function(dir,options){return launch.call(this,dir,{...options,...mobile})}
const {page,ctx,errors,seen,fresh}=await game.openWorld({high:true,test:{directory,browser:chrome,viewport,args}})
chromium.launchPersistentContext=launch
const log=(kind,data)=>add(join(out,'touch.jsonl'),JSON.stringify({kind,...data})+'\n')
try{
 assert(!fresh&&page.url()===game.entry)
 const cdp=await ctx.newCDPSession(page), ui=s=>page.locator(s),tour=ui('#wayList details[data-m04-tour="m04-six-walks"]')
 const target=k=>k==='main'?ui('#m02-rail-controls [data-m02-shaft="main"]'):k==='low'?ui('#m02-rail-controls [data-m02-destination="m02.tide-ledge.b"]'):['board','exit','call','stop-tide','lift','auto','forward','back'].includes(k)?ui('#m02-rail-controls [data-m02="'+k+'"]'):k==='east'?tour.locator('button').filter({hasText:'松岭南站'}):k==='summary'?tour.locator('summary'):k==='cancel'?tour.locator('button').filter({hasText:'结束指引'}):ui('#'+k)
 const meta={manifest:game.expected,check:stock.length,launcher:sha(read(boot)),initial:sha(JSON.stringify(Object.entries(copy))),viewport,fresh,version:ctx.browser().version(),offline:await page.evaluate(()=>!navigator.onLine&&!navigator.serviceWorker?.controller)}
 log('meta',meta)
 page.on('console',m=>{if(m.text().startsWith('touch76 ')){log('input',JSON.parse(m.text().slice(8)))}})
 // Passive capture only. No page-side writes to game, storage, scheduler or controller.
 await page.evaluate(()=>{
  for(const ev of ['pointerdown','pointerup','pointercancel','click','keydown','keyup'])document.addEventListener(ev,e=>{
   const c=document.querySelector('#world'),d=c.dataset,b=e.target?.closest?.('button,#stick')??e.target
   console.log('touch76 '+JSON.stringify({ev:e.type,key:e.code,primary:e.isPrimary,detail:e.detail,pointer:e.pointerId,type:e.pointerType,trusted:e.isTrusted,id:b?.id||b?.dataset?.m02||b?.tagName,
    disabled:b?.disabled,action:b?.dataset?.m02&&b.textContent,sim:c.__p0SealedRead().steps,x:e.clientX,y:e.clientY,call:JSON.parse(d.m02TideCall??'null')?.calling}))
  },{capture:true,passive:true})
 })
 // Watch real displayed frames in a private closure. Never park a draw or write to the page.
 page.on('console',m=>{if(m.text().startsWith('rail76 ')){
   const r=JSON.parse(m.text().slice(7))
   add(join(out,'frames.jsonl'),JSON.stringify(r)+'\n')
   if(r.bad)console.log('GUARD',r.n,r.bad)
   if(r.n%600<6)console.log('AT',r.n,r.phase,r.s,r.v,r.side,r.level,r.dir,r.btn,r.disabled)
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
    const row={n,p:h.p,ground:h.grounded,busy:h.busy,phase,cap,active,station,board:visible('board'),
     btn:visible('call')?b.textContent:'',disabled:b?.disabled,stop:visible('stop-tide'),hud,dialog,
     s,v,dir:t?.direction,arm:t?.arm,reason:t?.reason,body:t?.body,pos:t?.position,call:t?.calling,section:t?.block,
     grant:l?.emptyGrant,lift:l?.phase,side:l?.side,level:l?.y,dy:l?.dy,rider:l?.rider,owner:l?.owner,
     lock:z?.real?.locked,occupied:z?.real?.occupied,permit:l?.permit,pins:l?.pins,gate:l?.gate,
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
   return {n:p.steps,p:ps,ground:hero.grounded,busy:hero.busy,role:d.m02DualActive,phase:d.m02RidePhase,
    hud:query('#route')?.textContent,hint:query('#m02-rail-controls > output')?.textContent,dialog:query('dialog')?.open,
    call:result(ctrl('call')),stop:result(ctrl('stop-tide')),board:result(ctrl('board')),stock:j('m02DualTrains'),tide:j('m02TideCall'),points:j('m02TideSwitch'),
    yard:w&&[w.mine,w.passenger,w.receiver?.bufferEnabled,w.receiver?.bufferSolid],fleet:[g.vehicles,g.lifts],fallback:p.fallback||g.fallbacks||null,
    quality:query('#quality')?.selectedIndex,auto:query('#adaptive')?.checked}
  })
  log('state',{tag,...a})
  console.log('STATE',tag,a.n,a.p.map(v=>Number(v.toFixed(3))),a.dialog,a.hud,a.call?.label,a.call?.disabled,a.hint,a.tide?.calling,a.tide?.fault)
  return a
 }
 const pt=async(k,dx=0,dy=0)=>{
  const node=target(k)
  if(await node.count()!==1)throw Error('no unique '+k)
  await node.scrollIntoViewIfNeeded({timeout:40000})
  const pos=await node.evaluate((b,[dx,dy])=>{
   const r=b.getBoundingClientRect(),x=r.x+r.width*(.5+dx),y=r.y+r.height*(.5+dy),hit=document.elementFromPoint(x,y)
   return {x,y,w:r.width,h:r.height,hit:b===hit||b.contains(hit),top:hit?.id||hit?.tagName}
  },[dx,dy])
  log('point',{k,...pos})
  assert(pos.hit&&pos.w&&pos.h,'hit test '+k+' '+JSON.stringify(pos));return {x:pos.x,y:pos.y}
 }
 const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
 let active=[],idx=0,line=0
 const quick=()=>page.evaluate(()=>{
  const c=document.querySelector('#world'),d=c.dataset,h=c.c03ReadOnly,j=k=>JSON.parse(d[k]??'null')
  const [,s,v]=j('m02DualTrains')[2],l=j('m02LiftRide'),t=j('m02TideCall'),z=j('m02TideSwitch')
  const q=j('m02TideShaft'),b=document.querySelector('#m02-rail-controls [data-m02="call"]')
  return {p:h.p,n:c.__p0SealedRead().steps,ground:h.grounded,busy:h.busy,station:d.m02Station,phase:d.m02RidePhase,owner:d.m02DualActive,s,v,l,t,z,
   deck:q?.deck,home:q?.home,signal:q?.signal,grant:l?.emptyGrant,ride:d.m02RidePhase==='ride',cap:d.m02AvatarCollider==='true',canBoard:d.m02CanBoard==='true',
   door:j('m02ShaftDismount'),to:d.m02Target,mode:d.m02StopMode,call:b&&!b.disabled&&!!b.getClientRects().length,text:b?.textContent,hud:document.querySelector('#route')?.textContent,dialog:document.querySelector('dialog')?.open}
 })
 const advance=async count=>{
  const n=(await quick()).n
  await page.waitForFunction(n=>document.querySelector('#world').__p0SealedRead().steps>=n,n+count,{timeout:48000})
 }
 const low='m02.tide-ledge.b',high='m02.silver-ridge.a'
 const matches=(key,p)=>{
  const {l,z,t,s,v,phase}=p,stop=x=>v===0&&Math.abs(s-x)<1e-5,lock=k=>z?.real?.locked===k&&z.real.seated===k&&z.real.proved&&!z.real.moving
  switch(key){
   case 'boarded-low':return p.ride&&l?.rider&&!p.cap&&p.station===low
   case 'forward':return s>p.home+.17
   case 'park':return p.ride&&p.station===low&&v===0&&t?.direction===-1&&t.arm==='brake'&&stop(p.home)
   case 'out':return phase==='walk'&&p.ground&&!p.busy&&p.cap&&p.canBoard&&p.door?.id===low&&p.door.capsuleEnabled&&stop(p.home)
   case 'ore':return p.p[1]>8.85&&p.ground
   case 'turn':return p.call&&!t?.calling&&t?.direction===-1&&p.text==='原地换向'
   case 'aligned':return p.call&&!t?.calling&&t?.direction===1&&p.text==='召唤潮汐矿车'
   case 'depart':return t?.calling&&s>1.801&&v>0
   case 'high':return p.station===high&&p.canBoard&&!p.busy&&p.cap&&!t?.calling&&v===0&&l?.side==='high'&&lock('west')
   case 'seated':return p.ride&&l?.rider&&!p.cap&&p.station===high
   case 'deck':return stop(p.deck)
   case 'ready':return stop(p.deck)&&l?.ready&&l.brake==='brake'&&l.side==='high'&&l.deckFit&&l.rider
   case 'down':return l?.dy<0&&l.phase==='transfer'&&l.side==='high'&&l.rider
   case 'dock':return l?.phase==='dock'&&l.side==='low'&&l.permit&&l.pins[0]&&l.gate[0]&&l.align[0]&&stop(p.deck)
   case 'signal':return stop(p.signal)&&!z?.real?.occupied
   case 'main':return stop(p.signal)&&lock('main')
   case 'target':return stop(p.signal)&&p.to===low&&p.mode==='MANUAL'
   case 'low':return stop(p.home)&&p.station===low&&lock('main')&&!p.to
   default:throw Error('invalid goal '+key)
  }
 }
 const wait=async(key,budget=145)=>{
  let q=await quick(),start=q.n
  while(!matches(key,q)){
   if(q.dialog||q.n-start>budget||q.t?.fault)throw Error('observed before '+key+': '+JSON.stringify([q.n,q.p,q.phase,q.station,q.s,q.v,q.l?.phase,q.t?.fault]))
   await advance(Math.min(18,Math.max(2,Math.floor((budget-(q.n-start))/24))))
   q=await quick()
  }
  log('arrive',{key,n:q.n,p:q.p,phase:q.phase,s:q.s,v:q.v,dir:q.t?.direction,side:q.l?.side,station:q.station})
 }
 const walk=async(label,x,z,run=false,tol=.24,limit=850)=>{
  const start=await quick();assert(!start.busy&&!start.dialog&&!start.t?.calling)
  const center=await pt('stick'),rect=await ui('#stick').boundingBox(),dist=q=>Math.hypot(x-q.p[0],z-q.p[2])
  let held=false,sprint=false,best=dist(start),last=start.n,q=start,pointer=++idx
  try{
   for(;;){
    q=await quick();const r=dist(q)
    if(r<tol)break
    if(q.busy||q.dialog||q.n-start.n>limit||q.n-last>84)throw Error('blocked at '+label+' '+JSON.stringify([q.n,q.p,r]))
    if(r<best-.035){best=r;last=q.n}
    const fast=run&&r>4.4
    if(fast!==sprint){if(fast)await page.keyboard.down('ShiftLeft');else await page.keyboard.up('ShiftLeft');sprint=fast}
    const radius=.355*Math.min(1.0,.12+Math.max(.075,.69*r))
    const point={x:center.x+rect.width*radius*(x-q.p[0])/r,y:center.y+rect.height*radius*(z-q.p[2])/r,id:pointer}
    if(!held||r<4.5||Math.abs(point.x-active[0].x)>.7||Math.abs(point.y-active[0].y)>.7){
      active=[point]
      await send(held?'touchMove':'touchStart',active);held=true
      log('aim',{label,n:q.n,p:q.p,point,sprint})
    }
    const end=q.n+(r>6.5?15:5)
    await page.waitForFunction(n=>document.querySelector('#world').__p0SealedRead().steps>=n,end,{timeout:38000})
   }
  }finally{
   if(held){active=[];await send('touchEnd',[])}
   if(sprint)await page.keyboard.up('ShiftLeft')
  }
  await advance(12)
  const at=await quick()
  log('leg',{label,start:start.n,n:at.n,p:at.p,gap:dist(at),ground:at.ground})
  if(dist(at)>tol+.26||!at.ground)throw Error('check footing '+label+' '+JSON.stringify(at.p))
 }
 const command=async ([kind,k,a,b,...extra])=>{
  if(kind==='until')await wait(k,a)
  else if(kind==='walk')await walk(k,a,b,...extra)
  else if(kind==='drive'){
   await page.keyboard.down(k)
   try{await wait(a,b)}finally{await page.keyboard.up(k)}
  }
  else if(kind==='tap'){const {x,y}=await pt(k);await page.touchscreen.tap(x,y)}
  else if(kind==='down'){active.push({...await pt(k,a,b),id:++idx});await send('touchStart',active)}
  else if(kind==='up'){active.pop();await send('touchEnd',active)}
  else if(kind==='cancel'){active=[];await send('touchCancel',[])}
  else if(kind==='key')await page.keyboard.press(k)
  else if(kind==='hold')await page.keyboard.down(k)
  else if(kind==='letgo')await page.keyboard.up(k)
  else if(kind==='frames'){
   const n=await page.evaluate(()=>document.querySelector('#world').__p0SealedRead().steps)
   await page.waitForFunction(end=>document.querySelector('#world').__p0SealedRead().steps>=end,n+k,{timeout:56000})
  }else if(kind==='center'){
   await page.waitForFunction(()=>{const p=document.querySelector('#world').c03ReadOnly.p;return Math.hypot(p[0]+94.56,p[2]+194.12)<.31||p[2]< -194.33},null,{timeout:155000})
  }else if(kind==='stationary'){
   await page.waitForFunction(()=>{const c=document.querySelector('#world'),t=JSON.parse(c.dataset.m02TideCall??'null');return t&&!t.calling&&!!t.fault},null,{timeout:215000})
  }else if(kind==='map'){
   await page.keyboard.press('m');await ui('#wayNavigate').waitFor({timeout:65000})
   log('map',{title:await ui('#title').innerText(),walk:await ui('#wayNavigate').innerText(),summary:await tour.locator('summary').innerText(),options:await tour.locator('button').allInnerTexts()})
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
 assert(orig.p.every((v,i)=>Math.abs(v-lowPlatform[i])<.18))
 for(;;){
  const lines=read(join(out,'commands.jsonl'),'utf8').trim().split('\n').filter(Boolean)
  if(line===lines.length){await new Promise(r=>setTimeout(r,480));continue}
  let done=false
  for(const op of JSON.parse(lines[line++])){
   try{if((await command(op))==='end'){done=true;break}}
   catch(e){console.error('STOP',op,String(e).slice(0,300));log('halt',{op,error:e.name});break}
  }
  if(done)break
  console.log('AWAIT',line)
 }
 const keys=(await ctx.storageState()).origins.find(o=>o.origin===origin).localStorage
 const kept=Object.keys(copy).map(k=>keys.some(i=>i.name===k&&i.value===copy[k]))
 log('done',{seen:seen.size,kept,errors:errors.length,entry:page.url()===game.entry})
 assert(kept.every(Boolean)&&!errors.length&&seen.size>=80&&page.url()===game.entry)
 console.log('Complete',kept,seen.size)
}finally{await ctx.close()}


~~~

~~~python
# file: pathcut.py
"""An offline XZ reference comparison. Never changes a path or authorizes walking through moving traffic."""
import hashlib,sys,json,gzip,math
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
if not __debug__:raise RuntimeError('assertions required')
geom,root,d=map(lambda v:Path(v).resolve(),sys.argv[1:])
sha=hashlib.sha256(geom.read_bytes()).hexdigest()
assert sha=='6028ccebc6f9e1dbfc05536427772ccee6387a99187b6725cddc20bd15840cf6'
g=json.loads(geom.read_bytes())
assert (g['paths']['closed']['lo'],g['paths']['closed']['hi'])==(0,5.8)
west={}
for asset in ['ridge-west','ridge-link']:
 j=json.loads((root/'studio/examples/m02'/(asset+'.candidate.json')).read_bytes())
 curves=[e['points'] for run in j['map']['runs'] for e in run['edges']]
 assert all(len(p)==4 for p in curves)
 west[asset]=max(pt[0] for curve in curves for pt in curve)
assert max(west.values())==-116.735101
def rows(key):
 for f in sorted(d.glob(key+'-*.jsonl.gz')):
  with gzip.open(f,'rb') as raw:
   yield from map(json.loads,raw)
def path(tag,start,end):
 q=[r for r in rows(tag) if start<=r['n']<=end]
 assert len(q)>1 and all(not r['busy'] for r in q)
 p=np.array([r['p'][::2] for r in q])
 step=np.linalg.norm(np.diff(p,axis=0),axis=1)
 out={}
 for k,v in g['paths'].items():
  lines=np.array(v['v'])[:,::2]
  gap,idx=cKDTree(lines).query(p)
  chord=np.max(np.linalg.norm(np.diff(lines,axis=0),axis=1))
  # On each observed chord one endpoint is at most half its length away.
  lower=np.minimum(gap[1:],gap[:-1])-(step+chord)/2
  m=int(np.argmin(gap));u=int(np.argmin(lower))
  out[k]=dict(nodes=len(lines),nearestRef=int(idx[m]),minSampleM=float(gap[m]),at=q[m]['n'],
    boundM=float(lower[u]),worstChord=[q[u]['n'],q[u+1]['n']],maxRefM=float(chord))
 return dict(first=q[0]['n'],last=q[-1]['n'],samples=len(q),minWestM=float(min(p[:,0])-max(west.values())),maxChordM=float(max(step)),bounds=out,
   separated=min(p[:,0])>max(west.values()) and all(i['boundM']>0 for i in out.values()))
def window(source):
 if source=='steps':
  ev=list(map(json.loads,(d/'events.jsonl').read_bytes().splitlines()))
  a=next(z['n'] for z in ev if z['label']=='walk:ore-upper' and z['event']=='done')
  b=next(z['n'] for z in ev if z['label']=='call' and z['event']=='action' and z['button']=='原地换向')
 else:
  a=next(z['n'] for z in rows('web') if z['kind']=='leg' and z['label']=='ore-upper')
  b=max(i['n'] for i in rows('frames'))
 return path(source,a,b)
print(json.dumps(dict(scope='Static reference polylines in XZ. Web chords connect observed frames. No dynamic clearance or traffic permission.',
 geometry=sha,west=west,native=window('steps'),web=window('frames')),indent=1))


~~~
