"""Verify the saved probe and build its compact public tables. Python 3.11+, no packages."""
import csv,hashlib,json,math,statistics,sys
from pathlib import Path
assert __debug__
here=Path(__file__).resolve().parent
previous=here.parent/'p0-mobile-fixed-20261230'
runs=('A1','B1','B2','A2')
destinations={'cold':115,'surfaceReturn':148,'warm':181}
commonFields='n steps ground hp all forge mask queries railQueries presentReads full plans changes scans preflight visits activated invalidated bypass deferred restored lookups center shape6 shape7 shape10'.split()
measures='rail yard services props traffic game world school move stream stand create remove jump warp sweep closeGuard protect retire solve qrequest index'.split()
calls=[k+'N'for k in measures]
counts=commonFields+calls
times='wall cpu oncpu ready vol invol slices gc gcN heap rss external guard guardWall maskCPU maskWall planWall newKeys reuseKeys buildLists hits present presentWall'.split()
timers=[key for k in measures for key in (k,k+'Wall')]
keys=counts+times+timers
assert len(keys)==len(set(keys))
def sha(raw):return hashlib.sha256(raw).hexdigest()
def get(p):return json.loads(p.read_bytes())
def fmt(d):return json.dumps(d,ensure_ascii=False,indent=1)+'\n'
def slim(d):return json.dumps(d,ensure_ascii=False,separators=(',',':'))+'\n'
def digest(d):return sha(slim(d).encode())
def extract(root,former):
 a=get(former/'profile.json')
 raw=former/'private-input.json'
 prior=get(previous/'marks.json')['common']
 assert sha(raw.read_bytes())==prior['frameFile'] and a['routeHash']==prior['routeHash']
 z=get(raw)
 def prefix(d):return [q for q in d['covers']if q['n']<147]
 assert len(prefix(z))==52
 out={'runs':{}}
 for label in runs:
  loc=root/label
  p=get(loc/'profile.json')
  t=p.pop('ticks')
  filename=loc/'private-input.json'
  reg=get(filename)
  assert prefix(reg)==prefix(z)
  assert all(reg[k]==z[k] for k in z if k!='covers')
  assert p['marks'][:4]==a['marks'][:4]
  for x,y in zip(t[:147],a['ticks']):
   assert x['phase']==y['phase'] and x['xyz']==y['xyz']
   for k in commonFields[:-4]:
    assert x.get(k,0)==y.get(k,0),(label,x['n'],k)
  fixed={k:p.pop(k)for k in ['marks','coverageHash','cells','registered','plans','actorCounts','routeHash','step','version']}
  obj=[x['xyz']for x in t]
  fixed.update(menu=get(loc/'menu.json'),captureSha256=sha(filename.read_bytes()),priorCapture=prior['frameFile'],
   priorMatches=dict(positions=147,marks=4,orderedPlans=52,registry=True),positionsDigest=digest(obj))
  if label=='A1':
   out['common']=fixed
   positions=obj
  assert positions==obj and fixed==out['common'],label
  assert set(p)=={'routeMs','routeCPU','maxRSSKiB','beforeFirstStepMs'}
  out['runs'][label]=dict(p,system=get(loc/'system.json'))
  obs=get(loc/'events.json')
  assert set(obs)=={'gc','epochs','hostStat','table','end','spans'}
  assert obs['table']==[[r['n'],r['t'],r['end']]for r in t]
  (here/f'events-{label}.json').write_text(slim(obs))
  assert [r['phase']for r in t]==['settle']*30+['surfaceStill']*36+['surfaceWalk']*48+(['menu']+['landing']*32)*3
  for part,rows in [('entrance',t[:114]),('travel',t[114:])]:
   with (here/f'{part}-{label}.csv').open('w',newline='')as f:
    w=csv.writer(f,lineterminator='\n');w.writerow(keys)
    for r in rows:
     assert all(k in keys for k in r if k.startswith('shape'))
     w.writerow([r.get(k,0)for k in keys])
 (here/'session.json').write_text(fmt(out))
def rows(label):
 t=[]
 for part in ['entrance','travel']:
  with (here/f'{part}-{label}.csv').open(newline='')as f:
   body=csv.DictReader(f)
   assert body.fieldnames==keys
   t.extend({k:int(v)for k,v in row.items()}for row in body)
 return t
