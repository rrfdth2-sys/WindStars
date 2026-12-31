"""Retain coarse geometry/material classifications for objects with no usable scene owner."""
from pathlib import Path
import sys,json,io,hashlib,base64,gzip,csv,collections
assert __debug__
base=Path(__file__).resolve().parent
read=lambda n:(base/n).read_bytes()
J=lambda n:json.loads(read(n))
idx=J('rows.json')
blob=gzip.decompress(base64.b64decode(b''.join(read(n)for n in idx['parts'])))
assert hashlib.sha256(blob).hexdigest()==idx['sha256']
raw=json.loads(blob)
ids={i for i,x in raw['objects'].items()if raw['names'][x[0]]=='other-unnamed'}
output='unnamed.json'
if len(sys.argv)>1:
 assert len(sys.argv)==3 and sys.argv[1]=='--extract'
 a=Path(sys.argv[2]).read_bytes()
 assert hashlib.sha256(a).hexdigest()==J('provenance.json')['rawSha256']['stock']
 data=json.loads(a)['objects']
 keys=['kind','type','mt','levels','rootType']
 groups=[];rows={}
 for i in sorted(ids,key=int):
  k=[data[i][p]for p in keys]
  if k not in groups:groups.append(k)
  rows[i]=groups.index(k)
 (base/output).write_text(json.dumps(dict(keys=keys,groups=groups,rows=rows),separators=(',',':'))+'\n')
info=J(output)
assert set(info['rows'])==ids
t=io.StringIO();w=csv.writer(t,lineterminator='\n')
w.writerow(['view','pass',*info['keys'],'calls','triangles'])
for f in raw['frames']:
 for k,phase in f['phases'].items():
  total=collections.defaultdict(lambda:[0,0])
  for r in phase['ordered']:
   i=str(r[0])
   if i not in ids:continue
   a=total[info['rows'][i]]
   a[0]+=1
   if not raw['objects'][i][1]&48:a[1]+=r[2]*r[3]//3
  for key,pair in sorted(total.items()):w.writerow([f['view'],k,*info['groups'][key],*pair])
print(t.getvalue(),end='')
