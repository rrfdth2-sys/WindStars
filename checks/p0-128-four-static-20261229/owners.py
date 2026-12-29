"""Label retained stock by factory, native role and physics owner. Coordinates stay private."""
from pathlib import Path
from collections import defaultdict,Counter
from hashlib import sha256
from struct import pack,unpack
import csv,json,sys
assert __debug__
def f32(x):return unpack('<f',pack('<f',x))[0]
def read(f):return json.loads(f.read_bytes())
def digest(f):return sha256(f.read_bytes()).hexdigest()
def group(s):
 path=[q.split('@')[-1].split(':')[0]for q in s['stack'] if '/world/sealed-cells.ts'not in q]
 module=path[0]
 if s['forge']:return module,'Forge'
 if module.endswith('m02-return-shared-mesh.ts'):return module,path[1].split('/')[-1]
 if module.endswith('m02-s43-carrier.ts'):return module,'transfer'if any('transfer-native-fixture' in x for x in path)else 'switch'
 if module.endswith('/physics.ts'):
  if len(path)>1 and path[1]!=module:return module,path[1].split('/')[-1]
  return module,'stream'if any('Physics.stream@'in x for x in s['stack'])else 'world'
 return module,'local'
columns='count original originalEnabled currentEnabled indexed hiddenAtSolve enabledAtSolve'.split()
def breakdown(values):
 return [len(values),sum(r['old']for r in values),sum(r['old']and r['enabled']for r in values),sum(r['enabled']for r in values),
  sum(r['indexed']for r in values),sum(r['masked']for r in values),sum(r['enabled']and not r['masked']for r in values)]
def write(out,labels,bins):
 with out.open('w')as f:
  w=csv.writer(f,lineterminator='\n');w.writerow(labels+columns)
  for key,items in sorted(bins.items(),key=lambda i:(-len(i[1]),i[0])):w.writerow(list(key)+breakdown(items))
def report(Z,P,d):
 root=Z/'map';q=read(root/'census.json');rows=q['rows']
 assert breakdown(rows)==[19636,19618,11935,11953,8206,6143,5810]
 assert not any(x['sensor']or not x['stack'] for x in rows)
 assert Counter(s['role']for s in rows)==dict(static=18994,kinematic=624,dynamic=18)
 assert sum(x['forge']for x in rows)==7784 and sum(x['forge']and x['enabled']for x in rows)==106
 assert read(root/'source.json')['states']==read(P/'spawn-idle/r3/source.json')['states'][:48]
 bins=defaultdict(list);kind=defaultdict(list)
 for s in rows:bins[(*group(s),s['role'],s['shape'])].append(s)
 write(d/'owners.csv',['factory','owner','body','shape'],bins)
 mesh=[s for s in rows if group(s)[1]=='m02-return-unified-closed.ts']
 raw=P/'webA/runner/web/v01f/return-closed.json'
 assert digest(raw)=='33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868'
 a=read(raw);caps=set(a['physicalCaps'])
 refs={id:src['origin'] for src in (a['sharedOrigins'],a['eastProfileSharedOrigin'])for id in src['partIds']}
 pieces=[p for s in a['sections']for g in s['partGroups'] for p in g]
 assert len(mesh)==len(pieces)==6439
 for c,p in zip(mesh,pieces,strict=True):
  groupName='head'if p['role']in ('running-head','rail-head','run-head')else 'cap'if p['id']in caps else 'fixed'
  assert c['shape']=='TriMesh'and c['indexed']and c['role']=='static'and c['enabled']and c['quat']==[0,0,0,1]
  pts=p['positions'];centroid=[sum(f32(x)/(len(pts)/3)for x in pts[i::3])for i in range(3)]
  origin=[192,16,192]if groupName=='head'else refs.get(p['id'],centroid)
  assert [f32(n)for n in origin]==c['xyz'],p['role']
  kind[(groupName,p['role'])].append(c)
 write(d/'roles.csv',['access','purpose'],kind)
 groups={k:breakdown([x for (j,r),v in kind.items()if k==j for x in v])for k in ('fixed','head','cap')}
 print('census',breakdown(rows),'rows',len(bins),'weld',breakdown(mesh),'purposes',len(kind),groups)
 assert {k:(v[0],v[5])for k,v in groups.items()}==dict(fixed=(4871,3910),head=(1546,1186),cap=(22,18))
if __name__=='__main__':report(*map(Path,sys.argv[1:]))
