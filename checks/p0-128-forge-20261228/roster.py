"""Validate the boot inventory and group colliders by the first non-generic module."""
from pathlib import Path
from collections import Counter
import json,sys
import driver
from verify import j,sha,digest
assert __debug__
def read(d):
 m=j(d/'meta.json');r=j(d/'source.local.json')
 assert m['code']==0 and m['driver']==sha((d/'yard.mjs').read_bytes())
 assert j(d/'complete.local.json')['state']=='ORIGIN_CENSUS'
 rows=r['rows'];s=r['stock123'];g=r['g'];b=r['b']
 assert len(rows)==s['world']==len({x[-1]for x in rows})
 assert sum(x[2]for x in rows)==s['enabled']and sum(x[2]and x[4]==-1 for x in rows)==s['enabledStatic']
 assert sum(x[4]==-1 for x in rows)==s['fixed']and sum(x[1]=='TriMesh'for x in rows)==s['mesh']
 assert sum(x[6]for x in rows if x[1]=='TriMesh')==s['tri']
 assert b['total']==g['owned'] and g['vehicles']==5 and g['lifts']==2 and g['bodies']==s['bodies']
 assert b['active']==106 and b['buffers']==[True,True] and not b['fallback']and b['steps']==0
 groups={};h={}
 for source,shape,en,sensor,parent,at,size,rot,_ in rows:
  label=next((v for v in source if not v.startswith('physics.')),source[0] if source else 'unattributed').split(':')[0]
  assert '/'not in label or label.startswith(('world/','cartography/','water/'))
  c=groups.setdefault(label,Counter())
  c.update(['all',shape,'enabled'if en else 'disabled','static'if parent==-1 else 'body'])
  if sensor:c.update(['sensor'])
  if shape=='TriMesh'and size==12:c.update(['twelveFace'])
  h.setdefault(label,[]).append([shape,en,sensor,parent,at,size,rot])
 for label,c in groups.items():c['poseAndDimensions']=digest(h[label])
 return dict(source=m['source'],test=m['driver'],raw=sha((d/'source.local.json').read_bytes()),guard=b,stock=s,groups=groups)
def main(dest,a,b):
 left,right=read(a),read(b)
 assert left['source']=='c904e5237d2bdf7475369a4d2f63e4f299c8aaa3604ed359727206854fd96513'
 assert right['source']=='ee4ed1c6af9d0678d7e28449162f4f89f9136a052365979bdae3394412ab878e'
 x,y=left['groups'],right['groups'];diff={m:x.get(m,Counter())['all']-y.get(m,Counter())['all']for m in x.keys()|y.keys()}
 diff={k:v for k,v in sorted(diff.items())if v}
 print('origin changes',diff)
 assert sorted(v for v in diff.values()if abs(v)>1)==[788,1374,2715] and sum(diff.values())==4877
 assert x['cartography/m02-return-shared-mesh.ts']==y['cartography/m02-return-shared-mesh.ts']
 assert x['unattributed']==y['unattributed'] and x['unattributed']['all']==3
 dest.write_text(json.dumps(dict(note='After arming, before step 1. One creation stack per surviving collider. Ignore generic Physics helpers where possible. Pose hash includes mesh triangle counts but not vertex data. No timing claims.',reductions=diff,baseline=left,candidate=right),sort_keys=True,indent=1)+'\n')
if __name__=='__main__':main(*map(Path,sys.argv[1:]))

