"""Offline verification from raw CPU samples. Reads this evidence directory only."""
from pathlib import Path
import sys,hashlib,math,json,lzma,collections,itertools
assert __debug__
d=Path(__file__).resolve().parent
report=d/'metrics.json'
def sha(b):return hashlib.sha256(b).hexdigest()
def read(k):return json.loads((d/k).read_bytes())
def lines(k):return [json.loads(b) for b in (d/k).read_bytes().splitlines()]
def series():
 files=sorted(d.glob('steps-*.jsonl.xz'))
 assert files
 for n,f in enumerate(files,1):
  assert f.name=='steps-%03d.jsonl.xz'%n
  chunk=lzma.decompress(f.read_bytes()).splitlines(True)
  assert len(chunk)==1000 or n==len(files)
  yield from chunk
def spans(rows,pred):
 out=[]
 for k,g in itertools.groupby(rows,key=pred):
  if k:
   block=list(g);out.append([block[0]['n'],block[-1]['n']])
 return out
def travel(rows,field,flat=False):
 if field=='s':return sum(abs(a['s']-b['s'])for a,b in zip(rows,rows[1:]))
 return sum(math.dist(a[field][::2] if flat else a[field],b[field][::2] if flat else b[field])for a,b in zip(rows,rows[1:]))
def dist(a,b):return math.dist(a['p'],b['p'])
def one(arr):
 assert len(arr)==1,arr[:4]
 return arr[0]
def at(i):
 assert 1<=i<=len(data)
 return data[i-1]
def interval(i,j):
 assert i<=j<=len(data)
 return data[i-1:j]
def marks(tag,kind='done'):return [e['n'] for e in events if e['event']==kind and e['label']==tag]
def mark(tag,kind='done'):return one(marks(tag,kind))
def dry(r):return r['ground'] and r['cap']and not any(r[k] for k in ['busy','mounted','air','wet','wall'])
def braked(r):return r['arm']=='brake'and not r['v']
def pin(r,idx):return r['permit']and r['pins'][idx]and r['gate'][idx]and r['aligned'][idx]and not r['dy']
def sw(r,key):return r['lock']==r['seated']==key and r['proved']and not r['moving'] and not r['pending']
def off(r):return dry(r)and r['riding']=='walk'and not r['calling']and r['board']and r['station']==low and braked(r)
high='m02.silver-ridge.a';low='m02.tide-ledge.b'
home=1.8000000000000007;maximum=131.10034580084422
deck=36.083307585810985
source='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
events=lines('events.jsonl');byN=collections.defaultdict(list)
assert all(e['n']<=q['n'] for e,q in zip(events,events[1:]))
assert not any(e['event'] in ('not-ready','resume')for e in events)
for e in events:byN[e['n']].append(e)
data=[];dig=hashlib.sha256();body=set();peers=set();order=set();prev=None
for n,b in enumerate(series(),1):
 r=json.loads(b)
 assert b.endswith(b'\n') and r['n']==r['solve']==r['restore']==n and not r['bypass']
 dig.update(b)
 for e in byN[n]:
  assert e['hash']==dig.hexdigest() and e['s']==r['s']and e['v']==r['v']and e['p']==r['p'],n
 assert r['identity']and r['hp']==100 and r['guard']==[5,2]and r['receiver']==[True]*5 and not r['donor'] and r['buffers']==[1,1]
 assert r['active']==106+r['wake']-r['retire'] and r['cap']!=r['busy']and r['load']=='m02.ridge-tide'
 assert not any(r[k] for k in ['flight','glide','wet','wall'])
 order.add(r['trackOrder']);peers.add(r['peer'])
 if r['r']:
  assert r['telemetry']and r['live']and r['line']=='m02.ridge-tide.loaded'
  assert not r.get('fault') and r.get('lift')!='fault' and r.get('reason')not in ('QUERY_FAULT','OBSTACLE')
 if r.get('shell'):
  body.add((r['shell'],r['parent']))
 if prev:
  if prev.get('shell'):
   assert (r['shell'],r['parent'])==(prev['shell'],prev['parent'])
  assert abs(r['s']-prev['s'])<=1.15/60+.000001 and abs(r['v'])<=1.15001
  if n>25:assert dist(prev,r)<.30,(n,dist(prev,r))
 if r['call']:assert dry(r) and r['foot']=='ready'and r['vFoot']<=.1 and not r['calling']
 if r['calling']:assert dry(r)and r['stop']and not r['board']and not r.get('rider')and not r['barrierClear']
 if r['mounted']:assert r['busy']and not (r['board']or r['calling']or r['cap']or r['barrierClear'])
 if r.get('occupied'):assert sw(r,'west')
 if abs(r.get('dy',0))>1e-9:
  assert r['owner']=='m02.ridge-tide.loaded'and r['rack']=='deck' and r['fit'] and r['gate']==r['pins']==[False,False]
  assert not r['permit']and r['brake']=='brake' and braked(r)and r['s']==deck and r['ports']==[True,True]
  if r['dy']>0:assert r['calling']and r['grant']and not r['mounted']and not r['rider']
  else:assert r['rider']and r['mounted']and not r['calling']
 prev=r;data.append(r)
