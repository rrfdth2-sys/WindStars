"""Additional independent controls, counterexamples and replay receipt.
Use Python -B with assertions enabled. The negative fixtures exist in memory only.
"""
from pathlib import Path
from unittest.mock import patch
from math import hypot,dist
from collections import Counter
from copy import deepcopy
from functools import lru_cache
import sys,json,spatial
if not __debug__:raise RuntimeError('assertions required')
d,c=map(Path,sys.argv[1:3]);route=sys.argv[3]
assert route in ['save','journey']
isfull=route=='journey'
read=spatial.js
H=spatial.h
base=Path(__file__).resolve().parent
parts=[json.loads(v)for v in (d/'segments.jsonl').read_text().splitlines()]
data=read(d/'web.json')
def checked(root,c,mode):
 r=spatial.verify(root,c,mode)
 f=spatial.js(root/'web.json')
 rows=[json.loads(v)for v in (root/'segments.jsonl').read_text().splitlines()]
 steps={q['n']:q for p in rows for q in p['steps']}
 events={q['name']:q for q in f['events']}
 controls=[v for p in rows for v in p['keys']if v[-1]=='down']
 gate=events['return-gate']['tick']
 assert r['driver']==H(base/(mode+'.mjs'))
 assert r['monitor']==H(base/('monitor2.mjs'if isfull else 'monitor.mjs'))
 assert r['syntheticLegacySHA']=='07dcc64e264fdb35126eb840c3df696edf4ed2ccd4fa71e0dc7cca0a7e5bfc01'
 assert controls==[[gate,'KeyS','keydown','down'],[gate+60,'KeyS','keyup','down']]
 assert steps[gate]['active']==106
 assert all(steps[i]['active']==1164 for i in (gate+78,gate+90))
 assert not steps[gate+90]['hidden']
 assert all(not x['mismatch'] and x['quality']==2 and x['computed'] and x['old']==8 and x['active']<7784 for x in steps.values())
 assert events['world']['ground'] and events['world']['active']==106 and events['world']['hidden']
 assert events['world']['steps']==156 and abs(events['world']['delta']+8.7)<.015
 assert r['strict106']['passed']==False and r['strict106']['bad']==r['strict106']['strictNon106']>0
 a=r['aggregate'];b=r['support'];t=a['trigger'][0]
 assert t['haloOnly']==sum(x['halo'] for x in a['groups'])==897
 assert t['touchesDirectly']==0 and t['previousDrop']<.31 and abs(t['horizontalSpeed']-4.62)<.001
 assert b['maxStepM']<.32 and b['maxSpeedMps']<10
 assert a['baseSHA']=='bbbdb1a28327f7b585dc350d602233689c30226b25ad98b451cfea77155309a3'
 assert a['extraSHA']=='578cc27e584124577aed9b910dfc9280ca68435f25c0740215cf60f30dfff401'
 u,v=a['transitions'];n=u['tick']
 assert steps[n]['chosen']==944 and steps[n-1]['chosen']==steps[n+1]['chosen']==47
 assert steps[n+1]['halos']==[False,False] and steps[n]['halos']==[True,False]
 assert .0<=(v['elapsed']-steps[n+1]['elapsed']-1.5)<.251
 assert steps[v['tick']-1]['nextRetire']<=v['elapsed']
 for k in range(n+1,v['tick']):
  if steps[k]['elapsed']-steps[n+1]['elapsed']>=1.5:assert steps[k-1]['nextRetire']>steps[k]['elapsed']
 assert all(q['chosen']==47 for i,q in steps.items()if i!=n)
 assert all(x['active']==(1164 if n<=i<v['tick'] else 106)for i,x in steps.items())
 assert all(not x['hidden'] if i<r['controls']['panelStep']else x['hidden'] for i,x in steps.items())
 assert all(x['old']==8 and x['ground'] for p in rows for x in p['frames'])
 assert all(x['ground'] and x['computed'] and not x['wall'] and x['capsule'] for x in steps.values())
 return dict(proof=r['perStepLedgerSHA'],initial=sorted(steps)[0],gate=gate,keydownToUp=60,expandedStep=n,
  oldInterruptionEquivalent=gate+90,hiddenThere=steps[gate+90]['hidden'],recovered=v['tick'],
  outside=events['world']['tick'],worldSteps=156,worldDelta=events['world']['delta'],settled=events['quiet']['waited'],
  heldAfterExitSec=v['elapsed']-steps[n+1]['elapsed'],baseChosen=47,chosenAtTrigger=944,
  strict106=r['strict106'],requiredGaps=0,wrongMembers=0,fullActivation=0)
