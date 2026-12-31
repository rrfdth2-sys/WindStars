"""Offline reconstruction from the ordered submission relations. Never launches a game."""
import sys,hashlib,base64,gzip,json,io,csv,collections
from pathlib import Path
assert __debug__
root=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
read=lambda n:(root/n).read_bytes()
J=lambda n:json.loads(read(n))
idx=J('rows.json')
data=gzip.decompress(base64.b64decode(b''.join(read(n).strip() for n in idx['parts']),validate=True))
assert sha(data)==idx['sha256'] and len(data)==idx['bytes']
raw=json.loads(data)
N=raw['names'];O={int(i):r for i,r in raw['objects'].items()}
seq=raw['sequence'];frames=raw['frames']
assert len(O)==idx['objects'] and len(seq)==71 and len(frames)==3
def telemetry(sub,digest):
 t=gzip.decompress(base64.b64decode(read('../c03-drybank-'+sub+'-20261231/web.jsonl.gz.b64.00')))
 assert sha(t)==digest
 entries=list(map(json.loads,t.splitlines()))
 w=[x for x in entries if x['kind']=='frame']
 swim=[x for x in w if x['anim']=='swim']
 def limits(key):
  a=[r['renderer'][key]for r in swim];return [min(a),max(a)]
 return {x['step']:x for x in w},dict(samples=len(swim),calls=limits('calls'),triangles=limits('triangles'),
  below3k=[r['step']for r in swim if r['renderer']['calls']<3000])
w,web=telemetry('shore-web','b0426f9ca60acbfd6620e372824960d11d7c6b7f210f9fe2831a4b3ea0358403')
_,ref=telemetry('rise-display','93f81686fe593be1d351d3608af5bf8af29e3c99e751b511f169ce82e9cef607')
C=collections.Counter
q=C();saving=C()
for r in seq:
 step=r[0];saving[r[8]-r[10]]+=1
 if step not in w:continue
 x=w[step]
 assert r[1:7]==[x[k] for k in ('p','anim','pose','grounded','active','colliders')]
 assert x['renderer']==dict(calls=r[8],triangles=r[9])and x['size']==[844,390]and x['quality']==2
 q[r[7]-x['queries']]+=1
assert sum(q.values())==63 and set(q)=={64,65}
summary=dict(status='HOLD/OFF',basis='DryBank 876 stock CPU submission observation. Synthetic DOM inputs. Not GPU, FPS or pixels.',
 stockWeb_d1c3662=web,contextOnly_4473524=ref,
 alignedStockFrames=sum(q.values()),cumulativeQueryDeltaCPUminusWeb=q,abSamples=len(seq),callsSavedHistogram=saving,
 changedSourceMaterialIds=len(raw['materialRenumbered']),views={})
def family(r):return N[O[r[0]][0]]
def flags(r):return O[r[0]][1]
def tris(r):return 0 if flags(r)&48 else r[2]*r[3]//3
def cnt(rs):
 rs=list(rs);return [len(rs),sum(map(tris,rs))]
