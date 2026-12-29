"""Offline, private bake of a known section. No map, positions or pack published."""
from pathlib import Path
from collections import Counter,defaultdict
import hashlib,sys,struct,json,math,time,resource
assert __debug__
start=time.perf_counter_ns()
cpu=time.process_time_ns()
src=Path(sys.argv[1]).read_bytes()
dest=Path(sys.argv[2]).resolve()
def hashbytes(b):return hashlib.sha256(b).hexdigest()
def f(v):return struct.unpack('<f',struct.pack('<f',v))[0]
def raw(obj):return json.dumps(obj,sort_keys=True,separators=(',',':'),allow_nan=False).encode()
assert hashbytes(src)=='33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868'
j=json.loads(src)
assert j['mode']=='CLOSED_NO_VEHICLE' and j['routeGrant'] is False and not j['linkIds']
section='north-real-cw-main-tunnel'
s,=[s for s in j['sections'] if s['id']==section]
assert s['root']=='67bce9df85788f83d8b9683dc9ccfe59c17e25ef262c529c6c387c96fcd55795'
parts=sum(s['partGroups'],[])
assert list(map(len,s['partGroups']))==[400,60] and len(parts)==460
by={p['id']:p for p in s['partGroups'][0]}
reserved=set(j['physicalCaps']+j['sharedOrigins']['partIds']+j['eastProfileSharedOrigin']['partIds'])
roles=Counter(p['role']for p in parts)
base='m02.north.cw-main.underpass.'
prism=[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0]
def vertices(p):
 a=p['positions']
 return [tuple(f(x)for x in a[i:i+3])for i in range(0,len(a),3)]
def triangles(p):
 v=vertices(p);ix=p['indices']
 return [tuple(v[k]for k in ix[i:i+3])for i in range(0,len(ix),3)]
def oriented(t):return min(t,t[1:]+t[:1],t[2:]+t[:2])
def shell(group):
 # Only a complete four-corner common face with BOTH reversed triangles
 # can disappear. All original outer triangles survive, with their winding.
 cancel=set()
 for i,(a,b) in enumerate(zip(group,group[1:])):
  assert vertices(a)[4:]==vertices(b)[:4]
  assert Counter(oriented(t)for t in triangles(a)[2:4])==Counter(oriented(t[::-1])for t in triangles(b)[:2])
  cancel.update([(i,2),(i,3),(i+1,0),(i+1,1)])
 out=[t for i,p in enumerate(group) for j,t in enumerate(triangles(p)) if (i,j)not in cancel]
 assert len(cancel)==4*(len(group)-1)
 v={};ed=Counter();ix=[]
 for t in out:
  assert len(set(t))==3
  for a,b in zip(t,t[1:]+t[:1]):
   ix.append(v.setdefault(a,len(v)))
   ed[a,b]+=1
 assert all(k==1 and ed[b,a]==1 for (a,b),k in ed.items())
 assert len(v)-len(ed)//2+len(out)==2
 assert max(max(p[k]for p in v)-min(p[k]for p in v) for k in range(3))<7
 origins=[round(sum(p[k]for p in v)/len(v)) for k in range(3)]
 local=[f(x-origins[k])for p in v for k,x in enumerate(p)]
 assert [x+origins[n%3]for n,x in enumerate(local)]==[x for p in v for x in p]
 return origins,local,ix,len(cancel)
def pack():
 blobs=[];census=[];members=set()
 # Freeze portals, both end areas, the independent relief panels 4..7 and
 # their neighbours. Short leftovers near these exclusions stay individual.
 for side,begin,end in [('left',1,21),('right',9,21),('crown',1,21)]:
  role='supported-closed-crown-under-old-road' if side=='crown' else 'sill-supported-sealed-wall'
  n=end-begin+1;blocks=math.ceil(n/8)
  for block in range(blocks):
   lo=begin+(n*block)//blocks;hi=begin+(n*(block+1))//blocks
   ids=[base+side+'.'+str(i) for i in range(lo,hi)]
   group=[by[i] for i in ids]
   assert all(p['indices']==prism and len(p['positions'])==24 and p['role']==role and p['color']==0x686157 for p in group)
   assert not members.intersection(ids) and not reserved.intersection(ids)
   members.update(ids)
   o,v,t,cancel=shell(group)
   gid='m02.bore128.'+side+'.'+str(lo)+'-'+str(hi-1)
   blobs.append(dict(id=gid,parts=ids,role=role,origin=o,vertices=v,indices=t))
   census.append(dict(key=gid,source=len(ids),purpose=role,afterFaces=len(t)//3,removedInternalFaces=cancel,vertices=len(v)//3))
 assert len(blobs)==8 and len(members)==55
 return blobs,census,members
blobs,census,members=pack()
assert pack()[0]==blobs
allparts=[p for s0 in j['sections'] for group in s0['partGroups'] for p in group]
assert len(allparts)==6439
assert len({p['id']for p in allparts})==6439
assert not members.intersection(p['id']for p in allparts if p['role']in ['running-head','rail-head','run-head'])
def count(pp):return sum(len(p['indices'])//3 for p in pp)
packBytes=raw(blobs)
summary=dict(source=hashbytes(src),section=section,root=s['root'],roles=roles,groups=census,
 siteCount=len(parts),siteFaces=count(parts),routeCount=len(allparts),routeFaces=count(allparts),
 siteProtected=len(parts)-len(members),selected=Counter(by[i]['role']for i in members),
 retained=Counter(p['role']for p in parts if p['id']not in members),
 sourceMembers=len(members),sourceFaces=count([by[i]for i in members]),bakedMembers=len(blobs),bakedFaces=count(blobs),
 packDigest=hashbytes(packBytes),packBytes=len(packBytes),closedBarriers=len(j['physicalCaps']),
 offlineMs=(time.perf_counter_ns()-start)/1e6,offlineCpuMs=(time.process_time_ns()-cpu)/1e6,peakKiB=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss)
for name,data in [('private.bore.json',packBytes),('bake.json',json.dumps(summary,indent=1,sort_keys=True).encode()+b'\n')]:
 with (dest/name).open('xb')as fp:fp.write(data)
print({k:summary[k]for k in ['siteFaces','routeFaces','sourceMembers','sourceFaces','bakedMembers','bakedFaces','packDigest','packBytes','offlineMs']})