assert len(data)==events[-1]['n'] and dig.hexdigest()==events[-1]['hash']
assert len(peers)==len(body)==len(order)==1
def gateSequence(boarded,movement,cleared,origin):
 i=origin;j=1-i
 a=next(t['n']for t in interval(boarded,movement[0])if not t['permit'])
 before=interval(a,movement[0])
 shut=next(t['n']for t in before if not any(t['gate']))
 unpin=next(t['n']for t in before if not any(t['pins']))
 after=interval(movement[1],cleared)
 latched=next(t['n']for t in after if t['pins'][j])
 opened=next(t['n']for t in after if t['gate'][j])
 assert pin(at(a-1),i) and a<shut<unpin<movement[0]<movement[1]<latched<opened<cleared
 assert all(braked(t) and t['s']==deck and not t['permit'] for t in interval(a,cleared-1))
 assert all(not any(t['gate'])for t in interval(shut,opened-1))
 assert all(not any(t['pins'])for t in interval(unpin,latched-1))
 assert all(t['aligned'][j]and t['pins'][j]for t in interval(latched,cleared))
 assert pin(at(cleared),j)
 return dict(hold=a,closed=shut,retracted=unpin,locked=latched,opened=opened,cleared=cleared)
initial=read('initial.json');assert initial['fresh']and initial['source']==source
selection=one(initial['selections']);assert selection['accepted']and [selection['before'],selection['after']]==[24,25]
assert mark('meadow','initial')==24 and dry(at(24))and math.hypot(at(24)['p'][0],at(24)['p'][2]-115)<.02
assert at(25)['phase']=='map' and dist(at(24),at(25))>200
entry=mark('selected','arrival');request=mark('call','action')
assert entry==57 and request==355 and dry(at(entry))and dry(at(request))
assert at(request)['call'] and at(request)['button']=='召唤潮汐矿车' and braked(at(request))
assert all(not r['calling'] and r['s']==home and not r['v'] for r in interval(1,request))
assert all(not r['call']for r in data if r.get('button')=='等候站稳')
stick=lines('stick.jsonl');assert all(entry<=s[0]<request and s[3]in('pointerdown','pointermove','pointerup')for s in stick)
assert [e['label'] for e in events if e['event']=='walk']==['lip','ramp','approach','center']
assert all(e['note']['ok']for e in events if e['event']=='walk')
assert read('platform-summary.json')['position']==at(request)['p']
def checkGestures(stick,rows):
 held=False;counts=collections.Counter()
 for n,x,z,op,sx,sz in stick:
  counts[op]+=1
  assert math.hypot(x,z)<1.000001 and math.hypot(sx,sz)<1.000001
  if op=='pointerdown':assert not held;held=True
  elif op=='pointerup':assert held and sx==sz==0;held=False
  else:assert op=='pointermove' and held
  assert rows[n]['n']==n+1 and rows[n]['stick']==[sx,sz]
 assert not held
 return dict(counts)
