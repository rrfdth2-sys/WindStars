"""Extract only benchmark telemetry, or verify and summarize the checked-in rows offline."""
import csv,hashlib,io,json,math,statistics,sys
from pathlib import Path
assert __debug__
here=Path(__file__).resolve().parent
arms={'A1':'aba1','B':'abaB','A2':'aba2'}
get=lambda p:json.loads(p.read_text())
dump=lambda x:json.dumps(x,ensure_ascii=False,indent=1)+'\n'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
counts='queries railQueries presentReads full indexN qrequestN plans changes scans preflight visits activated invalidated bypass deferred restored newKeys buildLists reuseKeys hits lookups'.split()
times='cpu wall guard guardWall planWall maskCPU maskWall rail railWall props propsWall traffic trafficWall solve solveWall index indexWall present presentWall'.split()
columns='n phase steps ground hp all forge mask'.split()+counts+times+' solveN railN gameN trafficN propsN worldN schoolN game gameWall world worldWall school schoolWall qrequest qrequestWall'.split()
assert len(columns)==len(set(columns))
def extract(z):
 meta={'runs':{}}
 # Exploratory attribution before key counters. No ranking against this run.
 if (z/'start/profile.json').exists():
  pt=[r for r in get(z/'start/profile.json')['ticks'] if r['n']>30 and not r['action']]
  assert len(pt)==172
  meta['scout']={'steps':len(pt),'calls':{k:sum(r.get(k,0) for r in pt)for k in ['full','plans','queries','railQueries']},
   'meanThreadUs':{k:round(statistics.mean(r.get(k,0)for r in pt),2)for k in ['rail','guard','maskCPU','solve','props','traffic','world','school']},
   'outerMinusInnerUs':{k:round(statistics.mean(r['guard']for r in pt if bool(r['plans'])==v),2)for k,v in [('replan',True),('noPlan',False)]}}
 for label,sub in arms.items():
  d=z/sub
  p=get(d/'profile.json')
  t=p.pop('ticks')
  common={k:p.pop(k)for k in ['marks','coverageHash','cells','registered','plans','actorCounts','routeHash','step','version']}
  common.update(menu=get(d/'menu.json'),frameFile=sha(d/'private-input.json'))
  # Do not export the world registry, captures, host, paths or saved state.
  if label=='A1':
   meta['common']=common
   coords=[r['xyz']for r in t]
  assert common==meta['common'],label
  assert [r['xyz']for r in t]==coords,label
  assert set(p)=={'beforeFirstStepMs','routeCPU','routeMs','maxRSSKiB'}
  meta['runs'][label]=dict(p,system=get(d/'system.json'))
  with (here/f'ticks-{label}.csv').open('w',newline='')as f:
   w=csv.writer(f,lineterminator='\n');w.writerow(columns)
   for r in t:w.writerow([r.get(k,0)for k in columns])
 (here/'marks.json').write_text(dump(meta))
def readrows(label):
 with (here/f'ticks-{label}.csv').open(newline='')as f:
  reader=csv.DictReader(f)
  assert reader.fieldnames==columns
  return [{k:v if k=='phase' else int(v)for k,v in row.items()}for row in reader]
def ms(vals):
 v=sorted(vals)
 return [round(x/1000,4)for x in (statistics.mean(v),statistics.median(v),v[math.ceil(.95*len(v))-1])]
