"""Mutate in-memory copies of the third recording. No input is written to the world."""
from compare import *
from copy import deepcopy
def run(root):
 a=read(root/'profile1'/'record.json')
 b=read(root/'candidate1'/'record.json')
 tests={
 'input':('in',lambda r:r['steps'][13]['in'].__setitem__(2,1)),
 'velocity':('out',lambda r:r['steps'][50]['out'].__setitem__(4,1e3)),
 'animation':('anim',lambda r:r['rows'][15].__setitem__('anim','bad')),
 'timestamp':('elapsed',lambda r:r['frames'][4].__setitem__('elapsed',0)),
 'guard':('guard',lambda r:r['rows'][10].__setitem__('guard',False)),
 'receiver':('receiver',lambda r:r['rows'][11].__setitem__('receiver',False)),
 'key':('old',lambda r:r['rows'][0].__setitem__('old',7)),
 'solve':('solverCalls',lambda r:r['rows'][3]['frame'].__setitem__('solverCalls',5)),
 'draw':('draw',lambda r:r['rows'][3]['frame'].__setitem__('draw',200)),
 'triangles':('tri',lambda r:r['rows'][3]['frame'].__setitem__('tri',200)),
 'lostContact':('ground',lambda r:r['rows'][5].__setitem__('ground',False)),
 'lastSuppressed':('lastPublished',lambda r:r['steps'][5]['ms'].__setitem__('skipped',0)),
 'extraWrite':('intermediateOmitted',lambda r:r['steps'][1]['ms'].__setitem__('yardReadback',0)),
 'stalePose':('latestPose',lambda r:r['rows'][1].__setitem__('readbackPose',r['rows'][0]['readbackPose'])),
 'staleStatus':('latestStatus',lambda r:r['rows'][4].__setitem__('readbackStatus','expired')),
 'layer':('layer',lambda r:r['extras']['layers'][4].__setitem__(1,'bad')),
 'quality':('quality',lambda r:r['rows'][1].__setitem__('quality',1)),
 'slowControl':('extra',lambda r:r['extras']['poses'][6].__setitem__('solves',0))}
 for k in MATS:tests[k]=(k,lambda r,k=k:r['frames'][9][k].__setitem__(2,9))
 before=checks(a,b)
 assert all(before[k] for k in ['latestPose','latestStatus','intermediateOmitted','lastPublished'])
 results={}
 for name,(target,f) in tests.items():
  r=deepcopy(b);f(r)
  if target=='layer':detected=extra(r)['layerMatch']<extra(b)['layerMatch']
  elif target=='extra':detected=extra(b)['safe'] and not extra(r)['safe']
  else:
   assert before[target],target
   try:detected=not checks(a,r)[target]
   except AssertionError:detected=True
  assert detected,name
  results[name]=detected
 # Negative image control uses two unmodified, differently framed images.
 d=pixels(root/'profile1'/'idle.png',root/'profile1'/'turn.png')
 assert d['changed']>10000 and not d['fileIdentical']
 return dict(scope='offline audit sensitivity only',detected=len(results)+1,checks=results,wrongPairChanged=d['changed'])
if __name__=='__main__':print(json.dumps(run(Path(sys.argv[1])),indent=1))
