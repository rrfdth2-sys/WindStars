"""Read only the old, already published independent P1 trace. No game or profile replay."""
from pathlib import Path
from hashlib import sha256
import json,lzma,sys
if not __debug__:raise SystemExit('enable assertions')
here=Path(__file__).resolve().parent
old=Path(sys.argv[1])if len(sys.argv)>1 else here.parent/'k-876-drybank-p1-lift-20270101'
raw=lzma.decompress((old/'probe.jsonl.xz').read_bytes())
digest=sha256(raw).hexdigest()
assert digest=='98bbaf006824600baa09cf19f5547a25597078b5c2dc061dba7cbcf560fde3e7'
assert (old/'identity.json').read_bytes()==(here/'identity.json').read_bytes()
q=list(map(json.loads,raw.splitlines()))
def events(key):return [f for f in q if f['tag']==key]
start,=events('launch')
opened,=events('opened')
assert opened['entry'] and opened['fresh']and opened['p1']and start['web']==json.loads((here/'build.json').read_bytes())['before']
frames={x['n']:x for x in events('frame')}
e=[r for r in events('touch')if r['id']==9]
assert all(r['trusted']and r['pointer']=='touch'for r in e)
assert [r['kind']for r in e]==['pointerdown','gotpointercapture','pointerup','lostpointercapture','click']
assert [r['key']for r in e]==['forward']*4+['auto']and not any(r['key']=='auto'and r['kind']=='pointerdown' for r in events('touch'))
assert all((v['x'],v['y'])==(304,359) for v in e)
assert e[-1]['label']=='手动停靠' and e[-1]['n']==554 and frames[554]['car'][1:3]==[2.55,0] and max(frames)==554
assert all(v['high'] and v['screen']==[800,400]for v in frames.values())
branch=next(x for x in frames.values()if 'west'in x['keys'])
def brief(f):
 return dict(n=f['n'],s=f['car'][1],v=f['car'][2],buttons={k:[v['x'],v['y']]for k,v in f['keys'].items()})
landing,=events('platform')
jump,=[e for e in events('touch')if e['key']=='ws-land'and e['kind']=='click']
transit=[q for q in frames.values()if jump['n']<q['n']<=landing['n']]
assert len(transit)==2 and not transit[0]['ground']and transit[0]['anim']=='air' and transit[1]['ground']
transition=[{k:r[k]for k in ('n','p','ground','anim','hp')}for r in transit]
print(json.dumps(dict(initialLanding=transition,commit='2a0fa51c4e8dd87d78e106c0d3fa53e42b4aa6ee',path='checks/k-876-drybank-p1-lift-20270101/probe.jsonl.xz',scope='Earlier P1 game, independent probe',sha256=digest,web=start['web'],browser=opened['version'],activation=brief(frames[e[0]['n']]),firstJunction=brief(branch),release=brief(frames[554]),touch=[{k:r[k]for k in ('n','id','trusted','kind','key','under','x','y')} for r in e],menuObserved='NOT RUN after click'),indent=1))
