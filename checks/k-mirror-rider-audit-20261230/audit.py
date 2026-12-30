"""Independent offline audit of the main session and separate station-entry attempts."""
from pathlib import Path
import math,sys,json,lzma,itertools,collections,hashlib
assert __debug__
d=Path(__file__).resolve().parent
def read(k):return json.loads((d/k).read_bytes())
def lines(k):return list(map(json.loads,(d/k).read_bytes().splitlines()))
def sha(b):return hashlib.sha256(b).hexdigest()
def blobs(k):
 seq=sorted(d.glob(k+'-???.jsonl.xz'))
 assert seq
 for i,p in enumerate(seq,1):
  assert p.name=='%s-%03d.jsonl.xz'%(k,i)
  yield from lzma.decompress(p.read_bytes()).splitlines(keepends=True)
def spans(rows,pred):
 return [(z[0]['n'],z[-1]['n'])for k,g in itertools.groupby(rows,pred) if k and(z:=list(g))]
def segment(a,b):return raw[a:b+1]
def metres(a,b,key='p',step=1):
 return round(sum(math.dist(x[key][::step],y[key][::step]) if key!='s' else abs(x[key]-y[key])for x,y in zip(raw[a:b],raw[a+1:b+1])),6)
def pose(x):return x['p']
def off(t):return t['cap']and not t['busy']and not t['mounted']and not t['calling']and t['barrierClear']
def platform(t):return off(t)and t['board']and t['ground']and t['station']=='m02.tide-ledge.b'and t['riding']=='walk'and not t['upDown']and not t['exit']
def locked(t):return t['seated']==t['lock']=='main'and t['proved']and not t['moving']and not t['pending']
def car(t):return t['mounted']and t['busy']and not t['cap']and t['riding']=='ride'and not t['barrierClear']
def berth(r):return r['s']==home and not r['v'] and r['arm']=='brake'and locked(r)
def eq(k,a,b):assert a==b,(k,a,b)
def dense(b):
 v=list(map(json.loads,b.splitlines()))
 assert all(r['n']==r['restore']==r['solve']==n and not r['bypass']for n,r in enumerate(v,1))
 return v
events=lines('events.jsonl')
assert all(v['event']not in ('resume','not-ready')for v in events)
expect=lines('inputs.jsonl')
assert len(expect)==1
eq('actions',[v['label']for v in events if v['event']=='done'],[e[0]+':'+str(e[1])for e in expect[0]])
eq('labels',[v['label']for v in events if v['event']=='action'],['board','auto','low','exit','board','exit','call','call','stop-tide'])
h=hashlib.sha256();by=collections.defaultdict(list);raw=[None]
for e in events:by[e['n']].append(e)
assert [e['n'] for e in events]==sorted(e['n']for e in events)
for n,b in enumerate(blobs('steps'),1):
 h.update(b);r=json.loads(b);raw.append(r)
 for e in by[n]:
  assert e['hash']==h.hexdigest() and e['p']==r['p'] and e['s']==r['s'] and e['v']==r['v']
 assert n==r['n']==r['solve']==r['restore']and r['identity']and not r['bypass']
 assert r['hp']==100 and not any(r[k]for k in ['flight','glide','wet','wall','sourceBlocked','donor'])
 assert r['buffers']==[1,1]and r['receiver']==[True]*5 and r['guard']==[5,2]and r['active']==106+r['wake']-r['retire']
 assert r['load']=='m02.ridge-tide'and not r['upDown']and not r.get('dy')and not r.get('owner')
 assert r['cap']!=r['busy']and r['barrierClear']==(not r['busy']and not r['calling'])
 if r['r']:
  assert r['telemetry'] and r['live']and r['line']=='m02.ridge-tide.loaded' and r.get('fault')in ('','user-stop')
  assert r['rider']==r['lastRider'] if r.get('rider')is not None else r['lastRider']is None
 if n>1:
  prior=raw[-2]
  if n!=25:assert math.dist(pose(r),pose(prior))<.30
  assert abs(r['s']-prior['s'])<=1.15/60+1e-6
  if prior['shell']:assert (r['shell'],r['parent'])==(prior['shell'],prior['parent'])
  assert r['liftWrites']-prior['liftWrites']in(0,1)
  if r['liftWrites']==prior['liftWrites']:assert r['rawLift']==prior['rawLift']
