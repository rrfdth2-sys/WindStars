"""Strip coordinates and compare cell sets. Does not drive the engine, use pixels to predict, or estimate durations."""
from pathlib import Path
import json,hashlib,csv,sys,math,collections
assert __debug__
root,route,prev,older,dest=map(lambda x:Path(x).resolve(),sys.argv[1:])
def read(f,pin=None):
 b=f.read_bytes()
 if pin:assert hashlib.sha256(b).hexdigest()==pin
 return json.loads(b)
def save(file,data,indent=None):
 (dest/file).write_text(json.dumps(data,indent=indent,ensure_ascii=False,separators=None if indent else (',',':'))+'\n')
def table(name,rows):
 with (dest/name).open('w',newline='')as stream:
  w=csv.DictWriter(stream,fieldnames=list(rows[0]),lineterminator='\n')
  w.writeheader();w.writerows(rows)
def stats(a):
 t=sorted(a)
 return dict(n=len(t),total=sum(t),p50=t[(len(t)-1)//2],p95=t[math.ceil(len(t)*.95)-1],peak=t[-1])if t else {}
views=read(root/'samples.json')
extra=read(root/'detail.json')
audit=read(root/'audit.json')
source=read(root/'source.json')
rgba=read(root/'raster.json')
assert len(views)==912 and len(extra)==9 and len(rgba)==61
trace=read(route/'raw.json','ffd3e7dc8e19f1beedb94c9adf93988d026d3769997451604fb6d75f60a5f5c4')
assert trace['mode']=='a'and trace['quality']==2
assert hashlib.sha256((older/'world.csv').read_bytes()).hexdigest()=='97b6fcea575a8dcdf6d76c3d9767db9437e8b0c39107b0561c4944beca1ba926'
world={(v['arm'],int(v['i'])):v for v in csv.DictReader((older/'world.csv').open())}
arrival={}
for mark,h in [('A1','c9a227d1f1c944240a3cd7422b9c30fa4e53363a0957af04d1b8819f3cca8587'),('A2','e2bbc581a54c91f4b708444c66492f1ccb4483a32f39b8208ad79f592366e902')]:
 rows=read(prev/mark/'raw.json',h)['rows']
 def key(v):return (math.floor(v['cam'][0]/10),math.floor(v['cam'][2]/10))
 a,b=map(key,rows[15:17])
 assert max(abs(u-v)for u,v in zip(a,b))>8
 assert key(rows[17])==b
 arrival[mark]=[dict(originalCells=int(world[mark,i]['new']),wallNs=int(world[mark,i]['grassWallNs']),threadNs=int(world[mark,i]['grassThreadNs']))for i in(16,17)]
def cohort(r):
 return ('A1'if r['i']<2 else 'A2')if r['k']=='landing'else r['k']
def item(r,hist,prior):
 w=r['w'];q=r['q'];step=2*q+3
 assert len(w)==step**2
 a,b=w[0]['x'],w[0]['z']
 for idx,d in enumerate(w):
  assert (a+idx//step,b+idx%step)==(d['x'],d['z'])
  assert d['drawMain']==(d['sphere']and d['count'])and d['drawReflect']==(d['reflected']and d['count'])
  assert d['draw']==(d['drawMain']or d['drawReflect'])
  assert d['keep']==(d['cm']or d['cr']or d['mask'])
  assert not d['boxMain'] or d['drawMain']
  assert not d['boxReflect']or d['drawReflect']
  assert r['mirror']or not(d['cr']or d['reflected']or d['boxReflect'])
 field=lambda f:{d['k']for d in w if not f or d[f]}
 W,D,P=field(''),field('keep'),field('draw')
 old,ready,last,sx,sz=hist or (set(),set(),set(),a,b)
 entering=W-old;actual=D-ready;waiting=old&actual
 assert not(P-D) and field('drawMain')<=field('cm')and field('drawReflect')<=field('cr')
 ready=ready&W|D
 assert P<=ready<=W
 bits=lambda f:format(sum(1<<j for j,d in enumerate(w)if d[f]),'x')
 row=dict(q=q,seq=cohort(r),i=r['i'],dx=a-sx,dz=b-sz,mirror=int(r['mirror']),testNs=round(r['us']*1000),
          mainTri=r['mainTri'],reflectTri=r['reflectTri'])
 for f in ('count','mask','sphere','reflected','boxMain','boxReflect','cm','cr'):row[f]=bits(f)
 row.update(main=len(field('drawMain')),reflection=len(field('drawReflect')),union=len(P),demand=len(D),
            original=len(entering),due=len(actual),promoted=len(waiting),promotedDraw=len(waiting&P),newDraw=len(P-last),
            resident=len(ready),oldGrassThreadNs='')
 if prior:
  if row['seq']=='route':
   s=trace['frames'][row['i']]
   assert row['original']==s['times']['g']['make']and row['mainTri']==s['geo']['g']['visibleTri']
   row['oldGrassThreadNs']=round(s['grass']*1000)
  if row['seq'] in arrival:
   p=arrival[row['seq']][row['i']%2]
   assert row['original']==p['originalCells']
   row['oldGrassThreadNs']=p['threadNs']
 return row,(W,ready,P,a,b)
def group(s):
 return {f:stats([r[f]for r in s])for f in ['original','due','promoted','promotedDraw']}
def summary(s):
 warm=s[1:]
 return dict(n=len(s),first=[s[0][f]for f in ('original','due','union')],original=sum(r['original']for r in s),
             demand=sum(r['due']for r in s),warm=group(warm),newBursts=sum(r['due']>0 and r['original']==0 for r in warm))
def transition(a,b):
 _,hist=item(a,None,False)
 x,_=item(b,hist,False)
 return {f:x[f]for f in ['original','due','promoted','promotedDraw','newDraw']}
report={}
for q in range(4):
 qs=[r for r in views if r['q']==q]
 by={(r['k'],r['i']):r for r in qs}
 out=[];groups=collections.defaultdict(list);hist={}
 for r in qs:
  k=cohort(r)
  line,hist[k]=item(r,hist.get(k),q==2)
  groups[k].append(line);out.append(line)
 assert len(out)==228
 table('q%d.csv'%q,out)
 s=groups['route']
 pairs=[('landing',1,'look',4),('landing',1,'look',5),('landing',1,'mouth',0),('shaft',8,'reverse',0),('reverse',0,'reverse',1)]
 transitions={f'{a}{i}_to_{b}{j}':transition(by[a,i],by[b,j])for a,i,b,j in pairs}
 def cut(d):
  return {k:d[k]for k in ('original','due','promoted','promotedDraw','newDraw')}
 report[str(q)]=dict(window=(2*q+3)**2,checks=len(out),costNs=stats([r['testNs']for r in out]),
  mirrors=sum(r['mirror']for r in out),onlyMirrorPairs=sum(r['union']-r['main']for r in out),
  emptyRangePairs=sum((2*q+3)**2-int(r['count'],16).bit_count()for r in out),
  grouped={name:summary(rows)for name,rows in groups.items()},transitions=transitions,
  routeCrossings=group([r for r in s[1:]if r['original']]),swing=group(s[4:15]),
  starts=[cut(x)for x in groups['look']])
table('detail.csv',[item(r,None,False)[0]for r in extra])
save('raster.json',rgba)
save('source.json',source,2)
save('audit.json',audit,2)
save('evidence.json',dict(quality=report,priorArrival=arrival,cellVisits=sum(len(r['w'])for r in views),
 additionalViews=len(extra),extraCellVisits=sum(len(r['w'])for r in extra),cellCandidates=1560,
 records='Prior CPU timings belong only to the original. Demand is a set difference, never a timing or a playable mode.',
 decision='HOLD',reason=['synchronous catch-up on rotation','offscreen reserve, inspect, throw and release depend on residency'],
 testedGameChange=False,apk=False),2)
print('rows',len(views),'extra',len(extra),'isolated frames',len(rgba))
print('q2',report['2']['transitions'])
for q,r in report.items():
 print('q',q,'window',r['window'],'mirrors',r['mirrors'],'route',r['grouped']['route']['original'],r['grouped']['route']['demand'],'crossings',r['routeCrossings']['due'])
