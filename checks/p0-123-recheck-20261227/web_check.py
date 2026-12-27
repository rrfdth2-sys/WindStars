"""Offline checks on the exported measurements and report illustrations. Never launches the game."""
from pathlib import Path
from copy import deepcopy
import json,hashlib,sys
base=Path(__file__).resolve().parent
assert __debug__
h=lambda b:hashlib.sha256(b).hexdigest()
load=lambda n:json.loads((base/(n+'.json')).read_bytes())
def check(r):
 identity=load('identity')
 assert r['order']=='BA' and r['status']=='HOLD'
 a,b,p=r['A'],r['B'],r['paired']
 assert b['end']<=a['start']<a['end'] and b['start']<b['end']
 assert b['status']=='CAPTURED' and (a['status']=='CAPTURED' or a['truncated']=='wall budget')
 assert b['observer']==h((base/'web.mjs').read_bytes()) and a['observer']=='23ab05e05ef34d32f6fd9de4a842db387b91ac1be50520ae496a8dc9d143d534'
 assert a['env']==b['env'] and a['checkpoint']==b['checkpoint'] and p['inputsThroughPenultimateFrame'] and p['inputsA']==p['inputsB']>=6
 assert a['materials']==b['materials'] and a['fixedLoadedDigest']==b['fixedLoadedDigest'] and a['fixedLoaded']==b['fixedLoaded']>0
 assert a['materials']['meshes']==a['materials']['unique']==6439 and a['materials']['triangles']==79908 and a['materials']['lights']==12
 assert p['steps']==min(q['steps'] for q in (a,b)) and p['frames']==p['steps']//6-1 and p['allDelta3018']
 assert p['lastA']['body'][0]-p['lastB']['body'][0]==3018 and p['lastA']['body'][1]==p['lastB']['body'][1]==1414
 for key,q in zip('AB',(a,b)):
  assert q['web']==identity['manifest'+key] and q['boot']==identity['launcher'+key] and q['errors']==0
  assert q['env']['quality']=='高' and q['env']['notPublic'] and q['env']['offline'] and q['env']['touch']
  assert q['frames']==q['geometry']['frames']==sum(q['phase'].values()) and q['steps']==(q['frames']+1)*6
  assert q['geometry']['maxCartM']<.00001 and q['geometry']['maxSeatM']<1e-7
  assert q['last']['full']==q['fullAfterInitial']+1==sum(q['last']['local'][:2])+1 and q['last']['queries']>0
  assert not any(q['jadeLast'][k] for k in ('public','authorized','gap','firstFault','conflicts'))
  assert q['board']==54 and q['ride']==84 and q['handed']==192 and q['moving']==216
  assert all(x[3] for x in q['touches']) and q['maxWheelErrorM']<.024
  assert q['jadeLast']['retired']==23 and q['jadeLast']['wheels']>0
 assert b['jadeLast']['back']==[0,0,1] and b['jadeLast']['oldJoints']>0 and b['jadeLast']['pins']>0
 assert b['geometry']['firstPort'][0]==510 and b['geometry']['firstAboveBand'][0]==1596 and b['geometry']['firstFourAboveBand'][0]==1638
 assert b['geometry']['deckSection']=='jade-buffer-bore' and b['geometry']['fourFrames']>0
 assert b['geometry']['crossedBands']>=1 and b['last']['fromPortM']>23.5 and b['holdSteps']>=72 and b['firstZero']==b['brake'][-1][0]
 assert b['brake'][0][1]==-1.15 and b['brake'][-1][1]==0 and b['last']['speed']==0
 assert all(x[1]<=y[1] and x[2]<=y[2] for x,y in zip(b['brake'],b['brake'][1:]))
 assert set(p['pixels'])==set(a['shots'])&set(b['shots']) and 'locked' in p['pixels']
 for name,v in p['pixels'].items():
  assert v['n']==a['shots'][name]['n']==b['shots'][name]['n']
  for kind in ('rgba','png'):
   s=v[kind]; assert 0<=s['gt8']<=s['gt1']<=s['changed']<=844*390 and 0<=s['meanAbsRGBA']<=s['max']<=255
   if a['shots'][name][kind]==b['shots'][name][kind] or kind=='rgba':assert (s['changed']==0)==(a['shots'][name][kind]==b['shots'][name][kind])
 for key in 'AB':
  assert h((base/('platform'+key+'.png')).read_bytes())==r[key]['shots']['platform']['png']
 for n in ('seated','inside'):
  assert h((base/(n+'.png')).read_bytes())==b['shots'][n]['png']
 return True
if __name__=='__main__':
 r=load('web')
 assert check(r)
 checks=[('A.web',''),('B.observer',''),('A.env.quality','低'),('B.materials.triangles',50420),('B.steps',0),('B.firstZero',0),('paired.allDelta3018',False),('B.jadeLast.public',True),('B.jadeLast.authorized',True),('B.jadeLast.firstFault','BAD_JOINT'),('B.jadeLast.wheels',0),('B.geometry.maxCartM',.1),('B.holdSteps',0),('B.geometry.fourFrames',0),('paired.pixels.locked.n',0),('paired.pixels.locked.rgba.max',256),('B.shots.inside.png','')]
 for path,value in checks:
  o=deepcopy(r);target=o;parts=path.split('.')
  for k in parts[:-1]:target=target[k]
  target[parts[-1]]=value
  try:check(o)
  except AssertionError:continue
  raise AssertionError(path)
 print('Web export valid, rejected',len(checks),'mutations')
