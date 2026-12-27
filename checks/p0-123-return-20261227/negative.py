"""Offline consistency and deliberate failure checks for the archived summaries."""
from pathlib import Path
from copy import deepcopy
import json,hashlib
import verify as v
from verify_lift import combine
from keep import make
assert __debug__
root=Path(__file__).resolve().parent
def reject(test,*args):
 try:test(*args)
 except AssertionError:return
 raise RuntimeError('invalid input passed')
def scenarios():
 records=[v.load(k)for k in ['A3','B3','B4','A4']]
 v.rig()
 assert v.run(records)==v.load('measurements')
 altered=[
 ('source',v.BASE),('inputs',''),('states',''),('driver',v.DRIVERS[0]),('quality',1),('bodyStable',False),
 ('actions',[[48,'call',True]]),('blocking',[]),('guards',[774,774,776,777])]
 n=0
 for k,z in altered:
  r=deepcopy(records[1]);r[k]=z;reject(v.validate,r);n+=1
 for k in ['bodies','world','mesh','tri','enabled','enabledStatic','fixed']:
  r=deepcopy(records[1]);r['stock'][k]-=1;reject(v.validate,r);n+=1
 for i in [3,4,9]:
  r=deepcopy(records[1]);r['frames'][60][i]-=1;reject(v.validate,r);n+=1
 r=deepcopy(records);r[1]['frames'][20][4]+=1;r[1]['frames'][21][4]-=1
 v.validate(r[1]);reject(v.run,r);n+=1
 r=deepcopy(records[1]);r['frames'][62][-1].pop();reject(v.validate,r);n+=1
 for name,value in [('grant',True),('caps',21),('visual',''),('steel','')]:
  obj=v.load('geometry');obj['proposal'][name]=value
  read=v.load
  try:
   v.load=lambda k:obj if k=='geometry' else read(k)
   reject(v.rig);n+=1
  finally:v.load=read
 lift=v.load('lift')
 a=dict(mode='A',stock=6439,**lift['common']);b=dict(mode='B',stock=3421,**lift['common'])
 assert combine(a,b)==lift
 for tag,value in [('movingWithPin',1),('moving',[3019,3018]),('hash',''),('permitAtLow',False),('maxEndGap',1)]:
  reject(combine,{**a,tag:value},{**b,tag:value});n+=1
 keep=v.load('keep')
 assert keep['unchanged']==3102 and keep['held']==22 and keep['ties']==26
 assert hashlib.sha256(make().encode()).hexdigest()==keep['code']
 assert all(q['status']=='identical' and q['ahead']==q['behind']==0 for q in v.load('preserved').values())
 assert v.load('round2')['head']=='9de7a2d5704e5a8f1b3d2b316e84aeaa33a27bd3'
 assert n==30
 print('PASS',n,'invalid fixtures rejected')
if __name__=='__main__':scenarios()
