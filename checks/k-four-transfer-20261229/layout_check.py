"""Independent checks for the opt-in coach / Tide CSS overlay, separate from audit.py."""
from pathlib import Path
import json,hashlib
if not __debug__:raise RuntimeError("assertions required")
here=Path(__file__).resolve().parent
read=lambda f:json.loads((here/f).read_bytes())
sha=lambda f:hashlib.sha256((here/f).read_bytes()).hexdigest()
m=read('layout.json')
assert m['separate'] and m['notSameBuildEndToEnd'] and m['fresh'] and m['closed']
assert m['script']==sha('probe.mjs') and m['fixture']==read('fixture.json')['sha']
assert m['entry']=='https://appassets.androidplatform.net/index.html' and m['nav']==[True,True]
assert not m['errors'] and not m['crashes'] and m['end']['errors']==0 and m['end']['pages']==1 and m['end']['manifest']==101
assert len(m['ready'])==2 and all(d['high']==2 and not d['adaptive'] and d['touch'][0] and d['touch'][1]>0 for d in m['ready'][1:])
o=m['overlay']
assert o['original']=='c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06'
assert o['isolated']=='989b0bf735ea97fecefd5bd5056dbbf1b2e9e4e1e7283e55438114f55e052659'
assert o['reversed'] and o['count']==101 and o['sameWeb']==100 and len(o['diff'])==1
a,b=o['diff'][0]
assert a['name']==b['name']=='assets/index-DK68jbE2.css'
# Historical recipe pinned at 661d01e. The revised yard rule has a separate replay.
assert hashlib.sha256((json.dumps(o,indent=2)+'\n').encode()).hexdigest()=='e040d5755006192213d3e47dd12c5e0e925a5f8eb9ff4a371dfc52f13ff4acff'
assert o['patch']=='33f6e41d2a3fd8802c70aa7262ef3077f0773ec88ae382d2f91c2b40aad9fe1f' and o['compiler']['suffixBytes']==13309
assert a['sha256']=='a832c82d2eaa8364ad0a180ff58551c45503782bec0bdba83afaed13f3a8b136'
assert b['sha256']=='532454deabcca83385f762ab1bff98a7c06821ed792eea73f6fbdb154fa869cd'
assert o['compiler']['esbuild']=='0.25.12' and o['compiler']['suffixSha']=='92bd25efc35de9f964b1fb4331b85e7e40b28375e13fdb04c5f527c08592ab0d'
assert o['runtime']=='a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99'
rows=m['layout']
by={q['label']:q for q in rows}
assert len(rows)==len(by) and all(a['step']<b['step'] for a,b in zip(rows,rows[1:]))
def area(x,y):
 w=max(0,min(x[0]+x[2],y[0]+y[2])-max(x[0],y[0]))
 h=max(0,min(x[1]+x[3],y[1]+y[3])-max(x[1],y[1]))
 return round(w*h,6)
def valid(b):
 return b['hit'] and not b['hidden'] and not b['disabled'] and b['box'][2]>=40 and b['box'][3]>=40
assert all(r['quality']==2 and not r['adaptive'] and all(r['buffers']) and len(r['buffers'])==2 for r in rows)
assert all(not r['tideVisible'] or not r['coachVisible'] for r in rows)
assert all(not e['id'].startswith('ws-full-perf') for e in m['events'] if e.get('id'))
clicks=[e.get('id') for e in m['events'] if e['doc']==2 and e['type']=='click' and e['trusted']]
assert all(e['trusted'] and e['device']=='touch' for e in m['events'] if e['type'].startswith('pointer'))
assert sum(e.get('id')=='importSave' and e['trusted'] and e['type']=='click' for e in m['events'])==1
check=[]
for key,r in by.items():
 if not (r['coachVisible'] or r['tideVisible']):continue
 assert valid(r['run']) and r['copy']['hidden'] and r['copy']['display']=='none' and r['copy']['box'][2:]==[0,0]
 assert not r['copy']['hit'] and r['settings']['hit'] and r['map']['hit']
 assert area(r['run']['box'],r['settings']['box'])==area(r['run']['box'],r['map']['box'])==0
 visible=r['kButtons'] if r['tideVisible'] else r['controls']
 assert visible and all(valid(b) for b in visible.values() if not b['disabled'])
 assert not any(area(b['box'],r['run']['box']) for b in visible.values())
 assert r['same'] and not (r['tideVisible'] and r['door'])
 text,opacity,banner,glyphs=r['toast']
 if opacity>0 and text:
  assert not area(banner,r['run']['box']) and not area(glyphs,r['run']['box'])
 check.append(key)
