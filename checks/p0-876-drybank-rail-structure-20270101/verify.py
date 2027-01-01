"""Recompute all count bounds using the earlier stock CPU capture, without loading a game."""
import sys,base64,json,hashlib,gzip,collections,csv,io
from pathlib import Path
assert __debug__
root=Path(__file__).resolve().parent
basis=root.parent/'p0-876-drybank-lake-submit-20261231'
read=lambda p:json.loads(p.read_bytes())
sha=lambda b:hashlib.sha256(b).hexdigest()
idx=read(basis/'rows.json')
body=gzip.decompress(base64.b64decode(b''.join((basis/n).read_bytes().strip()for n in idx['parts']),validate=True))
assert sha(body)==idx['sha256']=='3d96a15de65300c05f4a1e0a45eabbf052aaaea32e17f8451b607d1a7e557f24'
inputs=read(root/'inputs.json')
prior=read(basis/'provenance.json')
assert inputs['stockObservation']==prior['rawSha256']['stock']and inputs['stockInput']==prior['input']['source']
assert inputs['observer']==prior['input']['qa']and inputs['launch']=='OK 101 '+prior['input']['manifest']
assert inputs['desktop']['verifiedItems']==155 and inputs['desktop']['gpuTimerPairsPerRender']==1
a=json.loads(body)
with (root/'classification.csv').open()as h:
 data=list(csv.DictReader(h))
D={int(x['stockID']):x for x in data}
assert len(D)==len(data)==800
O={int(k):v for k,v in a['objects'].items()}
roots=('m02.ridge-tide','m02.ridge-tide.exchange.physical-lab')
assert {i for i,r in O.items()if a['names'][r[0]]in roots}==set(D)
T=('bracket-tab','tower-steel','guide-axle','jacket','plinth')
Y=('pier','stringer','deck','walk')
B=('shaft-instanced','transfer-instanced')
protected=('landing-interlock','lift-moving-owner','sheave-rope','passenger','mine','bumper','closed-receiver')
tail='existing-track-tail'
other=('toe-sleeper','foundation')
def tag(i):return D[i]['family']
def key(i):return (D[i]['parentID'],*O[i][2:4])
def region(i):return (*key(i),D[i]['localCell'])
def count(keys):
 return collections.Counter(keys)
def ids(groups):return [i for i in D if tag(i)in groups]
def hist(n):return sorted(count(n).items())
def stats(groups):
 members=ids(groups)
 bins=count(region(i)for i in members)
 batches=[n for n in bins.values()if n>=4]
 return dict(entries=len(members),pairsWithSameParent=len(set(map(key,members))),bins=len(bins),sizes=hist(bins.values()),
             inBinsAtLeastFour=sum(batches),batches=len(batches),perViewLimit=sum(n-1 for n in batches))
for i in D:
 c=tag(i)
 assert c in T+Y+B+protected+(tail,)+other
 assert bool(D[i]['localCell'])==(c in T+Y+(tail,))
 assert bool(O[i][1]&1)==(c in B)
 if c in T+Y+other+(tail,):assert O[i][1]==0
summary=dict(status='HOLD / no new renderer',source=inputs['stockInput'],method='Prior Three r180 CPU submissions. Not hardware or pixels.',views={})
def faces(row):return row[2]*row[3]//3
ordered={}
for f in a['frames']:
 retained={p:[r for r in q['ordered']if r[0]in D]for p,q in f['phases'].items()}
 assert not retained['shadow']and not retained['grade']
 for p in ('main','mirror'):
  rr=retained[p]
  assert len(rr)==len(D)and {r[0]for r in rr}==set(D)
  for row in rr:
   i=row[0]
   assert ordered.setdefault(i,row[:7])==row[:7]
   if tag(i)in T+Y+other+(tail,):assert row[2:6]==[36,1,0,0]
 allrows=[r for q in f['phases'].values()for r in q['ordered']]
 totals=f['A']['totals'];main=f['A']['passes']['main']['actual'];mirror=f['A']['passes']['mirror']['actual']
 assert totals['calls']==len(allrows)
 assert main['calls']==sum(len(f['phases'][p]['ordered'])for p in ('main','shadow'))
 assert mirror['calls']==len(f['phases']['mirror']['ordered'])
 calls=sum(map(len,retained.values()));both=sum(faces(r)for rs in retained.values()for r in rs)
 assert calls==1600 and both==310568
 summary['views'][f['view']]=dict(step=f['step'],total=[totals['calls'],totals['triangles']],rail=[calls,both],
   perCamera=[len(rr),sum(map(faces,rr))],shadow=0,grade=0,mirrorCalls=mirror['calls'],
   railAndMirrorOverlap=len(retained['mirror']),railOrMirrorCalls=calls+mirror['calls']-len(retained['mirror']),
   railPct=[round(100*calls/totals['calls'],3),round(100*both/totals['triangles'],3)])
