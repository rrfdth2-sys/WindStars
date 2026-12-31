"""Condense two native object captures and two already archived Web sessions. No game writes."""
from pathlib import Path
from collections import Counter,defaultdict
import lzma,json,hashlib,sys,csv,io
assert __debug__
H=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
enc=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
load=lambda p:json.loads(p.read_bytes())
def save(out,k,v):
 data=(v if type(v)==str else enc(v)+'\n').encode()
 f=out/k
 if f.exists():assert f.read_bytes()==data,f
 else:
  with f.open('xb')as o:o.write(data)
def table(header,rows):
 s=io.StringIO()
 w=csv.writer(s,lineterminator='\n')
 w.writerow(header.split())
 w.writerows(rows)
 return s.getvalue()
def family(row):
 names=row[2]
 k=names[0]if names else ''
 if k.startswith('cc0/CommonTree_1/CommonTree_1/'):return 'common-near'
 if k.startswith('cc0/CommonTree_5/CommonTree_1/'):return 'common-far'
 if k.startswith('cc0/'):return 'other-cc0'
 if k.startswith('m02.ridge-tide'):return 'ridge-tide'
 if k.startswith('m02.forge'):return 'forge'
 if k.startswith('m02.')or k.startswith('p0-59/'):return 'other-m02-or-pool'
 if k=='wildflowers':return 'wildflowers'
 if k=='Liora':return 'named-hero'
 if not names:return 'unnamed'
 return 'other-named'
ROOT='3a2fafd34ad403a461a095772144d1142f2a98225306765c323f5598e2dbc024'
WEB='029368e6c0c4ef63d3b366165e71f172850523d2460c030b5e493103d23f4917'
OBS='5055e74ea78f129e946b54dcc93e9797da2fb3b73e19ca0e2a70e1e6beb8afca'
REF='a8e33b548c0e17fe4647e50547483bfcbf6177a9'
def archived(src):
 header=[];out=[];spawn={}
 for name,folder,n,pin in [('coach',src,400,'2e89d0603dbfa94221d8c78aa28e07e0fb0cb8e75403fe0348331179a5a40120'),('dew',src/'dew',259,'683a7e1cf9fe304e2289acb8c9e166992dbd91c4cd3379279b4d64b73fcb697c')]:
  x=(folder/'frames.jsonl.xz').read_bytes();assert sha(x)==pin
  rows=[json.loads(r)for r in lzma.decompress(x).splitlines()]
  assert len(rows)==n
  receipt=json.loads(lzma.decompress((folder/'receipt.json.xz').read_bytes()))
  assert receipt['source']==ROOT and receipt['manifest']==WEB and receipt['viewport']==[800,400] and receipt['fresh']
  header.append(dict(key=name,frames=n,compressedSha256=pin,uncompressedSha256=sha(lzma.decompress(x)),browser=receipt['browser'],complete=receipt['complete']))
  for i,r in enumerate(rows):
   assert r['high']and r['screen']==[800,400]
   a,b,c=r['p']
   area='spawn'if i<15 else 'yard'if name=='coach'and i<355 else 'dew'
   if area=='spawn':assert c>90 and b>0
   if area=='yard':assert c<-150 and b>0
   if area=='dew':assert c<0 and b<-20
   if area=='spawn':spawn.setdefault(r['n'],[]).append(r)
   out.append([name,i,area,r['n'],r['draw']['calls'],r['draw']['triangles']])
 return header,table('session sample area step calls triangles',out),spawn
def counts(a):
 return [len(a),sum(x[14]for x in a),len({x[1]for x in a}),sum(x[17]for x in a),sum(x[9]for x in a),sum(x[14]for x in a if x[9]),sum(not x[18]for x in a)]