def check(data,meta):
 m=meta['common']
 assert m['step']==1/60 and m['plans']==72 and m['registered']==7784 and m['cells']==932
 assert [x['n']for x in m['marks']]==[30,66,114,147,180,213]
 for x in m['marks']:
  assert x['protected']==[True,True] and x['vehicles']==5 and x['lifts']==2 and not x['fallback'] and x['ground'] and x['health']==100
  assert x['sceneObjects']==14302
 e=m['menu']['events']
 assert [r['layer']for r in e]==['L0','L-1','L0','L-1','L-1']
 assert all(r['advanced']==33 and r['changed']and not r['swim'] and r['railClear'] and r['ground'] and not r['block'] for r in e[1:4])
 assert e[1]['p']==e[3]['p']
 for label,t in data.items():
  system=meta['runs'][label]['system']
  assert system['affinity']==[8]and system['arm']==label[0]
  assert len(t)==213 and [r['n']for r in t if not r['ground']]==[1,2,3,116,117,118,149,150,151,182,183,184]
  assert (sum(x['hits']for x in t)>0)==label.startswith('B')
  assert sum(x['plans']for x in t)+1==m['plans']
  events=get(here/f'events-{label}.json')
  assert len(events['table'])==len(t)
  assert len(events['hostStat'])==7
  for n,(r,ref,(idx,start,end)) in enumerate(zip(t,data['A1'],events['table']),1):
   assert idx==r['n']==n and r['wall']==end-start and r['hp']==100
   assert r['solveN']==r['steps']==r['restored']==r['sweepN']==r['closeGuardN']==1
   assert r['indexN']==r['full'] and not r['bypass']
   assert r['createN']==r['shape6']+r['shape7']+r['shape10']
   for k in counts:assert r[k]==ref[k],(label,n,k,r[k],ref[k])
   hits=[max(0,min(end,g['t']+g['us'])-max(start,g['t'])) for g in events['gc']]
   assert sum(hits)==r['gc']and sum(x>0 for x in hits)==r['gcN']
   if n in destinations.values():
    assert r['center']==r['jumpN']==r['warpN']==1 and r['full']==3
    assert r['railN']==r['yardN']==0
    assert r['all']==t[n-2]['all']+r['createN']-r['removeN']
   else:
    assert r['railN']==r['yardN']==r['servicesN']==r['propsN']==r['gameN']==r['moveN']==1
    if n>114:assert not any(r[k]for k in ('full','center','createN','removeN'))
  with (previous/('ticks-'+('B'if label[0]=='B'else label)+'.csv')).open() as f:
   prior=list(csv.DictReader(f))
  for x,y in zip(t[:147],prior):
   for k in [*commonFields[:-4],'newKeys','reuseKeys','buildLists','hits']:
    assert x[k]==int(y[k]),(label,k,x['n'])
def add(t,k):return sum(r[k]for r in t)
def ms(t,k):return add(t,k)/1000
def tail(t,k):
 vals=sorted(r[k]for r in t)
 return [round(v/1000,4)for v in (statistics.median(vals),vals[math.ceil(.95*len(vals))-1],vals[-1])]
def window(t):
 return dict(n=len(t),thread=ms(t,'cpu'),wall=ms(t,'wall'),threadQ=tail(t,'cpu'),wallQ=tail(t,'wall'),
  ready=ms(t,'ready'),gc=ms(t,'gc'),rail=ms(t,'railWall'),planner=ms(t,'planWall'),newKeys=add(t,'newKeys'))
def build(data,meta):
 check(data,meta)
 summary={'units':'ms, Q = [median, nearest-rank p95, max]. Stage totals are inclusive. Never add waits and GC as disjoint causes.',
          'runs':{}}
 for label,t in data.items():
  m=meta['runs'][label]
  events=get(here/f'events-{label}.json')
  st=events['hostStat']
  assert all(h['n']==n for h,n in zip(st,[1,115,147,148,180,181,213]))
  result=summary['runs'][label]=dict(routeS=round(m['routeMs']/1000,6),threadS=m['routeCPU']/1e6,
    simulatedSeconds=len(t)/60,simPerWall=round(len(t)/60/(m['routeMs']/1000),6),
    peakRSSMiB=round(m['maxRSSKiB']/1024,2),preTravel=window(t[30:114]),
    normal=window([r for r in t[30:]if r['n']not in destinations.values()]),
    allTravel=window(t[114:]),landingOnly=window([r for r in t[114:]if r['n']not in destinations.values()]))
  for pos,(name,n) in enumerate(destinations.items()):
   c=t[n-1];land=t[n:n+32];span=t[n-1:n+32]
   a,b=st[2*pos+1:2*pos+3]
   delta=[end-start for start,end in zip(a['cpu'],b['cpu'])]
   gc=[g for g in events['gc']if a['now']<=g['t']<b['now']]
   majors=[]
   for g in gc:
    if g['kind']!='MAJOR':continue
    overlaps=[[i,k,u]for i,k,s,u in events['epochs']if s==g['t']]
    majors.append(dict(us=g['us'],at=[[i,k]for i,k,u in overlaps]))
   assert all(r['streamN']==1 and r['scans']==627 and r['preflight']==233 for r in land)
   peak=max(land,key=lambda r:r['wall'])
   result[name]=dict(clickMs=[c['cpu']/1000,c['wall']/1000],land=window(land),
     total=window(span),firstThree=window(land[:3]),remaining=window(land[3:]),
     peakStep=peak['n'],endToEndMs=(b['now']-a['now'])/1000,
     stealPercent=round(100*delta[7]/sum(delta),2),gcCount=len(gc),major=majors,
     heapMiB=[round(z/1048576,2)for z in [c['heap'],max(r['heap']for r in span),span[-1]['heap']]])
 summary['paired']={}
 for name in ['cold','warm','surfaceReturn','normal','allTravel','landingOnly','preTravel']:
  pairs=summary['paired'][name]={}
  for a,b in [('A1','B1'),('A2','B2')]:
   def pick(k):
    s=summary['runs'][k][name]
    return s['land']if name in destinations else s
   x,y=pick(a),pick(b)
   pct=lambda a,b:round(100*(b/a-1),3)
   line=pairs[b+'_vs_'+a]={k:pct(x[k],y[k])for k in ('thread','wall','planner','newKeys')if x[k]}
   for q in ['threadQ','wallQ']:
    for i,key in enumerate(['P50','P95','Max']):line[q[:-1]+key]=pct(x[q][i],y[q][i])
   if name in destinations:
    for metric in ['thread','wall']:
     line['inclClick'+metric.title()]=pct(*[summary['runs'][k][name]['total'][metric]for k in [a,b]])
 return summary