arr=raw[1:];final=read('complete.json');start=read('initial.json');site=read('platform-summary.json')
eq('digest',h.hexdigest(),'638c4b3cddb893a0b1155b430e515b450db91d91ed1cd5779de11fe8ed638bd4')
assert final['n']==final['solves']==len(arr)==events[-1]['n']==6269 and final['trace']==h.hexdigest()
assert final['live']and final['fresh']and final['batches']==1 and final['source']==start['source']==read('sources.json')['tree']
assert final['body']==raw[307]['shell'] and final['peer'].startswith(raw[307]['peer'])
assert len({(r['peer'],r['trackOrder'])for r in arr})==1
assert start['fresh']and len(start['selections'])==1 and start['selections'][0]=={'button':'windstars.base.network.tide','before':24,'after':25,'accepted':True,'notice':'潮汐祭场 · L-2'}
assert math.dist(raw[24]['p'][::2],[0,115])<.03 and math.dist(raw[67]['p'],[-97,-26,-201])<.10
assert site['layer']=='L-2'and site['position']==raw[307]['p']
home=raw[1]['s'];assert abs(home-1.8)<1e-6
assert all(r['s']==home and not r['v']for r in segment(1,351))
assert all(platform(raw[i]) and berth(raw[i])for i in [307,717,765,1251,1263,1339,1387])
assert raw[501]['s']==2.55 and locked(raw[501])and not raw[501]['v']
assert raw[515]['target']=='m02.tide-ledge.b' and raw[515]['mode']=='MANUAL'
assert all(berth(raw[i])and raw[i]['gear']==-1 for i in [673,685,717,765,1263,1307,1339,1387,6157])
assert metres(351,501,'s')==metres(515,673,'s')==.75
assert spans(arr,lambda r:r['mounted'])==[(339,685),(1295,1307)]
assert spans(arr,lambda r:r['riding']=='exit')==[(686,716),(1308,1338)]
assert spans(arr,lambda r:r['riding']=='board')==[(308,338),(1264,1294)]
assert all(car(t) for t in segment(339,685)+segment(1295,1307))
assert all(off(t) for t in segment(717,1263)+segment(1339,6157))
assert [n for n in range(2,len(raw))if raw[n]['saves']!=raw[n-1]['saves']]==[308,717,1264,1339]and final['saves']==4
# Compare the stub DOM's observed writes to actual vehicle updates, not to the UI's grouping.
updates=spans(arr,lambda r:r['liftWrites']>(raw[r['n']-1]or{}).get('liftWrites',0))
assert updates==[(340,685),(1296,1307),(6193,6233)]
assert raw[339]['mounted']and raw[339]['lastRider']is None
assert spans(arr,lambda r:r['lastRider']is True)==[(340,6192)]
assert spans(arr,lambda r:r['lastRider']is False)==[(6193,6269)]
stale=spans(arr,lambda r:r['lastRider']is True and not r['busy'])
assert stale==[(717,1263),(1339,6192)]
assert all(r['liftWrites']==346 for r in segment(685,1295))
assert all(r['liftWrites']==358 for r in segment(1307,6192))
assert len({r['rawLift']for r in segment(1307,6192)})==1
assert all(r['s']==home and not r['v'] for r in segment(673,6193))
assert all(r['s']==home and not r['v']and not r['mounted']for r in segment(1387,6193))
assert all(r['ore'] and r['support']for r in segment(3018,3300))
assert spans(arr,lambda r:r['ore'])==[(3018,3300)]
assert abs(metres(3017,3313)-18.9)<.01 and metres(3017,3313,'p',2)<.01
assert all(r['ground']and off(r)and r['call']and r['foot']=='ready' for r in [raw[6157],raw[6192]])
assert raw[6157]['button']=='原地换向' and raw[6192]['button']=='召唤潮汐矿车'
assert raw[6180]['gear']==raw[6192]['gear']==1 and berth(raw[6180])
assert spans(arr,lambda r:r['calling'])==[(6158,6179),(6193,6232)]
assert all(not r['lastRider']and r['grant']and r['calling']and r['stop']and not r['board'] for r in segment(6193,6227))
assert raw[6227]['stop'] and raw[6227]['v']>0 and raw[6227]['s']>home+.10
assert all(r['s']==raw[6233]['s'] and not r['v']and r['arm']=='brake'and r['fault']=='user-stop'and not r['grant'] and not r['calling']for r in segment(6233,6269))
assert all(r['pins']==r['gate']==[True,False] and r['side']=='low' and r['lift']=='dock' and locked(r) for r in arr if r['r'] and r.get('lift'))
keys=lines('keys.jsonl')
eq('input count',final['keys'],len(keys)+len([e for e in events if e['event']=='action']))
assert [x for x in keys if x[1] in ('KeyW','KeyS')]==[[351,'KeyW',True],[501,'KeyW',False],[515,'KeyS',True],[673,'KeyS',False]]
assert {x[1] for x in keys}=={'KeyW','KeyS','Space','ShiftLeft','KeyF'}
assert [x[0] for x in keys if x[1]=='Space' and x[2]]==[198,1160]
assert [x[0] for x in keys if x[1]=='KeyF' and x[2]]==[3017]
pressed=set()
for n,k,v in keys:
 assert v==(k not in pressed)
 if v:pressed.add(k)
 else:pressed.remove(k)
