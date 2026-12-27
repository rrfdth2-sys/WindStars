"""Read and compare original and candidate within-run input, actuator and safety evidence."""
from pathlib import Path
from audit110 import read,reread,H,emit,sha
import sys,json
L=Path(sys.argv[1])
cases={}
def key(row):
 return {k:v for k,v in row.items() if k not in ('reads','ms','qp','support','h110')}
base={v:reread(L,'ride-'+v)[0] for v in 'AB'}
assert all(key(a)==key(b) for a,b in zip(base['A'],base['B']))
for name in sys.argv[2:]:
 mode,v=name.split('-')
 rows,s,r=reread(L,name)
 q=s['fault110'];idx=q['tick']-1;g=q['events'];first=g[0];last=g[-1]
 assert q['mode']==mode and len(rows)==idx+7 and len(g)==7
 assert q['speed']>1 and not q['door'] and all(not e['door'] for e in g)
 assert all(t['pins']==[True,True] and t['keys']==8 and t['solves']==t['n'] for t in rows)
 assert all(e['n']==idx+i+1 and e['heads']==rows[idx+i]['h110'] and e['support']==rows[idx+i]['support'] for i,e in enumerate(g))
 assert all((e['support'] or {}).get('omitted',0)==q['priorOmitted'] for e in g)
 if mode!='cold':
  orig=base['B' if v=='B' else 'A']
  assert all(key(t)==key(u) and t['support']==u['support'] and t['h110']==u['h110'] for t,u in zip(rows[:idx],orig[:idx]))
  assert q['priorOmitted']>0 if v=='B' else q['priorOmitted']==0
 if mode.startswith('stop') or mode in ('block','loadedBlock','gap'):
  assert all(e['phase']=='hold' and e['s']==q['beforeS'] for e in g)
  assert last['v']==0 and first['hold']
 if mode.startswith('stop'):
  assert first['hold']=='user-stop' and first['v']==0
 if mode=='block':
  assert first['command']=='brake-both' and first['platform']
 if mode=='gap':
  assert q['delta']==1 and first['heads'][5]>0 and first['fault']=='unsupported-wheel'
 if mode=='owner':
  assert first['heads'][0]==12 and first['support']['revoked']==1
 if mode in ('cold','shape','shade'):
  assert first['heads'][0]>=12
  if mode=='cold':assert s['evidence']['motion83']['surveyMiss']==1 and first['support']['warm']==0
 if mode in ('stopWest','stopEast','loadedBlock'):
  assert all(e['seat']=='seated' for e in g)
 projected=[{k:v for k,v in t.items() if k not in ('support',)} for t in g]
 outcome={k:q[k] for k in ('tick','speed','phase','priorOmitted','seat','door')}
 outcome.update({'readback':r,'sameStart':mode!='cold','trials':len(g),'first':{k:z for k,z in first.items() if k not in ('s','station')},
  'lastSpeed':last['v'],'lastPhase':last['phase'],'framesToZero':next((j+1 for j,z in enumerate(g) if not z['v']),None),
  'maxMove':max(abs(z['s']-q['beforeS']) for z in g),'doorsClosed':True,'firstFallback':s['reads']['firstFallback'],
  'actuators':sha(json.dumps(projected,sort_keys=True,separators=(',',':')).encode()),'sameFlagsAndPins':True,'inputAndWheels':s['details110']})
 if 'delta' in q:outcome['delta']=q['delta']
 if 'disabled' in q:outcome['disabled']=q['disabled']
 if 'lowerRead' in q:outcome['lowerRead']=q['lowerRead']
 if 'extra' in q:outcome['added']=q['extra']
 if mode=='cold':outcome['warmup']=s['evidence']['motion83']
 cases.setdefault(mode,{})[v]=outcome
 print(name,idx+1,first['hold'],first['fault'],first['heads'],first['v'],last['v'])
for k,t in cases.items():
 if 'A' in t and 'B' in t:
  for keyName in ('actuators','inputAndWheels','maxMove','lastSpeed','framesToZero','phase','speed','door'):assert t['A'][keyName]==t['B'][keyName],(k,keyName)
  t['pairedEqual']=True
emit('negatives',cases)

