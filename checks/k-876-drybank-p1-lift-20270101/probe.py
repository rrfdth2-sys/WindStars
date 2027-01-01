"""Independent earlier HOLD proof, not part of the measured lift route."""
from pathlib import Path
import hashlib,json,lzma,re,sys
if not __debug__:raise SystemExit('enable assertions')
root=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def read(k):return (root/k).read_bytes()
if len(sys.argv)==2:
 work=Path(sys.argv[1]);data=(work/'lift.jsonl').read_bytes()
 record=(work/'lease.json').read_bytes()
 assert sha(data)=='98bbaf006824600baa09cf19f5547a25597078b5c2dc061dba7cbcf560fde3e7'
 assert not re.search(rb'(/(?:workspace|home|Users|tmp)/|libfile_|file://|https?://|-----BEGIN|[A-Za-z0-9_.-]+@[\w.-]+\.\w+|"payload":|\.save\.2|Profile/)',data+record)
 with (root/'probe.jsonl.xz').open('xb')as f:f.write(lzma.compress(data,preset=6))
 with (root/'probe-lease.json').open('xb')as f:f.write(record)
data=lzma.decompress(read('probe.jsonl.xz'))
ticket=json.loads(read('probe-lease.json'))
assert sha(data)=='98bbaf006824600baa09cf19f5547a25597078b5c2dc061dba7cbcf560fde3e7'
assert ticket['driver']==sha(read('lift.mjs')) and ticket['identity']==sha(read('identity.json'))
assert ticket['started'] and ticket['attempts']==1 and ticket['exclusive']and ticket['exit']==2
rows=list(map(json.loads,data.splitlines()))
def get(k):return [q for q in rows if q['tag']==k]
def one(k):r,=get(k);return r
frames=get('frame');p={r['n']:r for r in frames};t=get('touch')
assert one('opened')['fresh'] and one('opened')['p1']and not one('opened')['prior']
assert one('closed')['closed']and one('closed')['disconnected']and not one('closed')['errors']
assert not get('navigation')and not get('key')and not get('runtime')
assert all(r['trusted']and r['pointer']=='touch'for r in t)
assert one('hold')['reason']=='stopped before signal-out' and not get('complete')
assert all(r['high']and r['screen']==[800,400]and r['solver']==[r['n'],r['n'],0]and all(r['closed'])and all(r['buffers'])for r in frames)
assert [q['key']for q in t if q['kind']=='pointerdown']==['map','L-2','chartIn','chartIn','atlas','ws-land','board','forward']
down,got,up,lost,click=[q for q in t if q['id']==9]
assert [e['kind'] for e in [down,got,up,lost,click]]==['pointerdown','gotpointercapture','pointerup','lostpointercapture','click']
assert all((r['x'],r['y'])==(304,359) for r in [down,got,up,lost,click])
assert down['key']==down['under']==up['key']=='forward' and up['captured'] and not click['off']
assert up['under']==click['key']==click['under']=='auto'and click['label']=='手动停靠'
assert down['n']==194 and up['n']==click['n']==554
assert p[194]['keys']['forward']['x']==304 and p[554]['keys']['forward']['x']==184 and p[554]['keys']['auto']['x']==307
first=next(r for r in frames if r['car'][1]==2.55 and r['car'][2]==0)
assert first['n']==344 and one('stop-signal-out')['n']==536
assert all(r['car'][1:3]==[2.55,0] and r['tide'][4:6]==['power','BERTH']and r['turn']=='main' and r['phase']=='ride' for r in frames if r['n']>=first['n'])
def brief(x):return {k:x[k]for k in ['n','id','key','under','label','kind','x','y','trusted','captured']}
print(json.dumps(dict(status='HOLD. Independent early close before post-release brake verification',sha256=sha(data),frames=len(frames),first=frames[0]['n'],last=frames[-1]['n'],wallS=ticket['elapsedS'],firstAtSignal=first['n'],limitMarker=one('stop-signal-out')['n'],atRestBeforeUp=first['car'],armBeforeUp=first['tide'][4],forwardCenterBeforeAfter=[304,184],manualStopCenterAfter=307,evidence=list(map(brief,[down,up,click])),postClickUI='NOT RUN. No later display observation',unexpectedClick=True,routeOrLiftGrantedByThatClick='not observed'),ensure_ascii=False,indent=1))