def sums(m):
 return dict(draws=len(m),faces=sum(faces(ordered[i])for i in m),instancesOrSingles=sum(ordered[i][3]for i in m))
t,y,e=stats(T),stats(Y),stats((tail,))
assert [t['entries'],y['entries'],t['inBinsAtLeastFour'],t['batches'],y['inBinsAtLeastFour'],y['batches']]==[274,224,272,23,208,13]
assert e['entries']==29 and e['batches']==0
assert len(ids(('toe-sleeper',)))==9 and len(ids(('foundation',)))==1
assert len(ids(B))==88 and len(ids(protected))==175
assert len(ids(T+Y+B+protected+(tail,)+other))==800
summary['perCamera']={k:sums(ids(g))for k,g in [
 ('old132Families',T+Y),('existingInstances',B),('protectedOrMoving',protected),('existingTrackResidual',(tail,)),('otherFixed',other)]}
summary['historicalPreselectionOnly']={'tower12':t,'yard12':y,'notMeasuredUpperBoundTwoPass':2*(t['perViewLimit']+y['perViewLimit'])}
summary['installed16mRemainder']=e
def ceiling(group):
 m=ids(group)
 return 2*(len(m)-len(set(map(key,m))))
summary['otherFixedCallsLimitTwoPass']=ceiling(other)
summary['includingAll16mRemaindersIgnoringRegions']=ceiling(other+(tail,))
summary['otherFixedPctVsCrawl']=round(100*ceiling(other)/summary['views']['crawl']['total'][0],4)
summary['existingTrackResidualLocalLimitIfPairsAllowed']=2*(e['entries']-e['bins'])
summary['materialOverlapWithExcluded']=sum(O[i][3] in {O[j][3] for j in ids(protected)}for i in ids(T+Y))
assert summary['otherFixedCallsLimitTwoPass']==16
def emit(path,content):
 if sys.argv[1:]==['--emit']:(root/path).write_text(content)
 else:assert (root/path).read_bytes()==content.encode()
txt=io.StringIO()
w=csv.writer(txt,lineterminator='\n')
w.writerow(['root','family','perCameraDraws','perCameraTriangles','instancesOrSingles','nonTransparent','subjectTo132','sameParentGeomMatBuckets','maxBucket','maxLocalBucket','otherOwnersShareMaterial'])
for cat in sorted(set(tag(i)for i in D)):
 members=ids((cat,))
 n=next(iter(members));assert len({O[i][0]for i in members})==1
 unit=sums(members);bucket=count(map(key,members))
 mats=set(O[i][3]for i in D if tag(i)!=cat)
 w.writerow([a['names'][O[n][0]],cat,unit['draws'],unit['faces'],unit['instancesOrSingles'],sum(not bool(O[i][1]&4)for i in members),int(cat in T+Y),
             len(bucket),max(bucket.values()),max(count(map(region,members)).values())if D[n]['localCell']else '',sum(O[i][3]in mats for i in members)])
emit('families.csv',txt.getvalue())
emit('summary.json',json.dumps(summary,indent=1)+'\n')
print(json.dumps([summary['perCamera'],summary['otherFixedPctVsCrawl'],summary['materialOverlapWithExcluded'],summary['includingAll16mRemaindersIgnoringRegions']]))