def report():
 m=get(here/'marks.json');common=m['common']
 assert common['step']==1/60 and common['registered']==7784
 assert all(not x['fallback']and x['protected']==[True,True] and x['vehicles']==5 and x['lifts']==2 and x['health']==100 for x in common['marks'])
 assert common['menu']['events'][1]['changed'] and common['menu']['events'][1]['layer']=='L-1'
 data={k:readrows(k)for k in arms}
 windows=['surfaceStill','surfaceWalk','landing','caveWalk']
 route=['settle']*30+[windows[0]]*36+[windows[1]]*48+['menu']+[windows[2]]*32+[windows[3]]*56
 fixed=['n','phase','steps','hp','ground','mask','forge','all']+[k for k in counts if k not in ('buildLists','newKeys','reuseKeys','hits')]+[k for k in columns if k.endswith('N')]
 out={'units':'[mean, median, nearest rank p95] in ms. CPU = user+system of JS thread, wall = elapsed. Nested times overlap.','runs':{}}
 for label,t in data.items():
  assert [x['phase']for x in t]==route
  assert [x['n']for x in t if not x['ground']]==[1,2,3,116,117,118]
  assert all(r['n']==i and r['steps']==r['solveN']==1 and r['full']==r['indexN'] and r['hp']==100 and r['bypass']==0 and
             (r['phase']=='menu' or (r['trafficN']==6 and r['gameN']==r['propsN']==r['worldN']==r['railN']==r['schoolN']==1)) for i,r in enumerate(t,1))
  for x,y in zip(t,data['A1']):
   for k in fixed:assert x[k]==y[k],(label,x['n'],k,x[k],y[k])
  assert sum(r['plans']for r in t)+1==common['plans']
  assert (sum(r['hits']for r in t)>0)==(label=='B')
  normal=[r for r in t if r['phase']in windows]
  run=m['runs'][label]
  steps=sum(r['steps']for r in t)
  out['runs'][label]=a=dict(solves=steps,simulatedSeconds=round(steps/60,6),routeSeconds=round(run['routeMs']/1000,6),
   simSecondsPerWallSecond=round(steps/60/(run['routeMs']/1000),6),routeThreadMs=run['routeCPU']/1000,
   peakMiB=round(run['maxRSSKiB']/1024,3),counts={k:sum(r[k]for r in normal)for k in counts},
   totalThreadMs=sum(r['cpu']for r in normal)/1000,totalWallMs=sum(r['wall']for r in normal)/1000,
   withPresentationThreadMs=sum(r['cpu']+r['present']for r in normal)/1000,
   withPresentationWallMs=sum(r['wall']+r['presentWall']for r in normal)/1000)
  a['normal']={k:ms(r[k]for r in normal)for k in times}
  a['segments']={}
  groups={name:[r for r in t if r['phase']==name]for name in ['settle',*windows,'menu']}
  groups.update(withPlan=[r for r in normal if r['plans']],noPlan=[r for r in normal if not r['plans']],
    surface=t[30:114],clickAndLanding=t[114:147],firstThreeAfter=t[115:118])
  for name,rows in groups.items():
   a['segments'][name]=dict(n=len(rows),sumCpuMs=sum(r['cpu']for r in rows)/1000,sumWallMs=sum(r['wall']for r in rows)/1000,**{k:sum(r[k]for r in rows)for k in ('plans','full','newKeys','reuseKeys','lookups','changes','queries')},
    **{k:ms(r[k]for r in rows)for k in ('cpu','wall','guard','planWall')})
 out['B_relative_percent']={}
 for k in ('A1','A2','meanA'):
  def pct(f):
   a,b,c=[f(out['runs'][key])for key in arms]
   return round((b/{'A1':a,'A2':c,'meanA':(a+c)/2}[k]-1)*100,3)
  row=out['B_relative_percent'][k]={f:pct(lambda x:x[f])for f in ('totalThreadMs','totalWallMs','routeThreadMs','routeSeconds','withPresentationThreadMs','withPresentationWallMs')}
  row.update({f+'_'+str(q):pct(lambda x:x['normal'][f][j])for f in ('cpu','wall')for j,q in enumerate(('mean','p50','p95'))})
  row['newKeys']=pct(lambda x:x['counts']['newKeys'])
  row['planWallMean']=pct(lambda x:x['segments']['withPlan']['planWall'][0])
 return dump(out)
if __name__=='__main__':
 if len(sys.argv)==3 and sys.argv[1]=='--extract':
  extract(Path(sys.argv[2]))
  (here/'summary.json').write_text(report())
 else:
  assert len(sys.argv)==1
  assert report()==(here/'summary.json').read_text()
  a=get(here/'guard.json');m=get(here/'marks.json')['common']
  assert a['replay']['plans']==m['plans'] and a['replay']['owned']==m['registered']
  assert a['replay']['registeredCells']==m['cells'] and a['wake']['pins']==[True,True]
  roles=a['slots']['byRoleInMeasuredWindow'].values()
  for tag,x in get(here/'summary.json')['runs'].items():
   assert x['counts']['newKeys']==sum(r['trial'if tag=='B'else'original']for r in roles)
  o=get(here/'owner.json')
  assert len(o['states'])==15 and o['restored']==['geometry-epoch'] and o['lateHit']==1.75
  assert o['states'][-1]['selected']==list(range(8))
  print('Verified all 609 rows, phases, counters and summaries.')
