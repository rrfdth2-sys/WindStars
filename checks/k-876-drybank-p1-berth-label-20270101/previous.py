"""Independent previous game trace. Confirm the observed movement and preserve the strict landing failure."""
from pathlib import Path
import lzma,sys,hashlib,json
if not __debug__:raise SystemExit('enable assertions')
old=Path(sys.argv[1])if len(sys.argv)>1 else Path(__file__).resolve().parent.parent/'k-876-drybank-p1-shaft-row-20270101'
def read(n):return (old/n).read_bytes()
def sha(b):return hashlib.sha256(b).hexdigest()
assert sha(read('SHA256SUMS'))=='f1ae07f04cf5415e982263b3ae91d6aaf72362eb4472acb0c721a32f4c609008'
for line in read('SHA256SUMS').decode().splitlines():
 h,n=line.split();assert sha(read(n))==h
raw=lzma.decompress(read('stream-001.jsonl.xz'))
assert sha(raw)=='f544e03224e32838de7d75c0bbefa121674f44b3dcfcf38201b2897e7fc84dd3'
s=json.loads(read('summary.json'));rows=list(map(json.loads,raw.splitlines()))
frames=[q for q in rows if q['tag']=='frame']
assert all(q['high']and q['screen']==[800,400]for q in frames)
assert s['offlineWeb']=='c602650d1d2f82a6e2385d0592217864ad2283d9c77285227f16d09b7dd0a48e'
bad,=[q for q in frames if not q['ground']]
first=frames[frames.index(bad)+1]
assert (bad['n'],first['n'])==(98,104)and first['ground'] and s['landingBoundary']['strictEveryDisplaySample']=='FAIL'
press,up,click=[q for q in rows if q['tag']=='touch'and q['id']==18 and q['kind']in ('pointerdown','pointerup','click')]
assert all(q['key']==q['under']=='back'and q['x']==343 and q['y']==359 and q['trusted']for q in (press,up,click))
trip=[q for q in frames if press['n']<=q['n']<=up['n']]
assert all(q['phase']=='ride'and q['ground'] for q in trip)
stop=next(q for q in trip if q['keys']['auto']['text']=='手动停靠')
before=trip[trip.index(stop)-1]
assert (before['n'],stop['n'])==(794,800)
assert all('main'not in q['keys']and 'west'not in q['keys'] for q in (before,stop))
assert before['keys']['auto']['text']=='取消手动停靠' and before['keys']['auto']['w']-stop['keys']['auto']['w']==30
assert before['keys']['back']['x']==343 and stop['keys']['back']['x']==358
assert up['n']==812 and stop['car'][2]==0 and stop['tide'][4]=='brake'
def view(q):
 return dict(step=q['n'],distance=q['car'][1],speed=q['car'][2],label=q['keys']['auto']['text'],width=q['keys']['auto']['w'],
  centers={n:q['keys'][n]['x']for n in ('forward','back','auto','exit')})
print(json.dumps(dict(commit='7617ec1cc7b7bfa5aba92cd1d71b3831703d5901',scope='Earlier 800x400 Web, central touch only, separate run',
 sha256=sha(raw),web=s['offlineWeb'],source=s['source'],strictEveryDisplaySample='FAIL',
 landing=[{n:q[n]for n in ('n','p','ground','anim','hp')}for q in (bad,first)],
 start=view(trip[0]),lastLong=view(before),firstShort=view(stop),backCenterMovePx=15,releasedAt=[up['x'],up['y']],clicked=click['key'],
 edgeTest='NOT RUN in prior game'),ensure_ascii=False,indent=1))