def public(raw,web,out):
 a=load(raw/'raw1.json');b=load(raw/'raw2.json')
 info,samples,spawn=archived(web);save(out,'web.csv',samples)
 assert a['m']==b['m']and a['pins']==b['pins']and a['m']['mode']=='A'
 m=a['m'];assert m['raw']==WEB and m['observed']==OBS and m['source']==ROOT
 assert len(a['frames'])==5 and len(b['frames'])==9
 assert [r['n']for r in b['frames']]==[54,60,66,84,102,133,157,194,219]
 checks=[]
 def omit(x):return enc([v for i,v in enumerate(x)if i not in (1,4,6)])
 for r,s in zip(a['frames'][:3],b['frames'][:3]):
  assert all(r[k]==s[k]for k in r if k!='draw')
  one,two=r['draw'],s['draw']
  assert Counter(map(omit,one))==Counter(map(omit,two))
  target=lambda ary:[omit(x)for x in ary if family(x)=='common-near']
  assert target(one)==target(two)
  webmatches=spawn[s['n']]
  assert all(w['p']==s['p'] and w['draw']=={k:s['totals'][k]for k in ('calls','triangles')}for w in webmatches)
  checks.append(dict(step=s['n'],sessions=len(webmatches),webTotalsAndPlayer=True,listsSameMultisetWithoutIds=True,
   changedOrdinal=sum(x!=y for x,y in zip(one,two)),changedOrdinalWithoutIds=sum(omit(x)!=omit(y)for x,y in zip(one,two)),nearOrderWithoutIds=True))
 rows=[];families=[];evidence={};frames=[]
 passes=['main','mirror','shadow','grade']
 for f in b['frames']:
  assert f['ground']and f['quality']==2 and f['resolution']==1 and f['buffers']==[True,True] and f['nodes']==14779
  lab=f['label'];allrows=f['draw']
  assert len(allrows)==f['totals']['calls']and sum(r[14]for r in allrows)==f['totals']['triangles']
  assert {r[0]for r in allrows}==set(f['cameras'])
  assert [(r[0],r[1],r[13],r[14],r[2][0].split('/')[-3:],r[7])for r in allrows if family(r)=='common-near']==[
    (v['pass'],v['id'],v['n'],v['tris'],v['key'].split('/'),{'leaf':'Leaves_NormalTree','bark':'Bark_NormalTree'}[v['part']])for v in f['proof']]
  frames.append({k:f[k]for k in ('label','n','p','ground','totals','cameras','planes','nodes','buffers','quality','resolution','queries')}|
     dict(uniqueObjects=len({x[1]for x in allrows}),orderedRowsSha256=sha(enc(allrows).encode())))
  for p in passes:
   ary=[r for r in allrows if r[0]==p]
   rows.append([lab,p,*counts(ary)])
   for owner in sorted(set(map(family,ary))):
    families.append([lab,p,owner,*counts([r for r in ary if family(r)==owner])])
  evidence[lab]=f['proof']
 save(out,'batches.json',evidence)
 fields='calls triangles uniqueObjects instancedDraws transparentSourceDraws transparentSourceTriangles noFrustum'
 save(out,'passes.csv',table('view pass '+fields,rows))
 save(out,'groups.csv',table('view pass family '+fields,families))
 save(out,'capture.json',dict(native=m,vendor=a['pins'],raw={k:sha((raw/k).read_bytes())for k in ('raw1.json','raw2.json')},
    lock=dict(nonblocking=True,acquired=False,actualWeb='NOT RUN',newBrowserProcesses=0),webCommit=REF,historical=info,overlap=checks,
    steps=219,routeCallbacks=len(b['log'])-1,frames=frames))