positive=checked(d,c,route)
if 'negative' not in sys.argv:
 print(json.dumps(positive,indent=2));sys.exit()
raw=read(d/'registry.json')
# Only cache identical geometry and identical overlap computations across negative cases.
geom=spatial.geometry;overlap=spatial.includes
canonical=geom(raw)
def geom_cache(reg):
 if reg is raw:return canonical
 return geom(reg)
@lru_cache(maxsize=256)
def cached_overlap(first,shape,second,shape2):
 import numpy as np
 return overlap(np.frombuffer(first,dtype=float).reshape(shape),np.frombuffer(second,dtype=float).reshape(shape2))
def matrix(a,b):return cached_overlap(a.tobytes(),a.shape,b.tobytes(),b.shape)
def negative(label,which,edit):
 obj=deepcopy(dict(web=data,registry=raw,segments=parts)[which]);edit(obj)
 def lookup(p):
  if p==d/'web.json' and which=='web':return obj
  if p==d/'registry.json':return obj if which=='registry' else raw
  return read(p)
 def text(p):
  assert p==d/'segments.jsonl'
  return '\n'.join(json.dumps(t,separators=(',',':'))for t in obj)if which=='segments'else p.read_bytes().decode()
 with patch.object(spatial,'js',lookup),patch.object(spatial,'geometry',geom_cache),patch.object(spatial,'includes',matrix),patch.object(Path,'read_text',text):
  try:checked(d,c,route)
  except AssertionError as e:
   tb=e.__traceback__
   while tb.tb_next:tb=tb.tb_next
   assert tb.tb_frame.f_code.co_name in ('verify','checked','geometry')
   rejected.append(label);return
  raise AssertionError('accepted corrupted fixture '+label)
rejected=[]
def down(q):return next(x for x in q if x['label']=='down')
def boost(q):return next(z for z in down(q)['steps']if z['n']==positive['expandedStep'])
def plan(q):return next(z for z in down(q)['plans']if z['n']==positive['expandedStep'])
def snap(q):return next(z for z in down(q)['snapshots']if z['n']==positive['expandedStep'])
for field,v in [('old',7),('ground',False),('computed',False),('capsule',False),('wall',True),('quality',1),('mismatch',1),('active',7784),('receiver',False),('buffers',[False,True]),('guardFailure',1),('fallback','new-attachment'),('revokes',1),('refused',1)]:
 negative('step/'+field,'segments',lambda q:boost(q).update({field:v}))
negative('frame hole','segments',lambda q:down(q)['frames'].pop(3))
negative('position jump','segments',lambda q:boost(q)['q'].__setitem__(1,40000))
negative('actor coverage','segments',lambda q:plan(q)['actors'][0].__setitem__(4,1))
negative('equal size selection swap','segments',lambda q:plan(q)['selected'].__setitem__(0,7790))
negative('cell incorrectly live','segments',lambda q:snap(q)['live'].__setitem__(0,500))
negative('protected cell missing','segments',lambda q:snap(q)['held'].pop())
negative('silent wake','segments',lambda q:down(q)['events'].pop())
negative('synthetic motion','segments',lambda q:down(q)['keys'][0].__setitem__(1,'KeyW'))
negative('missing retirement','segments',lambda q:next(i for i in q if i['label']=='world')['events'].pop())
negative('hidden by style only','segments',lambda q:q[-1]['frames'][-1].update(hidden=False))
negative('old key changed on reload','web',lambda q:q['reload'].update(old=7))
negative('strict failure relabeled','web',lambda q:q['original106'].update(passed=True))
negative('unexplained error','web',lambda q:q['stats'].update(bad=q['stats']['bad']+1))
negative('wrong body in spatial bin','registry',lambda q:q['bins'][0][1].__setitem__(0,7800))
negative('changed geometry','registry',lambda q:q['rows'][0][2].__setitem__(1,99.0))
negative('shifted pin halo','registry',lambda q:q['halos'][0]['max'].__setitem__(1,0.0))
assert checked(d,c,route)==positive
print(json.dumps(dict(status='PASS_CONTROL_AND_NEGATIVES',control=positive,negativeCount=len(rejected),rejected=rejected),indent=2))
