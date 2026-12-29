"""Verify the independent pre-call and coach handoff for the revised single CSS patch."""
from pathlib import Path
import json,hashlib,math,sys
if not __debug__:raise RuntimeError("assertions required")
here=Path(__file__).resolve().parent
read=lambda f:json.loads((here/f).read_bytes())
sha=lambda f:hashlib.sha256((here/f).read_bytes()).hexdigest()
a=read("yard.json")
fixture=read("fixture.json")
assert a["script"]==sha("yard_probe.mjs") and a["fixture"]==fixture["sha"]
assert a["separate"] and a["notSameBuildEndToEnd"] and a["fresh"] and a["closed"]
assert a["entry"]=="https://appassets.androidplatform.net/index.html" and a["nav"]==[True,True]
assert a["end"]["pages"]==1 and not a["crashes"] and not a["errors"] and not a["end"]["errors"]
assert len(a["ready"])==2 and all(r["high"]==2 and r["entry"] and r["touch"][0] and r["touch"][1]>0 and not r["lost"] for r in a["ready"])
assert a["ready"][0]["offline"] and not a["ready"][1]["adaptive"]
m=a["overlay"]
assert m==read('overlay.json') and m['reversed'] and m['count']==a['end']['manifest']==101 and m['sameWeb']==100
assert m['original']=='c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06'
assert m['isolated']=='2d630d53ff26dfa9014c9b9ecd0d80ac5044a831c3d0d758c96b8661c06f4d2b'
assert m['patch']==sha('coach-toast.patch') and m['runtime']=='a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99'
assert len(m["diff"])==1
old,new=m["diff"][0]
assert old["name"]==new["name"]=='assets/index-DK68jbE2.css' and new["bytes"]-old["bytes"]==436
assert new['sha256']=='2731b0e22456b31d0a19474f7fcd7bd6598bddbaed4e976a30f72e6f43b2bcf8'
assert m["compiler"]["suffixBytes"]==13309 and m['compiler']['esbuild']=='0.25.12'
assert m['compiler']['suffixSha']=='92bd25efc35de9f964b1fb4331b85e7e40b28375e13fdb04c5f527c08592ab0d'
# Reinsert the pre-service restriction and recover the exact previous patch.
# This checks file identity, not another runtime pass of the previous journey.
def restrict(data,previous):
 broad=b'#m02-unified-yard-controls:not([hidden])'
 old=b'#m02-unified-yard-controls.m02-coach-panel:not([hidden])'
 assert data.count(broad)==1 and data.count(old)==3
 assert hashlib.sha256(data.replace(broad,old)).hexdigest()==previous
restrict((here/'coach-toast.patch').read_bytes(),'33f6e41d2a3fd8802c70aa7262ef3077f0773ec88ae382d2f91c2b40aad9fe1f')
if len(sys.argv)>1:
 assert len(sys.argv)==2
 compiled=Path(sys.argv[1]).read_bytes()
 assert hashlib.sha256(compiled).hexdigest()==new['sha256']
 restrict(compiled,'532454deabcca83385f762ab1bff98a7c06821ed792eea73f6fbdb154fa869cd')
rows=a['layout']
assert [q['label'] for q in rows]==['station','station-844','station-640','station-740','coach','coach-moved']
assert [q['viewport'] for q in rows[:4]]==[[740,360,1],[844,390,1],[640,360,1],[740,360,1]]
assert all(q['step']<r['step'] for q,r in zip(rows,rows[1:]))
def touch(q):
 return q['hit'] and not q['hidden'] and not q['disabled'] and min(q['box'][2:])>=40
def overlap(a,b):
 x,y,w,h=a['box'];X,Y,W,H=b['box']
 return max(x,X)<min(x+w,X+W) and max(y,Y)<min(y+h,Y+H)
for i,q in enumerate(rows):
 assert q['quality']==2 and not q['adaptive'] and all(q['buffers']) and len(q['buffers'])==2
 assert not q['tideVisible'] and q['ground'] and math.dist(q['p'],fixture['landing'])<.25
 assert q['copy']['hidden'] and not q['copy']['hit'] and q['copy']['display']=='none' and q['copy']['box'][2:]==[0,0]
 assert touch(q['run']) and q['map']['hit'] and q['settings']['hit']
 assert not overlap(q['map'],q['run']) and not overlap(q['settings'],q['run'])
 target=q['controls']['passenger' if i<4 else 'stop']
 assert touch(target) and not overlap(target,q['run'])
 if i<4:assert not q['coachVisible'] and q.get('phase') is None
 else:assert q['coachVisible'] and q['phase']=='calling' and q['same'] and not q['door']
assert rows[-1]['total']>rows[-2]['total']>=0
assert all(q["offline"] for q in rows)
assert all(set(q['controls'])=={'stop'} for q in rows[-2:])
order=[e for e in a['events'] if e['doc']==2]
assert [e['type'] for e in order]==['pointerdown','pointerup','click'] and all(e['id']=='passenger' and e['device']=='touch' and e['trusted'] for e in order)
assert rows[3]['step']<order[0]['step']<=order[1]['step']<=order[2]['step']<=rows[-2]['step']
press=[e for e in a['events'] if e['type']=='click' and e['trusted']]
assert sum(e.get('id')=='importSave' for e in press)==1
assert sum(e.get('title')=='恢复并重启' for e in press)==1
assert [e['id'] for e in press if e['doc']==2]==['passenger']
assert rows[3]['step']<=press[-1]['step']<=rows[-2]['step']
assert all(e['trusted'] and e['device']=='touch' for e in a['events'] if e['type'].startswith('pointer'))
assert not any((e.get('id') or '').startswith('ws-full-perf') for e in a['events'])
print('Verified revised station layout, 4 pre-call and 2 post-call observations. No full service on this revision.')