def match(rs,pred):return cnt(filter(pred,rs))
def stats(rs):
 a,b=cnt(rs)
 return dict(calls=a,triangles=b,points=sum(r[2]*r[3]for r in rs if flags(r)&16),lines=sum(r[2]*r[3]//2 for r in rs if flags(r)&32))
owners=[['view','pass','owner','calls','triangles','instancesOrSingles','transparentSource','emptyRanges','plainOutsideDraws','plainOutsideTriangles','hookOutsideDraws','hookOutsideTriangles','rawOutsideInstances','rawOutside100m','unclassifiedCalls']]
table=[['view','pass','stockCalls','stockTriangles','testCalls','testTriangles','sharedWithOtherCameraIDs','projectionExcludedHidden','differentLayer','outside','listedNoDraw','reorderedRetained','sameObjectDuplicates','plainKeyDuplicates']]
for f in frames:
 v=f['view'];a,b=f['A'],f['B'];d=f['phases']
 s=next(x for x in seq if x[0]==f['step'])
 assert s[0]in w
 T={i[0]:i for i in f['tiles']};h={i for i in T if not T[i][6]}
 for i,(_,group,n,c,t,index,vis,cast)in T.items():
  assert n==c==t and (index==-1 if group=='meadow'else index>=0)and not cast
  assert (not vis)==(n==0 and index<=0)
 assert a['light']==b['light']and a['light']['map']==[1536,1536]
 pa=a['passes'];pb=b['passes']
 assert pa['main']['shadows']==1 and pa['mirror']['shadows']==1 and pa['main']['auto'] and not pa['mirror']['auto']
 assert pa['main']['target']==[844,390]and pa['mirror']['target']==[768,480]
 R={p:u['ordered']for p,u in d.items()}
 E={p:[r for r in rs if r[0]not in h]for p,rs in R.items()}
 ids={p:{r[0]for r in rs}for p,rs in R.items()}
 common=ids['main']&ids['mirror']
 def flat(z):return z['mirror']+z['shadow']+z['main']+z['grade']
 rows=flat(R)
 for src,u in [(a,R),(b,E)]:
  assert stats(flat(u))==src['totals']
  assert len(src['copies'])==2 and src['copies'][1][1]==src['totals']['calls']-1
  for p,desc in src['passes'].items():
   assert pa[p]['camera']==pb[p]['camera']
   assert stats(u[p]+(u['shadow']if p=='main'else []))==desc['actual']
   pr=desc['projected']
   assert pr['primitives']==sum(pr[k]for k in ('hidden','differentLayer','outside','material','listed','other'))
   assert pr['listed']==pr['listedNoDraw']+pr['directObjects'] and len(u[p])==pr['directObjects']
 assert cnt(rows)==s[8:10]and cnt(flat(E))==[s[10],s[9]]
 lost=[r for r in rows if r[0]in h]
 assert all(r[2]==0 and family(r)==T[r[0]][1]for r in lost)
 assert all(i not in ids['shadow'] for i in h)
 for p,rs in R.items():
  assert len(ids[p])==len(rs)
  keys=[(*O[r[0]][2:],*r[1:7])for r in rs if not flags(r)&3]
  assert len(keys)==len(set(keys))
  keep=E[p]
  seen=[r[0]for r in keep];new=seen.copy()
  for ix,obj in d[p]['reordered']:new[ix]=obj
  assert sorted(seen)==sorted(new)
  transp=lambda arr:[k for k in arr if O[k][1]&4]
  assert transp(new)==transp(seen)
  proj=pa[p]['projected']if p!='shadow'else {}
  table.append([v,p,*cnt(rs),*cnt(keep),len(common)if p in ['main','mirror']else '',*[proj.get(k,'')for k in ('hidden','differentLayer','outside','listedNoDraw')],len(d[p]['reordered']),0,0])
  for name in sorted(set(map(family,rs))):
   group=[r for r in rs if family(r)==name]
   owners.append([v,p,name,*cnt(group),sum(r[3] for r in group),sum(bool(flags(r)&4)for r in group),sum(r[2]==0 for r in group),
    *match(group,lambda r:r[7]==1 and r[10]),*match(group,lambda r:r[7]==2 and r[10]),sum(max(r[8],0)for r in group),sum(r[9]for r in group),sum(not r[7]for r in group)])
 assert all('13103' in k for k in f['otherBounds'])
 assert N[O[13103][0]]=='effects-pool'
 cams=R['main']+R['mirror']
 def both(*names):return match(cams,lambda r:family(r)in names)
 def area(pred):return match(rows,pred)
 summary['views'][v]=dict(step=s[0],p=s[1],animation=s[2:4],active=s[5],colliders=s[6],
  stock=cnt(rows),guard=cnt(flat(E)),removedByFamily=C(map(family,lost)),otherEmpty=match(flat(E),lambda r:not r[2]),
  mainAndMirrorSameIDs=len(common),mainOnly=len(ids['main']-common),mirrorOnly=len(ids['mirror']-common),
  mirroredNotListedMain=C(f['notListed']['main'].get(str(k),'listedNoDraw')for k in ids['mirror']-common),
  shadowAlsoMain=len(ids['shadow']&ids['main']),orderedIDsMoved=sum(len(t['reordered'])for t in d.values()),
  changedMaterialMap=len(f['materialIDChanges']),otherBounds=list(f['otherBounds']),
  ridgePlusExchange=both('m02.ridge-tide','m02.ridge-tide.exchange.physical-lab'),
  tree5=both('CommonTree_5'),trees=both('CommonTree_5','CommonTree_1','Pine_2','Pine_5','TwistedTree_1'),
  heroAll=area(lambda r:family(r)in ('hero','hero-outline')),byCalls=C(map(family,rows)).most_common(6),
  byTris=sorted([[k,*match(rows,lambda r:family(r)==k)]for k in set(map(family,rows))],key=lambda u:(-u[2],u[0]))[:10],
  rawWholePlain=area(lambda r:r[7]==1 and r[10]),rawWholeHook=area(lambda r:r[7]==2 and r[10]),
  rawUnclassified=area(lambda r:not r[7]),geometryOutside100mInstances=sum(r[9]for r in rows))
for path,items in [('owners.csv',owners),('passes.csv',table)]:
 buf=io.StringIO();csv.writer(buf,lineterminator='\n').writerows(items)
 if sys.argv[1:]==['--emit']:(root/path).write_bytes(buf.getvalue().encode())
 else:assert read(path)==buf.getvalue().encode()
print(json.dumps(summary,indent=1,ensure_ascii=False))