for key,msg in [('arrived','客车已停稳'),('east','此处不开门'),('returned','已回银岭')]:
 row=by[key]
 assert key in check and msg in row['toast'][0]
 # Confirm visibility and overlap using the same frame. An externally
 # delayed measurement must never substitute for visible text.
 frames=[q for q in m['noticeFrames'] if msg in q['toast'][0]]
 assert len(frames)==1
 q=frames[0]
 assert q['phase']==row['phase'] and q['viewport']==row['viewport']==[740,360,1]
 assert q['toast'][1]>.06 and q['toast'][3][2]>10 and q['toast'][3][3]>8 and abs(q['step']-row['step'])<=48
 assert q['hidden'] and q['copy'][2:]==[0,0] and q['run'][2]>=40 and q['run'][3]>=40
 assert area(q['toast'][2],q['run'])==0 and area(q['toast'][3],q['run'])==0
 assert q.get('center') not in ('ws-full-perf-copy','ws-full-perf-run')
assert [by[k]['viewport'] for k in ['east','east-844','east-640','east-740']]==[[740,360,1],[844,390,1],[640,360,1],[740,360,1]]
assert all(k in check and by[k]['phase']=='east' and by[k]['locked'] and not by[k]['door'] and valid(by[k]['controls']['return']) for k in ['east','east-844','east-640','east-740'])
assert valid(by['k-call']['kButtons']['call']) and valid(by['k-stop']['kButtons']['stop-tide'])
assert by['k-stop']['stock'][1]>by['k-call']['stock'][1] and by['k-stop']['stock'][2]>0
assert [k for k in clicks if k not in ('stick','run')]==['passenger','deploy','sit','depart','return','stand','retract','call']
# The pre-service yard is a distinct panel. Never count the still-clickable
# hidden copy action there as a pass for this first CSS build.
initial=by['before']
assert not initial['coachVisible'] and not initial['tideVisible'] and initial['copy']['hidden']
assert initial['copy']['hit'] and initial['copy']['display']=='flex' and initial['copy']['box'][2:]==[76,46]
assert valid(initial['controls']['passenger']) and valid(by['arrived']['controls']['deploy'])
assert valid(by['seated']['controls']['depart']) and valid(by['returned']['controls']['stand'])
assert all(by[k]['locked'] and not by[k]['door'] and 'stand' not in by[k]['controls'] for k in ['eastbound','east','inbound'])
assert abs(by['arrived']['total']-18.73929)<.002 and abs(by['east']['total']-37.47858)<.002
assert abs(by['returned']['total']-56.21787)<.002 and not by['retracted']['door'] and by['retracted']['ground']
assert all(abs(by[k]['total']-by['returned']['total'])<.002 and by[k]['same'] for k in ('k-call','k-stop'))
assert all(e['device']=='touch' for e in m['events'] if e['doc']==2 and e['type']=='click' and e['trusted'])
assert sum(e.get('title')=='恢复并重启' and e['type']=='click' and e['trusted'] for e in m['events'])==1
print('Earlier CSS, before dispatch. Copy button still receives input. See revised yard test separately.')
print("verified independent CSS overlay",len(check),"live layouts, actual east toast and K controls. Full trip not retested on this overlay")