def analyze(src):
 def readcsv(k):return list(csv.DictReader(io.StringIO((src/k).read_text())))
 capture=load(src/'capture.json')
 v=load(src/'batches.json')
 rows=readcsv('passes.csv'); groups=readcsv('groups.csv')
 web=readcsv('web.csv')
 assert len(rows)==36 and len(web)==659 and not capture['lock']['acquired']
 assert all(capture['native'][k]==h for k,h in [('source',ROOT),('raw',WEB),('observed',OBS)])
 assert len(capture['overlap'])==3 and all(r['webTotalsAndPlayer']for r in capture['overlap'])
 reference={}
 for area in ['spawn','yard','dew']:
  frames=[r for r in web if r['area']==area]
  reference[area]=dict(n=len(frames),calls=[min(int(r['calls'])for r in frames),max(int(r['calls'])for r in frames)],triangles=[min(int(r['triangles'])for r in frames),max(int(r['triangles'])for r in frames)])
 data=[];results=[];cross=[];stamps={};revisit=defaultdict(list);margin=[];actual=[]
 for f in capture['frames']:
  lab=f['label'];parts=[r for r in rows if r['view']==lab]
  assert len(parts)==4 and sum(int(x['calls'])for x in parts)==f['totals']['calls'] and sum(int(x['triangles'])for x in parts)==f['totals']['triangles']
  if f['n'] in [54,60,66]:
   cohort=[r for r in web if r['area']=='spawn'and int(r['step'])==f['n']]
   assert cohort and all(int(w['calls'])==f['totals']['calls']and int(w['triangles'])==f['totals']['triangles']for w in cohort)
  for x in parts:
   g=[z for z in groups if z['pass']==x['pass']and z['view']==lab]
   for key in ['calls','triangles','instancedDraws','transparentSourceDraws','transparentSourceTriangles','noFrustum']:
    assert int(x[key])==sum(int(t[key])for t in g)
   a=[z for z in v[lab] if z['pass']==x['pass']]
   assert len(a)==sum(int(t['calls'])for t in g if t['family']=='common-near')
   assert sum(t['tris']for t in a)==sum(int(t['triangles'])for t in g if t['family']=='common-near')
  for z in v[lab]:
   assert not z['why']and z['n']==len(z['marginMm']) and z['tris']==z['n']*{'bark':4345,'leaf':1920}[z['part']]
   assert z['stamp']==stamps.setdefault((z['key'],z['part']),z['stamp'])
   assert len(f['planes'][z['pass']])==6
   assert z['rejected']==sum(m>250 for m in z['marginMm'])and z['whole']==(z['n']==z['rejected'])
   revisit[z['key'],z['part'],z['pass']].append([lab,z['whole']])
   if z['whole']:
    assert len(z['proofs'])==z['n']
    for m,(plane,t,k)in zip(z['marginMm'],z['proofs']):
     assert 0<=plane<6 and t>=m>250 and k>0
     margin.append(m);actual.append(t)
   else:assert 'proofs'not in z
   if z['whole']and z['pass']=='main':
    keep=[x for x in v[lab]if x['id']==z['id']and x['pass']=='shadow'and not x['whole']]
    if keep:cross.append([lab,z['key'],z['part'],z['tris']])
  for p in ['main','mirror','shadow','total']:
   w=[x for x in v[lab]if p=='total'or x['pass']==p]
   h=[x for x in w if x['whole']]
   row=[lab,p,len(w),sum(x['n']for x in w),sum(x['tris']for x in w),len(h),sum(x['n']for x in h),sum(x['tris']for x in h),sum(x['n']>x['rejected']>0 for x in w),
    sum(p[2]for x in h for p in x['proofs'])]
   data.append(row)
   if p=='total':results.append(dict(view=lab,step=f['n'],calls=f['totals']['calls'],triangles=f['totals']['triangles'],unique=f['uniqueObjects'],
     outsideCalls=row[5],outsideTriangles=row[7],sharePct=round(100*row[7]/f['totals']['triangles'],3)))
 changes=[[k,p,s,t] for (k,p,s),t in sorted(revisit.items())if len(set(x[1]for x in t))>1]
 assert any(q[0]=='crystal'for q in cross)and changes
 totals=[sum(v[k]for v in results)for k in ['calls','triangles','outsideCalls','outsideTriangles']]
 overview=dict(status='HOLD / OFF, geometric opportunity only',historical=reference,views=results,
  allViews=dict(calls=totals[0],triangles=totals[1],outsideCalls=totals[2],outsideTriangles=totals[3],
    minimumBoxSeparationMm=min(margin),minimumCheckedVertexSeparationMm=min(actual),checkedVerticesIncludingSway=sum(x[9]for x in data if x[1]=='total'),
    uniqueTargetParts=len(stamps)),mainOutButShadowRetained=cross,changingWholeVerdict=changes)
 return table('view pass sourceDraws sourceInstances sourceTriangles outsideDraws outsideInstances outsideTriangles partialRetainedDraws vertexEndpointChecks',data),overview
if __name__=='__main__':
 if len(sys.argv)==5 and sys.argv[1]=='--derive':
  raw,web,d=[Path(s).resolve()for s in sys.argv[2:]]
  d.mkdir(mode=0o700,exist_ok=False)
  public(raw,web,d)
  data,summary=analyze(d)
  save(d,'opportunity.csv',data);save(d,'summary.json',summary)
 else:
  d=H if len(sys.argv)==1 else Path(sys.argv[1])
  data,summary=analyze(d)
  assert (d/'opportunity.csv').read_text()==data and (d/'summary.json').read_text()==enc(summary)+'\n'
 print(summary['status'],summary['allViews'])