assert not pressed
held=False;stick=collections.Counter()
for b in blobs('stick'):
 n,x,z,op,sx,sz=json.loads(b)
 stick[op]+=1
 assert math.hypot(x,z)<1.000001 and math.hypot(sx,sz)<1.000001
 if op=='pointerdown':assert not held;held=True
 elif op=='pointerup':assert held and sx==sz==0;held=False
 else:assert op=='pointermove'and held
 if op!='pointerup':assert raw[n+1]['stick']==[sx,sz]
assert not held and stick.total()==4605
# Independently bracket the initial map and walking cases. They do not extend the route.
def extra(name,key='steps'):return lzma.decompress((d/(name+'-'+key+'.jsonl.xz')).read_bytes())
tap=extra('tap');edge=extra('edge');recheck=extra('recheck')
eq('tap',sha(tap),'f4a17a45dcfaa75de2fa469d6029bc201f285fed26f9bbc3698ca5d88e448449')
eq('edge',sha(edge),'de5c77fb0843c5f8659907161845b677dc69f50efeffd5cd4f4d4e8500efaa32')
eq('recheck',sha(recheck),'0fe0a3593233692403f2c602f64c59ce21857aa4b1ad1cf16d454719c58d1493')
assert recheck.startswith(tap)
caseA=dense(tap);caseB=dense(edge);caseC=dense(recheck)
assert [len(caseA),len(caseB),len(caseC)]==[57,187,300]
assert all(t['s']==home and not t['v']and not t['calling']and not t['mounted']and not t['liftWrites'] for t in caseA+caseB+caseC)
assert all(not r['ground']and r['air']for r in caseC[25:257])
assert caseC[56]['p']==caseC[176]['p'] and caseC[176]['anim']=='fall'
assert caseC[176]['p'][1]-raw[717]['p'][1]>8.9 and math.dist(caseC[176]['p'],caseC[256]['p'])>1.8
assert caseC[-1]['ground']and math.dist(pose(caseC[-1]),[-97,-26,-201])<.10
assert caseB[174]['wall']and caseB[-1]['ground']and not caseB[-1]['board']
for tag in ('tap','edge','recheck'):
 b=extra(tag).splitlines(keepends=True)
 for e in map(json.loads,extra(tag,'events').splitlines()):
  assert sha(b''.join(b[:e['n']]))==e['hash']
summary=dict(scope='CPU physics and original controls with simulated DOM; one legal map action at start; no continuous Web claim',
 trace=h.hexdigest(),solves=len(arr),source=final['source'],events=len(events),keys=len(keys),stick=stick,
 shell=raw[307]['shell'],parent=raw[307]['parent'],peersConstant=True,guards=[5,2],buffers=[1,1],bypass=0,
 stair=dict(approachStep=67,firstBoard=307,firstJump=198,secondJump=1160,strictFootContact=False),
 local=dict(railOutM=metres(351,501,'s'),railBackM=metres(515,673,'s'),seated=[339,1295],exit=[685,1307],foot=[717,1339],saved=[308,717,1264,1339],loopM=metres(765,1263),loopXZ=metres(765,1263,'p',2)),
 returnToHigh=dict(start=1387,end=6157,travel3dM=metres(1387,6157),travelXZM=metres(1387,6157,'p',2),beforeCarrierM=metres(1387,3017),oreLiftM=metres(3017,3313),oreMoving=[3018,3300],afterCarrierM=metres(3313,6157),airSteps=spans(segment(1387,6157),lambda r:not r['ground'])),
 rawRider=dict(firstSeatedNoSample=339,publicationWindows=updates,trueRange=[340,6192],staleWhileNotBusy=stale,idleWritesAfterExit=[0,0],lastWriteCount=raw[-1]['liftWrites'],turnStillTrue=True,firstFreshFalse=6193),
 turnAndCall=dict(turn=6157,aligned=6180,requested=6192,granted=6193,stop=6227,stopped=6233,stoppedS=raw[6233]['s'],held=36,travelM=metres(6192,6269,'s')),
 separateAttempts=dict(spot=[-90.02,-198.24],firstFailedAt=57,flatWalkFoot=caseB[-1]['p'],wallAt=175,repeatNoGround=[26,257],recheckStationary=caseC[176]['p'],afterMoving=caseC[256]['p'],recoveredNamedMarker=caseC[-1]['p'],sameRoute=False))
