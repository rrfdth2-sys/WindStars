"""Reduce one A1/B/A2 bracket to redacted measurements. Uses no game imports."""
from pathlib import Path
import csv,hashlib,math,json,sys,shutil,os
assert __debug__
os.umask(0o077)
src,work,out=map(lambda p:Path(p).resolve(),sys.argv[1:4])
here=Path(__file__).resolve().parent
def digest(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def read(path):return json.loads(path.read_bytes())
def tag(data):return hashlib.sha256(json.dumps(data,separators=(',',':')).encode()).hexdigest()[:16]
def save(file,obj):file.write_text(json.dumps(obj,indent=2,allow_nan=False)+'\n')
def ns(v):return round(1000*v)
def table(file,rows):
 with file.open('w',newline='')as f:
  w=csv.DictWriter(f,list(rows[0]),lineterminator='\n')
  w.writeheader();w.writerows(rows)
def cells(cam,span):return [math.floor(cam[t]/span)for t in [0,2]]
files=sorted((p.relative_to(src).as_posix(),p)for sub in src.iterdir()if sub.name!='node_modules'for p in([sub]if sub.is_file()else sub.rglob('*'))if p.is_file())
hh=hashlib.sha256()
for k,p in files:
 assert not p.is_symlink()
 hh.update(k.encode()+b'\0'+p.read_bytes()+b'\0')
assert len(files)==861 and hh.hexdigest()=='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
out.mkdir(mode=0o700)
for name in ['census/census.json','guard/guard.json','guard/types.json','visual/pixels.json']:shutil.copyfile(work/name,out/Path(name).name)
census=read(out/'census.json')
assert digest(out/'census.json')=='6d476a7b5b1df2d86febc275b66279664029be80b43276aaca3ed506e7cb1142'
files=['src/nature.ts','src/eco.ts','src/main.ts','src/land.ts','src/scatter-trial.ts','src/cartography/active.ts','src/cartography/cells.ts','src/cartography/valley-pass.ts','src/cartography/region.ts','src/cartography/m02-loaded-field-preview.ts','src/cartography/m02-dual-entry.ts','src/cartography/m02-world-entry.ts','src/cartography/m02-shaft-landscape.ts','src/cartography/m02-unified-yard.local.ts','src/cartography/m02-transfer-ground.ts','src/cartography/water/bed.ts','studio/forge/m02-earthwork.ts']
pinned={k:digest(src/k) for k in files}
assert pinned['src/nature.ts']==census['original']
summary=dict(original='437291b92faa19561ae6b32c5e95fe442f11acd1',programFiles=861,program=hh.hexdigest(),assetsVerified=101,
 prior='98efdce2f919efcc510d4defdb2b4760e87705eb',pins=pinned,patch=digest(here/'candidate.patch'),
 candidate=digest(work/'guard/src/nature.ts'),sourceChanged=False,enabledInDelivery=False,device=False,browser=False,apk=False,trackAddedM=0,
 compressedCameraPlayback=True,fullRouteRepeated=False,scene='WorldCore high quality. First landing and one following callback, then vegetation only.',
 counts='IDs and mask flags logged per actual new grass tile. Saved calls derived from observed per-tile query counts and proven guard sequence.',
 frameMemory=['rss','heapUsed','external','arrayBuffers','maxRSS'],arms={})
def mem(m):
 assert len(m)==5 and min(m)>0
 return dict(zip(summary['frameMemory'],m))
memory=[];data=[];short=[];tracks=[];landing=[];timers=[]
def record(name,phase,seq,obs,group):
 v=obs['detail']
 ref=census['cohorts'].get(group,dict(ids=[],bytes=0,skipHeight=0,skipPath=0))
 assert v['ids']==ref['ids'] and v['bytes']==ref['bytes']
 assert v['masked']==0 and v['fast']==(len(v['ids'])if name=='B'else 0)
 assert v['eligibleH']==ref['skipHeight'] and v['eligibleP']==ref['skipPath']
 assert v['skipH']==(v['eligibleH'] if name=='B'else 0) and v['skipP']==(v['eligibleP'] if name=='B'else 0)
 for when in ['mem0','mem1']:memory.append(dict(arm=name,phase=phase,i=seq,point=when,**mem(obs[when])))
 return dict(arm=name,i=seq,group=group,new=len(v['ids']),keysTag=tag(v['ids']),bytes=v['bytes'],masked=v['masked'],early=v['fast'],skipH=v['skipH'],skipP=v['skipP'])
for name in ['A1','B','A2']:
 d=work/name
 assert (d/'attempt').is_dir() and int((d/'exit').read_text())==0
 assert (d/'src/nature.ts').exists()==(name=='B')
 if name=='B':assert digest(d/'src/nature.ts')==summary['candidate']
 r=read(d/'raw.json');u=read(d/'audit.json');s=r['summary'];rows=r['rows']
 assert len(rows)==len(u['readings'])==18 and u['arm']==name and u['stable']
 assert s['quality']==2 and not s['adaptive']and s['step']==1/60
 assert s['origin'] and s['dest'] and s['layer']and s['capsule']and s['grounded']and not s['saved']and not s['mount']
 assert s['paused']==9 and s['ordinary']=='interrupted'and s['deltaHistory']==1
 assert s['confirm']['steps']==1 and s['confirm']['queries']==32
 assert s['confirm']['startStep']==rows[15]['step1']and s['confirm']['finishStep']==rows[16]['step0']
 assert s['cfg']['mode']=='A'and s['cfg']['source']==summary['program'] and s['cfg']['flagCount']==57
 assert s['cfg']['meter']==digest(src/'src/cartography/m02-full-world-perf.local.ts')
 assert s['labels']==['start','loop setup','meter.begin','meter.simBegin','simulation','meter.simEnd','other post-sim through school.draw','eco','grass','meter.renderBegin','meter.end']
 assert len(s['cal'])==257 and s['total']==7784
 for j,t in enumerate(s['cal']):timers.append(dict(arm=name,i=j,wallNs=ns(t[0]),threadNs=ns(t[1])))
 info={k:s[k]for k in ['cfg','quality','adaptive','step','node','three','paused','origin','dest','layer','capsule','grounded','saved','mount','ordinary','traceTail','total']}
 info.update(start=(d/'start').read_text().strip(),end=(d/'end').read_text().strip(),driver=digest(d/'driver.ts'),
  raw=digest(d/'raw.json'),audit=digest(d/'audit.json'),loadAvgOneMin=[float(q.split()[0])for q in (d/'load').read_text().splitlines()],
  confirmUs={k:round(v,3)for k,v in s['confirm'].items()},stableLandingMeshes=u['stable'])
 summary['arms'][name]=info
 for i,(row,o)in enumerate(zip(rows,u['readings'])):
  assert o['i']==i and row['pins'] and not row['fallback']
  assert row['count']==row['solves']==row['step1']-row['step0']
  assert abs(row['dt']-min(.1,row['gap']/1000))<1e-9
  if i and i!=16:assert row['step0']==rows[i-1]['step1']
  group={0:'cold',1:'settle',16:'arrival'}.get(i,'same')
  f=record(name,'world',i,o,group)
  f.update(gapUs=round(row['gap']*1e3),dtUs=round(row['dt']*1e6),accUs=round(row['acc']*1e6),
    fixed=row['count'],solves=row['solves'],step0=row['step0'],step1=row['step1'],queries=row['queries'],updates=row['updates'],
    active=row['active'],registered=row['registered'],children=row['children'],pins=1,fallback=0,grounded=int(row['grounded']),
    actorTag=tag(row['actor']),camTag=tag(row['cam']),cellsTag=tag([cells(row['cam'],span)for span in [10,16]]))
  for k,cap in [('wall','Wall'),('thread','Thread')]:
   a=[ns(x)for x in row[k]]
   assert a==sorted(a) and len(a)==11
   delta=[b-a for a,b in zip(a,a[1:])]
   assert sum(delta)<=ns(row[k+'Us'])+2
   for label,v in zip(['setup','begin','simBegin','sim','simEnd','rest','eco','grass','submitBegin','end'],delta):
    f[label+cap+'Ns']=v
   f['outside'+cap+'Ns']=a[8]-a[2]-delta[3]
   f['outer'+cap+'Ns']=ns(row[k+'Us'])
  data.append(f)
 assert len(u['crossings'])==14
 assert u['landing'][0]==u['landing'][1]
 landing.append(u['landing'][0]);tracks.append(rows)
 for o in u['crossings']:
  i=o['i']
  group='under' if not o['g']else 'cold' if i==0 else 'settle' if i==1 else ('swing' if i<=14 else 'walk')+str(i)
  c=record(name,'camera',i,o,group)
  assert o['oldSame']and o['g']==c['new'] and o['geo']['g']['seen']==49 and o['geo']['u']['seen']==25
  c.update(underNew=o['u'],oldSame=1)
  for key in ['g','u']:
   for field in ['bytes','triangles','inside','visibleTri','digest','visible']:c[key+field]=o['geo'][key][field]
  for k in ['grassWall','grassThread','ecoWall','ecoThread']:c[k+'Ns']=ns(o[k+'Us'])
  short.append(c)
assert landing[0]==landing[1]==landing[2]
summary['landingPerArmAndNext']=landing[0]
summary['landingComparison']={str(i):dict(maxCameraDeltaM=max(math.dist(x[i]['cam'],y[i]['cam']) for x in tracks for y in tracks),
    maxActorDeltaM=max(math.dist(x[i]['actor'],y[i]['actor'])for x in tracks for y in tracks),
    sameSteps=len({x[i]['solves']for x in tracks})==1,sameQueries=len({x[i]['queries']for x in tracks})==1,
    sameActive=len({x[i]['active']for x in tracks})==1)for i in (16,17)}
assert len({x['driver']for x in summary['arms'].values()})==1
save(out/'evidence.json',summary)
for file,rows in [('world.csv',data),('camera.csv',short),('memory.csv',memory),('timers.csv',timers)]:table(out/file,rows)
print('Reduced',len(data),len(short),len(memory),len(timers),summary['landingComparison'])
