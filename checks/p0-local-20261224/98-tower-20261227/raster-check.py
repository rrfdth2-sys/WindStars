from records import *
def verify(r):
 rep={(x['tag'],x['k']):x for x in read('replay.json')['rows'] if x['fixed']}
 assert r['colorFaultDetected'] and r['driver']==read('vertex.json')['driver']
 z=r['passes']
 assert len(z)==len(rep)==29 and set(rep)=={(x['tag'],x['lane']) for x in z}
 for x in z:
  q=rep[(x['tag'],x['lane'])]
  assert x['A']==q['fixed'] and x['B']==q['modeledFixedDraw'] and x['triangles']==12*q['fixed']
  assert x['target']==([1280,720,4] if x['lane']=='main' else [768,480,0] if x['tag']=='high' else [512,320,0])
  assert x['peak']==x['changed']==0 and x['hashA']==x['hashB'] and 0<=x['covered']<=x['target'][0]*x['target'][1]
 assert sum(o['covered'] for o in z)==r['covered']==282788
 assert sum(o['target'][0]*o['target'][1] for o in z)==18595840 and sum(o['covered']>0 for o in z)==24
 assert sum(o['A'] for o in z)==6301 and sum(o['B'] for o in z)==3004
 assert r['changed']==0
if __name__=='__main__':
 import copy
 r=read('raster.json');verify(r)
 for key in ('A','B','triangles','hashA','covered','target','changed','peak'):
  x=copy.deepcopy(r);x['passes'][0][key]=-1
  try:verify(x)
  except AssertionError:continue
  raise AssertionError(key)
 print('isolated raster verified: 29 targets, 24 nonempty, 8 mutations detected')
