"""Offline verification of published, de-identified data. Requires only Python 3.10+."""
from pathlib import Path
import collections,csv,json,hashlib,math,re
assert __debug__
base=Path(__file__).resolve().parent
def load(name):return json.loads((base/name).read_bytes())
def rows(name):return list(csv.DictReader((base/name).open()))
def digest(f):return hashlib.sha256((base/f).read_bytes()).hexdigest()
names=[]
for line in (base/'SHA256SUMS').read_text().splitlines():
 checksum,name=line.split('  ')
 assert re.fullmatch(r'[A-Za-z0-9._-]+',name) and digest(name)==checksum
 names.append(name)
assert len(names)==len(set(names)) and 'verify.py'in names
source=load('source.json')
ev=load('evidence.json')
audit=load('audit.json')
assert source['source']=='437291b92faa19561ae6b32c5e95fe442f11acd1' and source['assets']==101 and source['files']==861
assert (ev['decision'],ev['testedGameChange'],ev['apk'],ev['cellCandidates'])==('HOLD',False,False,1560)
s=audit['sums']
assert (s['checks'],s['measuredGrids'],s['observedVertices'],s['shadowSubmissions'],s['masked'])==(912,999,19332273,0,0)
assert (s['originalRouteDigests'],s['arrivalDigests'],s['directPriorBuffers'])==(182,4,34)
assert s['maxSway']<=1 and s['maxLocalOffset']<.411 and s['minStaticY']>.5 and s['minDisplacedFloor']>0
assert audit['stepsChanged']==0 and audit['guards'] and not (audit['web']or audit['android']or audit['optimization'])
m=audit['witness']
assert all(m[x]for x in ('offscreen','maskRollbackResident','absentPredicateNeverCalled','originalGeometryRestored'))
assert (m['residentCalls'],m['absentCalls'],m['residentReceipts'],m['absentReceipts'],m['maskedDraw'],m['restoredDraw'])==(1551,0,1,0,48,4782)
assert m['summary']==dict(layer='meadow',generated=1560,removed=1551,kept=9,before=21744,after=108)
assert .419*1.15*2<1 and .13+.58*.419*1.15<.411 and .19+.29/(4*.65)+.49<.8 and .58-.075-.58>-1
def stats(vals):
 a=sorted(vals)
 return dict(n=len(a),total=sum(a),p50=a[(len(a)-1)//2],p95=a[(95*len(a)+99)//100-1],peak=a[-1])if a else {}
def group(seq):
 return {c:stats(int(r[c])for r in seq)for c in ('original','due','promoted','promotedDraw')}
def summary(seq):
 return dict(n=len(seq),first=[int(seq[0][n])for n in ('original','due','union')],
   original=sum(int(r['original'])for r in seq),demand=sum(int(r['due'])for r in seq),
   warm=group(seq[1:]),newBursts=sum(int(r['due'])>0 and int(r['original'])==0 for r in seq[1:]))
def valid(r,q):
 assert int(r['q'])==q
 n=2*q+3
 limit=(1<<(n*n))-1
 count,mask,sm,sr,bm,br,cm,cr=[int(r[x],16)for x in ('count','mask','sphere','reflected','boxMain','boxReflect','cm','cr')]
 assert not (count|mask|sm|sr|bm|br|cm|cr)&~limit and not mask
 main=sm&count;mirror=sr&count;union=main|mirror;need=cm|cr|mask
 assert not(main&~cm or mirror&~cr or bm&~main or br&~mirror)
 assert not (sr|br|cr) or int(r['mirror'])==1
 assert not int(r['mirror'])or q>0
 assert int(r['testNs'])>=0
 assert bool(main)==bool(int(r['mainTri']))and bool(mirror)==bool(int(r['reflectTri']))
 for name,b in zip(('main','reflection','union','demand'),(main,mirror,union,need)):assert int(r[name])==b.bit_count()
 return union,need,limit
def step(r,q,prev=(0,0,0),independent=False):
 # Move prior bitmaps into the new grid. No string keys or world coordinates needed.
 n=2*q+3
 dx,dz=int(r['dx']),int(r['dz'])
 def shift(bits):
  v=0
  for x in range(n):
   for z in range(n):
    if 0<=x+dx<n and 0<=z+dz<n and bits>>(n*(x+dx)+z+dz)&1:v|=1<<(n*x+z)
  return v
 old,ready,drawn=map(shift,prev)
 draw,need,allbits=valid(r,q)
 due=need&~ready
 promoted=due&old
 current=ready|need
 result={k:v.bit_count()for k,v in dict(original=allbits&~old,due=due,promoted=promoted,promotedDraw=promoted&draw,newDraw=draw&~drawn).items()}
 if not independent:
  assert result=={k:int(r[k])for k in result}
  assert int(r['resident'])==current.bit_count()
 return (allbits,current,draw),result
index={};pairs=0;mr=0
for q in range(4):
 stream=rows(f'q{q}.csv')
 assert len(stream)==228
 e=ev['quality'][str(q)]
 seq=collections.defaultdict(list)
 for r in stream:
  seq[r['seq']].append(r)
  index[q,r['seq'],int(r['i'])]=r
  pairs+=(2*q+3)**2
 assert [len(seq[k])for k in ['route','A1','A2','look','mouth','shaft','reverse']]==[182,2,2,8,22,9,3]
 assert e['window']==(2*q+3)**2
 assert e['mirrors']==sum(int(r['mirror'])for r in stream)==(198 if q else 0)
 mr+=e['mirrors']
 assert e['onlyMirrorPairs']==sum(int(r['union'])-int(r['main'])for r in stream)==(9 if q==3 else 0)
 assert e['emptyRangePairs']==sum(e['window']-int(r['count'],16).bit_count()for r in stream)
 assert e['costNs']==stats(int(r['testNs'])for r in stream)
 for name,ls in seq.items():
  prev=(0,0,0)
  for i,r in enumerate(ls):
   assert int(r['i'])==i+(2 if name=='A2'else 0)
   assert bool(r['oldGrassThreadNs'])==(q==2 and name in ('route','A1','A2'))
   if q==2 and name in ('A1','A2'):
    assert int(r['oldGrassThreadNs'])==ev['priorArrival'][name][i]['threadNs']
   prev,_=step(r,q,prev)
  assert e['grouped'][name]==summary(ls)
 cross=[r for r in seq['route'][1:]if int(r['original'])]
 assert len(cross)==11 and group(cross)==e['routeCrossings']and group(seq['route'][4:15])==e['swing']
 assert (e['routeCrossings']['original']['peak'],e['routeCrossings']['due']['peak'])==(2*q+3,[3,5,7,10][q])
 for name,r in e['transitions'].items():
  a,i,b,j=re.fullmatch(r'([a-z]+)(\d+)_to_([a-z]+)(\d+)',name).groups()
  p=index[q,'A1'if a=='landing'else a,int(i)];x=index[q,b,int(j)]
  # Local origin coincidence or disjointness is separately checked by the private reducer.
  prev=step(p,q,independent=True)[0] if a!='shaft'else (0,0,0)
  answer=step(x,q,prev,True)[1]
  assert r==answer
 assert [step(r,q,(0,0,0),True)[1]['due']for r in seq['look']]==[int(r['demand'])for r in seq['look']]
 assert e['starts']==[{z:int(r[z])for z in ('original','due','promoted','promotedDraw','newDraw')}for r in seq['look']]
assert pairs==ev['cellVisits']==37392 and mr==s['mirrorPasses']==594
detail={}
for r in rows('detail.csv'):
 q=int(r['q']);key=(q,r['seq'],int(r['i']))
 step(r,q);detail[key]=r
 if key in index:
  a=index[key]
  for k in ('sphere','reflected','boxMain','boxReflect','count','cm','cr','mainTri','reflectTri'):assert r[k]==a[k]
assert len(detail)==ev['additionalViews']==9 and sum((2*q+3)**2 for q,_,_ in detail)==ev['extraCellVisits']==441
for q in range(4):
 r=detail[q,'A1',0]
 assert [int(r[k])for k in ('main','demand','mirror')]==[[0,0,0],[2,5,0],[7,14,0],[13,25,0]][q]
assert all(int(index[2,n,i]['mainTri'])==13253 for n,i in [('A1',0),('A1',1),('A2',2),('A2',3)])
assert [int(index[2,'shaft',i]['main'])for i in range(9)]==[0,1,6,9,15,18,23,24,21]
assert [int(index[2,'mouth',i]['mirror'])for i in range(22)]==[0]*9+[1]*13
assert [int(index[2,'look',i]['due'])for i in range(8)]==[14,5,0,6,24,0,0,0]
assert [int(index[2,'reverse',i]['due'])for i in range(3)]==[19,22,0]
assert [int(index[2,'route',i]['due'])for i in (4,6,8,10,12,14)]==[7,0,5,0,5,0]
ra=load('raster.json')
assert len(ra)==61 and sum(x['prior']for x in ra)==12
assert sum(x.get('offN',0)for x in ra)==785 and sum(x.get('outsideN',0)for x in ra)==456
im={}
for f in ra:
 k,i=f['key'].split('-');q=f['q'];view=f['mode']
 im[q,f['key'],view,f['detail']]=f
 r=(detail if f['detail']else index)[q,'A1'if k=='landing'else k,int(i)]
 reflect=view.endswith('mirror')
 assert (int(r['reflection'if reflect else 'main']),int(r['reflectTri'if reflect else 'mainTri']))==(f['n'],f['tri'])
 assert f['onlyN']==(int(r['union'])-int(r['main'])if reflect else 0)
 assert f['drop']==f['delta']==0 and re.fullmatch(r'[a-f0-9]{64}',f['hash'])
 if f['detail']:
  assert f['offN']==f['allN']-f['n']
  assert f['outsideN']==(int(r['count'],16)&~(int(r['cm'],16)|int(r['cr'],16))).bit_count()
  assert all(f[key]==0 for key in ('offPx','windOffPx','offDelta','outsidePx','windOutsidePx'))
 if reflect:
  assert f['beyondMain']==(int(r['count'],16)&int(r['reflected'],16)&~int(r['cm'],16)).bit_count()
for mode,px in [('landscape',844),('touch',376)]:
 a=im[2,'landing-0',mode,True]
 assert (a['px'],a['offN'],sum(n>0 for n in a['solo']),sum(n>0 for n in a['omit']))==(px,42,3,3)
 assert a['offPx']==a['offDelta']==0
assert im[2,'landing-0','landscape',True]['hash']==im[2,'landing-0','landscape',False]['hash']
for key,omit,changed in [('down-0',25,2360),('down-1',13,1557)]:
 a=im[2,key,'q2mirror',True]
 assert (a['onlyN'],a['beyondMain'],a['beyondMainDelta'])==(omit,10,changed)
assert im[3,'route-148','q3mirror',True]['onlyDelta']==0
for key,mode,count,changed in [('reverse-1','landscape',21,17894),('reverse-1','q2mirror',7,774),('up-0','touch',12,47929)]:
 a=im[2,key,mode,key=='up-0']
 assert (a['initiallyDeferred'],a['deferredDelta'])==(count,changed)
print('PASS: manifest',len(names),'files,',pairs,'grid observations + 441 targeted, 61 raster results. HOLD; no candidate.')