# Stored operating record from the only browser run, with no profile or raw save.
web=read('web.json')
assert sha((d/'web.json').read_bytes())=='a2acc9cebb14cb4e5ac381d3fa4e7893c56ef405f7a1fddc80a60617781788a0'
assert web['apk']==read('sources.json')['archive']and web['platformHash']==site['sha']
assert not web.get('hold') and not web['errors']and not web['missing']and len(set(web['loads']))==89
def ev(k):return [e for e in web['events'] if e['name']==k]
def one(k):
 rows=ev(k)
 assert len(rows)==1,k
 return rows[0]
assert [r['doc']for r in ev('page')]==[1,2] and all(r['entry']for r in ev('page'))
assert len(ev('ready'))==2 and all(r['ready']=='1' and r['q']==2 and not r['auto']and r['coarse']and not r['glLost']for r in ev('ready'))
def touch(doc,key):
 t=[r for r in web['touch'] if r['doc']==doc and r['key']==key]
 eq('touch',[r['event']for r in t],['pointerdown','pointerup','click'])
 assert all(r['trusted'] and r.get('pointer')=='touch'and not r.get('off')for r in t)
 return t[-1]['n']
for k in ['settings','SUMMARY','importSave','confirm']:touch(1,k)
assert any(r['event']=='change'and r['key']=='saveFile'and r['trusted']for r in web['touch'])
board,leave,openMap,jump=[touch(2,k)for k in ['board','exit','map','windstars.base.network.tide']]
foot,riding,back=map(one,['foot','seated','back'])
assert foot['n']<=board<riding['n']<=leave<back['n']<=openMap<=jump
def control(t,k):return any(x[0]==k and not x[1] for x in t['buttons'])
for t in (foot,riding,back):
 assert t['n']==t['solve']==t['restore']and not t['bypass']and not t['fallback']and t['high'] and t['sealed']
 assert t['station']=='m02.tide-ledge.b'and t['active']=='m02.ridge-tide'and t['stock'][1]==home and t['stock'][2]==0
 assert t['tide']['body']==foot['tide']['body'] and t['tide']['live']and not t['tide']['fault']and t['tide']['arm']=='brake'
 assert not t['foreign']and t['saved']['layer']=='L-2' and t['saved']['sameRegion']and not control(t,'lift')
 assert t['buffers']==[True,True]and all(t['receiver']) and t['guard']==[5,2]
for t in (foot,back):
 assert t['phase']=='walk'and not t['busy'] and t['ground']and t['cap']and control(t,'board')and not control(t,'exit')
assert riding['busy'] and riding['phase']=='ride'and not riding['cap']and control(riding,'exit')and not control(riding,'board')
assert riding['rider']and back['rider']and back['release']['cap']and back['release']['id']==back['station']
assert math.dist(foot['p'],site['position'])<.10 and math.hypot(*riding['saved']['delta'])<.1
delta=[x-y for x,y in zip(back['release']['p'],foot['p'])]
assert math.dist(delta,back['saved']['delta'])<.10 and math.hypot(*back['saved']['delta'])>.12
landed=one('after')
assert landed['prefix'] and landed['lockedOut']==1 and not landed['busy']and landed['ground'] and math.dist(landed['p'],[-97,-26,-201])<.10
assert one('end')['notEndToEnd']
names=read('key-scope.json')
assert names['other']==['windstars.u01-g-copy-v2.wayfinding.1'] and names['gameKeys']==3
summary['web']=dict(version=web['version'],profile='separate synthetic',doc2Steps=landed['steps'],board=board,exit=leave,ride=riding['n'],onFoot=back['n'],staleRider=back['rider'],saveDelta=back['saved']['delta'],savedShiftM=round(math.hypot(*back['saved']['delta']),5),map=openMap,travel=jump,tide=landed['p'],otherPreference=names['other'],endToEnd=False)
content=(json.dumps(summary,ensure_ascii=False,indent=2)+'\n').encode()
if '--record' in sys.argv:(d/'metrics.json').write_bytes(content)
else:assert (d/'metrics.json').read_bytes()==content
print('OK',h.hexdigest(),len(arr),updates,summary['returnToHigh']['travel3dM'],summary['web']['savedShiftM'])