def groups(data):
 fields=['nSteps','cpu','wall','oncpu','ready','gc','gcN','vol','invol','guard','guardWall','maskCPU','maskWall','planWall','present','presentWall',*timers,
  'newKeys','hits','lookups','queries','railQueries','full','plans','changes','activated','scans','preflight','visits','shape6','shape7','shape10','center',*calls]
 output=[','.join(['arm','window','range',*fields])]
 for label,t in data.items():
  for name,n in destinations.items():
   for part,u in [('click',t[n-1:n]),('first3',t[n:n+3]),('after3',t[n+3:n+32]),('all32',t[n:n+32])]:
    output.append(','.join([label,name,part,str(len(u)),*[str(add(u,k))for k in fields[1:]]]))
 return '\n'.join(output)+'\n'
def focus(data):
 details={}
 for label,t in data.items():
  e=get(here/f'events-{label}.json')
  table=e['table']
  majors=[]
  for g in e['gc']:
   if g['kind']!='MAJOR' or g['t']<table[114][1]:continue
   lo,hi=g['t'],g['t']+g['us']
   at=[n for n,a,b in table if lo<b and hi>a]
   if at:place='in '+','.join(map(str,at))
   else:
    prior=max(n for n,a,b in table if b<=lo)
    assert prior<213 and hi<=table[prior][1]
    place='between '+str(prior)+' and '+str(prior+1)
   majors.append(dict(place=place,ms=g['us']/1000,overlap=[[i,k,u/1000]for i,k,j,u in e['epochs']if j==lo]))
  sections={}
  for name,n in destinations.items():
   land=t[n:n+32]
   click=t[n-1]
   a,b=land[0],land[1]
   rows=[dict(combined=r['wall']+r['presentWall'])for r in land]
   sections[name]=dict(landingWithPresentationQ=tail(rows,'combined'),
     over33point333=[r['n']for r in land if r['wall']>33333],
     noPlan=window([r for r in land if not r['plans']]),
     clickThroughThird=window(t[n-1:n+3]),
     pipelineMs={k:ms(land,k) for k in ['streamWall','railWall','yardWall','servicesWall','sweepWall','closeGuardWall','planWall','solveWall','maskWall']},
     clickCalls={k:click[k]for k in ['streamN','standN','center','shape6','shape7','shape10','createN','removeN','indexN','activated','plans','solveN']},
     firstTwoQueries=[a['railQueries'],b['railQueries']])
  details[label]=dict(majorGC=majors,windows=sections,
   maxAbsWallMinusRunAndReadyUs=max(abs(r['wall']-r['oncpu']-r['ready'])for r in t[114:]),
   heapBeforeFirstEightMiB=[round(r['heap']/1048576,2)for r in t[114:122]])
 return fmt(details)
if __name__=='__main__':
 create=len(sys.argv)==4 and sys.argv[1]=='--extract'
 if create:extract(*map(Path,sys.argv[2:]))
 else:assert len(sys.argv)==1
 d={name:rows(name)for name in runs}
 s=build(d,get(here/'session.json'))
 for f,value in [('summary.json',fmt(s)),('stages.csv',groups(d)),('focus.json',focus(d))]:
  if create:(here/f).write_text(value)
  else:assert (here/f).read_text()==value
 print('Verified',sum(map(len,d.values())),'steps, 12 menu trips and their GC intervals.')
