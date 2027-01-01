"""Offline reader for current integration only. Preserve 692fa1d dock assertions on all CPU observations."""
import os,sys,re,math,lzma,hashlib,json
from pathlib import Path
if not __debug__:raise SystemExit('enable assertions')
home=Path(__file__).resolve().parent
read=lambda k:json.loads((home/k).read_bytes())
h=lambda k:hashlib.sha256((home/k).read_bytes()).hexdigest()
xz=lambda a,b:math.hypot(a[0]-b[0],a[2]-b[2])
build=read('build.json')
source=build['source'];web=build['manifest']
identity=read('cpu-identity.json')
assert identity['stepsVerified']and identity['source']==source and identity['web']==web and not identity['browser']and identity['empty']
assert identity['commands']==h('control.js') and identity['program']==h('control.py')
assert identity['template']=='35334c61974df66b70268cd32ac22f077dd8cda2bb16c82ff4ce9ecc48fe1059'
assert identity['bindings']=='6947439fd1b1f4ea1d7ec42f60653956204ce943ef9751c9a719b1dffe0cc469'
start=read('cpu-start.json');end=read('cpu-end.json')
assert start['menuLayers']==['L-2','L-1','L0','L+1','L+2']
def lines(k):return list(map(json.loads,(home/k).read_bytes().splitlines()))
buf=lzma.decompress((home/'cpu-steps.jsonl.xz').read_bytes())
raw={'frames':{'sha256':hashlib.sha256(buf).hexdigest()}}
assert raw['frames']['sha256']==identity['stepsSHA']
rows=buf.splitlines(keepends=True)
assert all(r.endswith(b'\n')for r in rows)
frames=list(map(json.loads,rows))
events,changes,sticks=[lines('cpu-'+k+'.jsonl')for k in ('guard','changes','gestures')]
assert start['fresh'] and start['source']==end['source']==source
assert end['through']==end['solves']==len(frames) and end['hash']==raw['frames']['sha256']
assert end['count']==3 and end['live'] and not end['dialog'] and not end['buttons']
digest=hashlib.sha256()
index={}
for n,(row,q)in enumerate(zip(rows,frames),1):
 digest.update(row);index[n]=digest.hexdigest()
 assert q['n']==n==q['solve']==q['restore'] and q['identity'] and not q['bypass']
 assert q['guard']==[5,2] and q['buffers']==[1,1] and q['noPublic']
 assert not q['calling'] and q['hp']==100 and not q['flight'] and not q['glide']
 assert q['v']==0 and q['s']==frames[0]['s'] and q['load']==frames[0]['load']
 if q['mounted']:assert q['busy'] and not q['cap'] and not q['board']
for e in events:
 assert e['hash']==index[e['n']] and e['state']['n']==e['n']
 proof=e['save']
 assert proof['protected'] and proof['compatible'] and proof['writable'] and proof['quality']==2 and not proof['adaptive']
 for k in ('main','legacy','samePrefs'):assert re.fullmatch('[0-9a-f]{64}',proof[k])
 assert proof['samePrefs']==start['save']['samePrefs']

 assert proof['data']==proof['slot']==start['save']['data'] and proof['legacy']==start['save']['legacy']
assert len(changes)==1 and changes[0]['n']==1 and changes[0]['values']==start['save']['data']
assert [a['name'] for a in events]==['platform-confirm','platform-arrived','press-board','after-board','in-seat-confirm','in-seat-denied',
 'still-in-seat','press-exit','after-exit','on-foot','on-foot-confirm','on-foot-arrived']
select,arrived,board,on,asked,refused,still,exitKey,out,walked,second,done=events
assert len(frames)==254
assert [q['n']for q in events]==[28,61,61,119,119,119,133,133,191,221,221,254]
assert [q['dialog']for q in events]==[True,False,False,False,True,True,False,False,False,False,True,False]
assert [select[k]for k in ('layer','x','z')]==['L-2',-90.02,-198.24]
assert [asked[k]for k in ('layer','x','z','text')]==[second[k]for k in ('layer','x','z','text')]==['L0',0,115,'传送至 L0 · X 0.0 / Z 115.0']
assert arrived['delta']==done['delta']==1 and refused['delta']==0
assert asked['hash']==refused['hash'] and asked['state']==refused['state'] and asked['save']==refused['save']
assert refused['text']=='请先停靠，正常下车并走回站台'
assert board['state']['board'] and on['state']['mounted'] and still['state']['mounted'] and exitKey['state']['exit']
assert out['state']['board']and out['state']['cap']and out['state']['ground']and out['state']['barrierClear']
assert all(q['save']['layer']=='L-2'for q in events[1:-1])
assert done['save']['layer']=='L0' and done['save']==end['save']
assert end['p']['ground'] and end['p']['cap'] and not end['p']['busy']and xz(end['p']['p'],[0,0,115])<.15
phaseRuns=[]
for q in frames:
 n=q['n']
 k=q['riding']
 if not phaseRuns or phaseRuns[-1][0]!=k:phaseRuns.append([k,n,n])
 phaseRuns[-1][-1]=n
 assert (q['cap'] and q['barrierClear'])==(not (62<=n<=164))
 assert q['cap']==q['barrierClear'] and q['mounted']==(k=='ride')
 assert q['peer']==frames[0]['peer'] and not q['wet'] and not q['swim']
 if 33<=n<=221:
  assert q['telemetry'] and q['live'] and not q['fault'] and q['station']=='m02.tide-ledge.b' and q['lock']=='main'
  assert q['shell']==board['state']['shell'] and q['ground'] and not q['air'] and q['layer']=='L-2'
 if k=='ride':assert q['exit'] and not q['board']
 if 94<=n<=221:assert q['rider'] and q['side']=='low' and q['brake']=='brake'