gestures=checkGestures(stick,data)
assert gestures['pointerdown']==gestures['pointerup']==4 and gestures['pointermove']>0
assert all(r['stick']==[0,0]for r in interval(request,len(data)))
edgeRaw=lzma.decompress((d/'edge-approach.jsonl.xz').read_bytes())
edge=[json.loads(b)for b in edgeRaw.splitlines()]
edgeEvents=lines('edge-events.jsonl')
assert sha(edgeRaw)=='c4b163484354849963a3d1022dc98d0e7989f1b86355fc3537d1af924dcce575'
for e in edgeEvents:
 assert sha(b''.join(edgeRaw.splitlines(keepends=True)[:e['n']]))==e['hash']
assert edgeEvents[0]['hash']==next(e['hash']for e in events if e['event']=='initial')
assert [e['label']for e in edgeEvents]==['meadow','selected']and one(edgeEvents[-1]['note'])['accepted']
assert checkGestures(lines('edge-stick.jsonl'),edge)==dict(pointerdown=1,pointerup=1)
assert all(r['n']==r['solve']==r['restore']==n and not r['bypass']for n,r in enumerate(edge,1))
assert len(edge)==88 and all(r['s']==home and r['v']==0 and not r['calling']for r in edge)
assert edge[-1]['ground'] and not edge[-1]['call']and edge[-1]['p'][1]<at(request)['p'][1]-.6
foot=interval(entry,request)
summary=dict(scope='CPU host, independent test, one diagnostic map jump and no further jump/reload. No hardware FPS.',
 source=source,solves=len(data),sha256=dig.hexdigest(),bodyParent=list(one(list(body))),peer=one(list(peers)),order=one(list(order)),
 identityVerifiedEveryStep=True,guardsEveryStep=[5,2],buffersEveryStep=[1,1],closedReceiverEveryStep=True,solverBypasses=0,
 firstVehicleSample=next(r['n']for r in data if r.get('shell')),diagnosticWarpRailVeto=spans(data,lambda r:not r['barrierClear']),
 edgeOnly=dict(rawSha256=sha(edgeRaw),steps=len(edge),last=edge[-1]['p'],callEnabled=edge[-1]['call'],separateRun=True),
 approach=dict(map=selection,walkM=round(travel(foot,'p'),6),walkXZ=round(travel(foot,'p',True),6),air=spans(foot,lambda r:not r['ground']),inputSamples=len(stick),gestures=gestures,request=request,stand=at(request)['p']),
 stops=[dict(n=e['n'],event=e['event'],name=e['label'],s=e['s'])for e in events if e['event'] in('action','done')],
 airborneWalkingStrictPass=all(r['ground']for r in foot),
 staleRiderOnFoot=spans(data,lambda r:r.get('rider')and not r['busy'] and not r['mounted']))
end=data[-1];summary['last']={k:end.get(k)for k in ['n','phase','p','s','v','ground','cap','busy','mounted','station','arm','gear','call','board','rider','riding','fault']}
last=marks('until:high')
waiting=interval(request,last[0] if last else len(data))
assert all(dry(r) and r['vFoot']<=.1 and dist(r,waiting[0])<.25 for r in waiting)
assert all(r['calling']and r['grant']and not r['board']and r['stop']for r in waiting[1:-1])
assert all(a['s']<=b['s']for a,b in zip(waiting,waiting[1:]))
summary['waiting']=dict(railM=round(travel(waiting,'s'),6),peakStandOffsetM=max(dist(a,waiting[0])for a in waiting),occupied=spans(waiting,lambda r:r.get('occupied')),samples=len(waiting))
if len(data)>=6000:
 ascent=one(spans(waiting,lambda r:r.get('dy',0)>1e-9))
 released=next(r for r in waiting if r.get('side')=='high' and r['permit'])
 crossed=next(r for r in waiting if r['s']>38.737)
 assert released['s']==deck and braked(released)and pin(released,1)and released['level']>58 and released['n']<crossed['n']
 assert ascent[1]<released['n'] and all(r['s']==deck for r in interval(*ascent))
 summary['release']=dict(interlocks=gateSequence(next(t['n'] for t in waiting if t['s']==deck and braked(t)),ascent,released['n'],0),rise=ascent,upSteps=ascent[1]-ascent[0]+1,verticalM=round(released['level'],7),released=released['n'],position=deck,crossedOldReference=crossed['n'],arm=released['arm'],gate=released['gate'],pins=released['pins'],aligned=released['aligned'])
