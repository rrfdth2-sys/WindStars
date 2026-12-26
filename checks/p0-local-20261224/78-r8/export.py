"""Private to public. No absolute positions, player data, models, seeds, handles or world geometry."""
import json,sys,hashlib,os,csv
from pathlib import Path
assert __debug__
os.umask(0o077)
src,out=map(Path,sys.argv[1:3])
load=lambda f:json.loads(f.read_bytes())
hashobj=lambda obj:hashlib.sha256(json.dumps(obj,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def save(name,obj):
 with (out/name).open('x') as f:json.dump(obj,f,indent=1);f.write('\n')
def select(o,names):return {k:o[k] for k in names.split()}
ids=['A1','B1','B2','A2']
for lane in sys.argv[3:]:
 if lane=='entry':
  summary={}
  for arm in 'AB':
   r=load(src/('entry-'+arm+'1')/'entry.json')
   assert r['offline'] and r['legacyAbsent'] and r['closed'] and not r['errors'] and not r['fallback']
   assert r['pins']==2 and r['services']==3 and r['forge']==52211 and r['quality']==2
   keys='start finish version web launcher browser assets size dpr quality sun bones clips pins services offline legacyAbsent closed errors fallback driverSource prefixDriver'
   s=summary[arm]=select(r,keys)
   fields='label owner parts bodies steps solves active full masked reads draw tri programs metres rise ground action anim responseMs wall sim solver cpu'
   s['columns']=fields.split()
   s['data']=[list(select(row,fields).values()) for row in r['rows']]
  save('entry.json',summary);continue
 summary={}
 compare=[]
 for key in (['A','B'] if lane=='safety' else ids):
  r=load(src/(lane+'-'+key)/'private.json')
  result=r['samples']
  assert r['ticks']==len(result)==r['solver']['steps']==r['path']['worldSteps']
  assert r['path']['noRescueWarp'] and r['solver']['bypass']==0 and r['guards']['guard']['owned']==7784
  assert r['bootstrap']['buffers']==[True,True] and r['bootstrap']['vehicles']==5 and r['bootstrap']['lifts']==2
  assert all(x['tick']==i+1 and x['solves']==x['outers']==1 and x['health']==100 and not x['fallback'] and x['cpu']>0 and x['sim']>0 and x['solve']>0 for i,x in enumerate(result))
  s=summary[key]=dict(driver=r['test'],source=r['source'],initial=r['initialCount'],ticks=r['ticks'],index=r['solver']['indexed'],
    solve=sum(x['solves'] for x in result),trees=result[-1]['full']-1,reads=sum(x['reads'] for x in result),
    maskFirst=result[0]['masked'],path=r['path'],checks=select(r['guards']['guard'],'owned bodies vehicles lifts dynamics fallbacks'),
    bootstrap=r['bootstrap']['active'],local=select(r['guards']['local'],'stepBuilds explicit demand reads'))
  assert s['trees']==s['local']['stepBuilds']+s['local']['explicit']
  assert s['initial']==(21792 if lane in ['grass','repeat'] else 21793)-428*(key[0]=='B')
  if lane in ['station','safety']:
   # Door deployment adds fifteen. Do not lose the nine extra world registrations while moving.
   s['partSteps']=[[x['tick'],x['parts']-s['initial']] for i,x in enumerate(result) if not i or x['parts']!=result[i-1]['parts']]
   expected=[[1,0],[765,15],[907,24],[1079,15],[1121,24],[1128,15],[1129,24],[1233,15],[1426,0]]
   assert s['partSteps']==(expected if lane=='station' else [[1,0]])
   assert all(bool(x.get('door'))==(x['parts']>s['initial']) and x['active']==106 for x in result)
   s['outcome']=r['outcome78']
   assert s['outcome']['closed'] and s['outcome']['buffers']==[True,True] and s['outcome']['legacy']==8
   if lane=='safety':
    s['emergency']=r['safety78']
    assert r['events'][-1]['still']==30
    s['still']=30
   else:
    assert r['arrival78']==716 and r['docked78']==768
    assert all(x.get('phase')=='docked' and x.get('door') and x['fixed'] and x['deck'] and x['v']==0 for x in result[768:840])
    s['events']={x['s']:x['tick'] for x in r['events']}
    s['retract']=[select(x,'s tick refused hits closed') for x in r['events'] if 'refused' in x]
    s['audit']=r['audit67']
    s['deployMs']=round(r['deployMs'],3)
  else:
   s['motion']=r['motion']
   assert result[123]['active']==2119 and result[-1]['clock70']>4.99 and all(not x['extra70'] for x in result)
  cols='tick solves full active ground action animation phase door seat point heads shapes v permitted pose props70 save70 clock70'.split()
  if lane=='safety':cols.append('reads')
  # Query counts are preserved separately in every CSV. Never fold 390/391 into the pose digest.
  s['match']=hashobj([[x.get(k) for k in cols] for x in result])
  compare.append(s['match'])
  if lane!='safety':
   with (out/(lane+'-'+key+'.csv')).open('x',newline='') as f:
    wr=csv.writer(f,lineterminator='\n');wr.writerow(['wall_us','cpu_us','solve_us','queries','full'])
    prior=1
    for x in result:
     wr.writerow([round(1000*x[k]) for k in ['sim','cpu','solve']]+[x['reads'],x['full']-prior])
     prior=x['full']
 assert len(set(compare))==1,(lane,'different step signatures')
 save(lane+'.json',summary)

