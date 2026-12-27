"""Locate the first cold-start order differences in the archived 69 census.
Matching traversal ordinal, triangle count and call count is supporting evidence,
not a stable content ID across independent loads. No occlusion inference."""
import base64,sys,json,zlib
from pathlib import Path
from archive import *
def run(root):
 b=zlib.decompress(base64.b64decode((root/'census.00.b64').read_bytes()))
 assert digest(b)=='e3dae6baa8e8db32e8b4e2310d8d614402f26ad146d131851631c11d14db7a19'
 census=json.loads(b);pin=read('identity.json')
 assert census['entry']['expected']==pin['original']
 records={v['label'].split('-')[1]:decode(v) for v in read('raw.json')['sessions']}
 fresh=select(records['same'],'frame')[0]
 assert fresh['camera'][:16]+fresh['camera'][32:49]==census['cameras']['main']
 assert fresh['tag']=='meadow'
 out=[]
 for run in ('control','repeat'):
  for row in select(records[run],'independent'):
   if row['tag']!='meadow':continue
   for k in ('main','mirror'):
    src=census[k];target=row['targets'][k]
    if not target['order']:continue
    first,left,right,appearance=target['examples'][0]
    head=fresh['targets'][k]['samples'][1]['runs'][0][0]
    assert first<head and appearance and left[4]!=right[4]
    labels=[]
    for data in (left,right):
     match=[x for x in src if (x[0],x[6],x[7])==(data[0],data[4],data[3])]
     assert len(match)==1
     m=match[0];fam=census['labels'][m[2]]
     assert fam in ('Group','cc0') and fam!='m02.ridge-tide'
     labels.append(dict(ordinal=m[0],root=m[1],family=fam,triangles=m[6],instances=m[9]))
    out.append(dict(left=row['prev'],right=run,channel=k,firstDifference=first,firstBatch=head,examples=labels))
 assert len(out)==5
 return dict(census=digest(b),method='Ordinal + calls + triangle count, meadow only. Same settings and camera. Not a cross-boot asset ID.',examples=out)
if __name__=='__main__':
 report=run(Path(sys.argv[1]));save('order-evidence.json',report,'--check' in sys.argv)
 print(len(report['examples']))