if last:
 hi=one(last);a=at(hi)
 assert a['station']==high and a['board'] and dry(a) and braked(a) and a['s']==maximum and not a['calling']
 assert sw(a,'west')and a['side']=='high'and pin(a,1)
 up=one(spans(waiting,lambda r:r.get('dy',0)>1e-9))
 assert all(r['s']==deck and r['fit'] for r in interval(*up))
 assert abs(sum(r.get('dy',0)for r in waiting)-a['level'])<1e-5
 assert abs(travel(waiting,'s')-(maximum-home))<1e-6 and abs(a['travel']-(maximum-home))<1e-6
 board=marks('board','action')[0];seat=mark('until:seated')
 assert hi<board<seat and at(board)['board']and at(seat)['rider']and at(seat)['mounted'] and not at(seat)['cap']
 assert at(seat)['station']==high and at(seat)['s']==maximum and at(seat)['riding']=='ride'
 assert all(not r['v'] and r['s']==maximum for r in interval(hi,seat))
 assert any(r['riding']=='board'for r in interval(board,seat))
 assert all(not r['mounted'] and not r.get('rider') for r in waiting)
 summary['pickup']=dict(high=hi,station=high,waitingSteps=hi-request,boardPressed=board,seated=seat,boardingSteps=seat-board,
     emptyTravelM=round(a['travel'],6),highS=maximum,deckS=deck,rise=up,riseSteps=up[1]+1-up[0],verticalM=round(a['level'],6),lock=a['lock'],pins=a['pins'],gate=a['gate'],
     firstBody=a['body'],position=at(seat)['p'],reason=a.get('reason'))
