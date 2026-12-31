"""Offline audit. With --seal RUN, copy only allowlisted redacted records from this test."""
import json,sys,math,hashlib,re
from pathlib import Path
from rebuild import prior,read,source,web,h,sha
assert __debug__
home=Path(__file__).resolve().parent
parent=home.parent/prior
assert h(parent/'collect.py')=='6852fa000345d968501b8dcf2c08c20beb002bd15b1af62a24699f9d4fc0fae1'
assert h(parent/'audit.py')=='9c45ee84478178afa494e9c519c0bef653fabeb3ea5df475ccbe57512392ee86'
sys.path.insert(0,str(parent))
from collect import dump,put,seal
from audit import trace,xz
d=home/'guard'
if sys.argv[1:]:
 assert sys.argv[1]=='--seal' and len(sys.argv)==3
 root=Path(sys.argv[2]).resolve()
 assert read(root/'identity.json')['stepsVerified']
 d.mkdir(exist_ok=True)
 for name in ['identity.json','start.json','end.json']:put(d/name,(root/name).read_bytes())
 summary={}
 for key,k in [('frames','steps'),('events','guard'),('changes','changes'),('touch','gestures')]:
  data=(root/(k+'.jsonl')).read_bytes()
  summary[key]=seal(d,key,data)
 dump(d/'streams.json',dict(streams=summary,log=sha(root.with_suffix('.log').read_bytes())))
identity=read(d/'identity.json')
assert identity['archive']==read(home/'archive.json')['sha256']
assert identity['stepsVerified'] and identity['source']==source and identity['web']==web and identity['deps']==3234
assert identity['empty'] and not identity['browser'] and identity['bindings']==read(home/'run/identity.json')['bindings']
assert identity['commands']==h(home/'dock.js') and identity['program']==h(home/'dock.py')
raw=read(d/'streams.json')['streams']
def lines(k):
 a=raw[k]
 buf=b''.join(trace(d,x)for x in a['parts'])
 assert len(buf)==a['bytes'] and sha(buf)==a['sha256']
 z=buf.splitlines(keepends=True)
 assert len(z)==a['rows'] and all(x.endswith(b'\n')for x in z)
 return z
rows=lines('frames')
frames=[json.loads(x)for x in rows]
events=list(map(json.loads,lines('events')))
changes=list(map(json.loads,lines('changes')))
sticks=list(map(json.loads,lines('touch')))
start,end=read(d/'start.json'),read(d/'end.json')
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
summary=dict(scope='Separate stopped-car rejection and permission check using the downloaded source and its offline dependencies. No rendering or named marker count.',
 status='PASS',steps=len(rows),sha256=end['hash'],source=identity['source'],web=identity['web'],archive=identity['archive'],inputs=identity['deps'],
 station=board['state']['station'],stationPos=arrived['state']['p'],board=board['n'],seated=93,refused=refused['n'],message=refused['text'],target=[asked[k]for k in ('layer','x','z')],
 protected=True,saveUnchangedAtRefusal=True,legacyStable=True,phaseRanges=phaseRuns,stationary=True,bodyStable=True,railMetres=0,exit=exitKey['n'],groundControl=165,
 walkXZ=walked['distance'],sameRequest=second['n'],finalGround=done['n'],finalXYZ=done['state']['p'],originalProgress=True,staleLiftSnapshotAtSecondRequest=True,boardOfferedOnFoot=True,
 notes='A stale lift rider diagnostic is visible after exit. The real ride state, capsule, reboard offer and travel permission have recovered. No long route, reload or physical device here.')
dump(home/'guard.json',summary)
print(json.dumps(summary,ensure_ascii=False))
