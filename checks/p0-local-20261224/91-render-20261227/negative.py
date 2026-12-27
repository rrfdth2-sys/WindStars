"""Fault injection into disposable in-memory data only. No extra launches."""
from verify import *
from copy import deepcopy
a,b,p=[unpack(here/(k+'.raw.json')) for k in ['A','B','partial-A']]
partial=entries(p,'frame')
validateBuild()
ref=verify(a,b,partial)
same(ref,read('result'),'replay')
assert ref['status']=='HOLD' and ref['strictGate']=='FAIL'
assert not ref['wholeSceneEquivalentProven']
accept=[];detection=[]
def trial(label,change):
 copy=deepcopy(b)
 change(copy)
 try: verify(a,copy,partial)
 except AssertionError:accept.append(label);return
 raise RuntimeError('undetected '+label)
def edit(kind,index,path,value):
 def apply(data):
  obj=entries(data,kind)[index]
  for k in path[:-1]:obj=obj[k]
  obj[path[-1]]=value
 return apply
for key,value in [('empty',False),('offline',False),('expected','other'),('launcherHash','other'),('pools',0)]:
 trial('input '+key,edit('begin',0,[key],value))
for label,path,value in [
 ('camera',['main','camera',0],42),('actor',['actor',2],1415),('quality',['settings',0],0),
 ('worker count',['trace','active'],105),('fallback',['trace','fallback'],'wrong'),
 ('shadow',['shadow','draw'],164),('shadow sequence',['shadow','otherOrder'],'wrong'),
 ('omitted member',['main','groups',0,2],[]),('duplicate',['main','groups',0,2],[2245,2245]),
 ('material digest',['mirror','set'],'wrong'),('instance bytes',['main','signature','instancesAndColors'],'wrong'),
 ('postprocess',['post','draw'],1),('late object',['main','late'],['unexpected']),
 ('render error',['main','issues'],['bad geometry']),('changed buffer',['images','main','sha'],'wrong')
]:
 trial(label,edit('frame',0,path,value))
def cross(data):
 # Swap two whole source IDs. The flattened set and recorded counters stay identical.
 groups=entries(data,'frame')[0]['main']['groups']
 j=next(i for i,(_,_,ids) in enumerate(groups) if BLOCKS[TABLE[ids[0]][1]][0]==0 and TABLE[ids[0]][6:8]==TABLE[2245][6:8])
 groups[0][2][0],groups[j][2][0]=groups[j][2][0],groups[0][2][0]
trial('cross installation',cross)
# Both camera records changed identically. Simple A/B equality would miss this.
u,v=deepcopy(a),deepcopy(b)
for record in (u,v):
 entries(record,'frame')[7]['main']['camera'][12]+=10000
try: verify(u,v,partial)
except AssertionError as err:
 assert 'independent test of original source spheres' in str(err)
 accept.append('shared camera displacement')
else: raise RuntimeError('missing independent culling check')
def sample(data):
 q=entries(data,'frame')[7]['samples'][0]
 q[2]=1-q[2]
trial('depth query',sample)
trial('pixel mismatch masked',edit('pixels',2,['count'],0))
trial('pixel channel count',edit('pixels',2,['channels'],1))
trial('unpaired callback',edit('realtime',0,[3,'serial'],0))
trial('native triangles',edit('realtime',0,[1,'tri'],1))
trial('native draw count',edit('realtime',0,[4,'draw'],1))
# Detect even a single recorded difference against a perfect self comparison.
f=entries(a,'frame')[0]
assert not discrepancy([f],[f])['mismatches']
for label,path in [('worldLocal',['main','signature','worldLocal']),('structure',['mirror','signature','structure']),
 ('materials',['main','signature','materials']),('pixelBuffer',['images','shadow','sha']),('nonLampDrawSequence',['main','otherOrder'])]:
 z=deepcopy(f);sub=z
 for k in path[:-1]:sub=sub[k]
 sub[path[-1]]='changed'
 assert list(discrepancy([f],[z])['mismatches'])==[label]
 detection.append(label)
print(json.dumps(dict(replay='identical',assertionsRejected=accept,mismatchReported=detection,gate=ref['strictGate'],status=ref['status']),indent=2))