if marks('finish:end'):
 assert not marks('until:aligned')and len(marks('board','action'))==len(marks('exit','action'))==len(marks('until:out'))==2
 assert [e['label'] for e in events if e['event']=='action']==['call','board','lift','main','auto','low','exit','board','exit']
 cmd=one(lines('inputs.jsonl'))
 assert [e['label'] for e in events if e['event']=='done']==[op+':'+str(arg) for op,arg,*_ in cmd]
 startDeck,ready,take,descend,dock,signal,main,target,park=[mark(tag)for tag in ('reverse:deck','until:ready','click:lift','until:down','until:dock','reverse:signal','until:main','until:target','reverse:low')]
 leave1,leave2=marks('exit','action');out1,out2=marks('until:out');again=marks('board','action')[1];seat2=mark('until:reseated')
 assert seat<startDeck<=ready<=take<descend<dock<signal<main<target<park<leave1<out1<again<seat2<leave2<out2
 back=interval(seat,park)
 assert all(r['mounted']and r['rider']and r['busy']and not r['cap']and not r['calling'] for r in interval(seat,leave1))
 assert all(x['s']>=y['s'] for x,y in zip(back,back[1:]))
 assert abs(travel(back,'s')-(maximum-home))<1e-6 and abs(at(park)['travel']-at(seat)['travel']+maximum-home)<1e-6
 assert all(at(k)['s']==deck for k in (startDeck,ready,take,descend,dock))
 assert at(take)['upDown']and at(take)['ready']and at(take)['fit']and at(take)['brake']=='brake'and pin(at(take),1)
 assert at(dock)['side']=='low' and pin(at(dock),0)and braked(at(dock))
 assert at(signal)['s']==at(main)['s']==2.55 and not at(signal)['occupied']and sw(at(main),'main')
 assert at(target)['target']==low and at(target)['mode']=='MANUAL'
 # The UI removes target and mode from dataset on arrival. JSON omits undefined values.
 assert at(park)['reason']=='BERTH' and not at(park).get('mode')
 assert at(park)['s']==home and at(park)['gear']==-1 and braked(at(park))and not at(park).get('target') and sw(at(park),'main')
 down=one(spans(back,lambda r:r.get('dy',0)<-1e-9))
 assert down[0]==descend and down[1]-down[0]==up[1]-up[0] and any(r.get('occupied') for r in back)
 assert abs(sum(r.get('dy',0) for r in back)+a['level'])<1e-5
 descent=interval(*down)
 # Seat and the same physical collision shell move vertically together; only numerical precision can separate them.
 delta=[r['p'][1]-r['body'][1]for r in descent]
 assert max(delta)-min(delta)<.05
 assert all(r['rider']and r['mounted']and r['s']==deck and r['fit']and not r['upDown'] for r in descent)
 assert all(r['s']==home and not r['v']and braked(r)and r['station']==low for r in interval(park,len(data)))
 for leave,arrived in [(leave1,out1),(leave2,out2)]:
  assert at(leave)['exit'] and off(at(arrived))and any(r['riding']=='exit'for r in interval(leave,arrived))
 assert all(off(r)for r in interval(out1,again)+interval(out2,len(data)))
 assert any(r['riding']=='board'for r in interval(again,seat2))
 assert all(r['busy']and r['mounted']and r['rider']and not r['cap']and r['riding']=='ride'for r in interval(seat2,leave2))
 assert all(r['gear']==-1 for r in [at(leave1),at(leave2)])and math.dist(at(out1)['p'],at(out2)['p'])<.1
 keys=lines('keys.jsonl');assert all(k[1]=='KeyS'for k in keys)
 assert [n for n,k,pressed in keys if not pressed]==[startDeck,signal,park]
 assert [n for n,k,pressed in keys if pressed]==[seat+5,dock+12,target]
 finish=read('complete.json')
 assert finish['keys']==len(keys)+sum(e['event']=='action'for e in events)==15
 assert finish['body']==at(seat)['shell']and finish['buffers']==[True,True]and finish['peer'].startswith(summary['peer'])
 assert all(r['barrierClear'] and pin(r,0)for r in interval(out1,again)+interval(out2,len(data)))
 assert all(r['barrierClear']==(not r['busy'] and not r['calling']) for r in interval(request,len(data)))
 assert finish['solves']==finish['n']==len(data)and finish['live']and finish['trace']==dig.hexdigest()and finish['source']==source and finish['batches']==1
 summary['return']=dict(interlocks=gateSequence(take,down,dock,1),start=seat,deck=startDeck,ready=ready,liftPressed=take,down=down,downSteps=down[1]+1-down[0],dock=dock,pins=at(dock)['pins'],gate=at(dock)['gate'],
    signal=signal,main=main,target=target,park=park,seatedToParkSteps=park-seat,railM=round(travel(back,'s'),6),verticalM=round(-sum(r.get('dy',0)for r in back),6),
    railUpperM=round(maximum-deck,6),railLowerM=round(deck-home,6),occupied=spans(back,lambda r:r.get('occupied')),seatHeightSpreadM=round(max(delta)-min(delta),7),
    peakCarSpeedMps=round(max(abs(r['v'])for r in back),6),bodyTravel3DM=round(travel(back,'body'),6),signedMeterDelta=round(at(park)['travel']-at(seat)['travel'],6))
 summary['lowStation']=dict(id=low,firstExit=leave1,firstOff=out1,reboard=again,seated=seat2,secondExit=leave2,secondOff=out2,stayedOnFoot=len(data)-out2,stableWait1=again-out1,stableWait2=len(data)-out2,firstSettle=at(again)['p'],lastSettle=end['p'],
    point1=at(out1)['p'],point2=at(out2)['p'],sameCart=at(seat2)['shell']==a['shell'],readyAgain=off(end),direction=at(park)['gear'],braked=True)
bundle=(json.dumps(summary,ensure_ascii=False,indent=2)+'\n').encode()
if '--record' in sys.argv:report.write_bytes(bundle)
else:assert report.read_bytes()==bundle
print(json.dumps({k:summary.get(k)for k in ('solves','sha256','pickup','return','lowStation','staleRiderOnFoot')},ensure_ascii=False))
