"""Corroborate reflection submissions and zero-count callbacks using real WebGL."""
import json,sys
from pathlib import Path
from verify import load,digest,sha
assert __debug__
def check(a):
 d=load('evidence')
 assert a['browser']==d['browser'] and a['digest']==d['digest'] and a['oldHash']==d['oldHash']
 assert a['alive'] and not a['errors'] and not a['error'] and not a['timing'] and digest(a['recordSha256'])
 for k in ['offline','world','ground','gpu','size','quality','adaptive','old','total','active','buffers','vehicles','lifts','cap','routable']:
  assert a['init'][k]==d['init'][k]
 assert [t['label'] for t in a['rows']]==['away','grass','water']
 for t in a['rows']:
  trip=next(t0 for t0 in d['trips'] if t0['label']==t['label'])
  assert trip['plan']==t['plan']
  x,y,z=t['sides']
  assert x==z and [x['path'],y['path']]==['A','B']
  for side in t['sides']:
   assert sum(side['gl'])==side['draw'] and side['glTri']==side['tri']
   assert side['direct']==side['draw']+len(side['noDraw'])
   for zero in side['noDraw']:
    assert zero['geo']=='PlaneGeometry' and zero['mat']=='ShaderMaterial' and zero['count']==0 and zero['indices']==6
  assert x['direct']-y['direct']==t['plan']['skipped'] and x['draw']-y['draw']==trip['skipped']
  if t['label']=='away':
   assert y['gl']==[0,0,0,0] and y['tri']==0 and len(x['noDraw'])==1
   assert [r['outside'] for r in t['diffs']]==[368640,0,368640] and not any(r['inside'] for r in t['diffs'])
  else:
   assert x['noDraw']==y['noDraw'] and len(x['noDraw'])==1 and x['tri']-y['tri']==12*trip['skipped']
   assert all(q['peak']==1 and q['inside']>0 and not q['outside'] for q in t['diffs'])
if __name__=='__main__':
 if len(sys.argv)>1:
  p=Path(sys.argv[1]);a=json.loads(p.read_bytes());a['recordSha256']=sha(p)
  del a['init']['avatar']
  check(a);print(json.dumps(a,ensure_ascii=False,indent=2))
 else:check(load('account'));print('GL calls and triangles agree. Same-target reflection still differs.')
