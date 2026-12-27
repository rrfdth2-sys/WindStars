"""Read-only regeneration of the chart, CSV samples, report and bound witnesses."""
from verify67 import *
from measure67 import body,coach,exportXYZ
from report67 import report
from plot67 import svg
assert __debug__
class Compare:
 def __init__(self,path):self.path=path
 def __truediv__(self,k):return Compare(self.path/k)
 def write_bytes(self,b):
  ref=self.path.read_bytes()
  # Compare the actual CSV independent of the host zlib header.
  if self.path.suffix=='.gz':b,ref=map(gzip.decompress,(b,ref))
  assert ref==b,self.path.name
  print('Matched',self.path.name,len(b.splitlines())-1,'sample rows')
def derived(d):
 rows,m,e=evidence(d/'raw');a=read(d/'audit.json');g=read(d/'clearance.json')
 assert m['session']['id']==a['session']==g['session'] and a['ticks']==len(rows)==g['steps']
 assert a['project']==m['projectionsSha256'] and a['raw']==m['rawSha256']
 assert g['geometrySHA']=='6028ccebc6f9e1dbfc05536427772ccee6387a99187b6725cddc20bd15840cf6'
 exportXYZ(Compare(d),rows,m,e,a)
 assert (d/'route.svg').read_text()==svg(rows,a,m)
 assert (d/'README.zh-CN.md').read_text()==report(rows,m,e,a,g)
 count=0
 def verify(q,measure,relative,method):
  nonlocal count
  i=q['n'];pos=measure(rows[i-1]);assert pos==q['point']
  ref=q['reference'];dist=math.dist if method=='XYZ'else xz
  near(dist(pos,ref),q['min']);near(q['min']-q['halfStep']-relative,q['bound'])
  if method=='XZ' and measure==body and q['n']==15559:
   # The active Tide running rail and the origin of the closed lead share an XZ-plan tangent.
   assert q['min']<.001 and q['bound']<0 and q['index']==3
  else:assert q['bound']>0
  count+=1
 for name,table in g['groups'].items():
  measure={'avatar':lambda r:r['p'],'transfer':lambda r:r['p'],'coach':coach,'Tide':body}[name]
  for feature,results in table.items():
   for k,v in results.items():
    if name=='transfer':assert 4138<=v['n']<=7086
    verify(v,measure,.011 if feature in ('rails','closedLead')else 0,'XZ' if feature=='rails'else k)
 print('Matched chart, report and',count,'distance witnesses')
if __name__=='__main__':derived(here)