assert phaseRuns==[['',1,32],['walk',33,61],['board',62,92],['ride',93,133],['exit',134,164],['walk',165,222],['',223,254]]
assert [k[0]for k in sticks]==list(range(191,209))
assert [k[5]for k in sticks]==['pointerdown']+['pointermove']*16+['pointerup']
assert all(u[6]<-.5 and abs(u[7])<.01 for u in sticks[:-1]) and sticks[-1][6:]==[0,0]
assert second['state']['stick']==[0,0] and second['state']['rider'] and not second['state']['mounted'] and second['state']['barrierClear']
assert xz(walked['state']['p'],out['state']['p'])==walked['distance'] or abs(walked['distance']-xz(walked['state']['p'],out['state']['p']))<1e-8
assert .3<walked['distance']<1.5 and walked['state']['p'][0]<out['state']['p'][0]-.3
assert all(v['save']==board['save']for v in events[1:-1])

assert start['spawn']['ground'] and start['spawn']['l']=='L0'
cpu=dict(scope='Hosted CPU, first-party chooseSpot callback, handlers, Rapier. No browser touches.',verified=True,solves=len(rows),sha256=end['hash'],layers=start['menuLayers'],spawn=start['spawn']['p'],station=board['state']['station'],stationPos=arrived['state']['p'],cart=board['state']['load'],collider=board['state']['shell'],seated=93,denied=refused['n'],message=refused['text'],unchangedOnRefusal=True,walkXZ=walked['distance'],phaseRanges=phaseRuns,restored=165,stillStaleRiderDiagnostic=True,retainedOriginalProgress=True,legacyStable=True,returnedXYZ=end['p']['p'],buffersAllTrue=True,railTravel=0,publicRoute=False)
lease=read('lease.json');app=read('launcher.json');log=lines('smoke.jsonl')
assert lease['candidate']==web and lease['driver']==h('smoke.mjs') and lease['build']==h('launcher.json')
assert lease['exclusive'] and lease['started'] and lease['attempts']==1 and lease['exit']==124
assert [e['tag']for e in log]==['boot','opened','meadow','tap','touch','touch','touch','tap','touch','touch','touch','menu','tap','hold','closed']
boot,opened,meadow=log[:3];menu,close,stop,closed=log[-4:]
assert boot['profile']==app['profile'] and boot['launcher']==app['launcher'] and boot['web']==web and boot['fresh'] and boot['high']
assert opened['fresh']and opened['entry'] and opened['css']and opened['onlyExpected'] and opened['freshPath']and not opened['exportsMade']
assert closed['closed']and closed['disconnected']and closed['onlyExpected']and closed['freshPath']and not closed['exportsMade']
def visible(v):return v['hit']and v['inView'] and not v['disabled']
for s,key,what in [(3,'settings','#settings'),(7,'SUMMARY','#content > summary')]:
 t=log[s];assert t['sel']==what and t['active']
 p=log[s+1:s+4]
 assert [v['kind']for v in p]==['pointerdown','pointerup','click']
 assert len(set(v['id']for v in p))==1
 for v in p:assert v['trusted']and v['key']==key==v['hit'] and v['device']=='touch' and (v['x'],v['y'])==(t['x'],t['y'])
for q in [meadow,menu]:
 assert q['ground'] and q['phase']=='walk' and q['avatar']=='true' and q['health']=='100%' and q['cart'][2]==0 and q['level'].startswith('L0')
 assert q['quality']==2 and not q['adaptive'] and q['hasWebGL'] and q['hasLabelCSS'] and q['worldReady']=='1' and q['coarse']and q['size']==[800,400,800,400]
 assert q['solver']==[q['n'],q['n'],0]and q['buffers']==[True,True]and q['guard'][1:]==[5,2] and not q['unsafe']
assert all(visible(meadow[k])and not menu[k]['hit'] for k in ('gear','attack','stick'))
assert menu['details']and menu['gearOpen']and not meadow['gearOpen']
assert all(visible(menu[k])for k in ('export','import')) and [menu[k]['label']for k in ('export','import')]==['导出存档','导入存档']and not menu['backup']
assert close['sel']=='#close'and stop['ms']>=475000 and 'has been closed'in stop['reason']
webTest=dict(scope='Fresh integrated high Chromium, landscape touch, software WebGL2',entry=True,primary=True,secondary=True,attempts=1,source=source,web=web,raw=h('smoke.jsonl'),steps=[meadow['n'],menu['n']],high=True,buttonsVisible=True,underlyingControlsBlocked=True,events=6,closed=True,overall='HOLD',limitS=475,stop='Timed out during tap on Close. No observed close event. Map, boarding, export and import execution NOT RUN in this browser.')
assert read('restore.json')['web']==web and read('restore.json')['independentRestore'] and read('restore.json')['rollback']
assert read('comparison.json')['production']==web and read('comparison.json')['jsIdenticalAfterReplacingOnlyEmittedFilenames']==30
assert len(read('entry-check.json')['modifiedCopiesRefused'])==6 and read('entry-check.json')['refusedLinkedTestProfile']
for k,v in read('package.json').items():
 d=read('readback.json')[k];assert all(d[j]==v[j] for j in v) and d['readBack'] and d['verifiedUnpackedMembers'] and d['verifiedIdentityAndVersion']
print(json.dumps(dict(cpu=cpu,integratedWeb=webTest,hardware='NOT RUN',android='NOT RUN'),indent=1,ensure_ascii=False))
