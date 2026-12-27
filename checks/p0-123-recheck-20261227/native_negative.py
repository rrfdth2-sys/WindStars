"""Regression guards. No game launch or edits to stored evidence."""
from native_check import verify,load
from copy import deepcopy
assert __debug__
a=load('NA');b=load('NB')
def reject(obj,keys,value):
 q=obj
 for k in keys[:-1]:q=q[k]
 q[keys[-1]]=value
 try:verify(a,obj)
 except AssertionError:return 1
 raise AssertionError(('accepted',keys))
n=0
for path,value in [
 (['source'],a['source']),(['driver'],a['driver']),(['stock','world'],18783),(['stock','tri'],355420),
 (['actions',1,2],True),(['guards',1],774),(['guards',3],778),(['bodyStable'],False),(['oldInputs'],''),
 (['inputs'],'unused'),(['oldStates'],b['states']),(['states'],b['oldStates']),(['phaseHash'],''),
 (['quality'],1),(['rig',0],64),(['protected',2],105),(['protected',3],1),(['protected',4],7),(['support',3],False),
 (['grounded'],429),(['stoppedPositions'],2),(['blocking',3],.001),(['blocking',2],314),
 (['end'],a['start']+1),(['frames',312,10],0),(['frames',2,3],-1),(['frames',4,2],9999999),
 (['frames',371,11],[]),(['frames',371,11,0,1],-1),(['frames',0,4],0)]:
 n+=reject(deepcopy(b),path,value)
o=deepcopy(b);o['frames'][351][5]-=1
n+=reject(o,['frames',352,5],o['frames'][352][5]+1)
print(n,'mutations rejected')
