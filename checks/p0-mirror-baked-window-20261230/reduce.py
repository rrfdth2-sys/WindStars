"""Produce small, coordinate-free evidence. Use only after A1, B, A2 and both field negatives."""
import csv,hashlib,json,math,sys,shutil
from pathlib import Path
assert __debug__
w,out=map(lambda k:Path(k).resolve(),sys.argv[1:])
assert w!=out
out.mkdir(parents=True,exist_ok=True)
def get(k):return json.loads((w/k).read_bytes())
def digest(k):return hashlib.sha256((w/k).read_bytes()).hexdigest()
def emit(k,v):(out/k).write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
def table(k,rows):
 with (out/k).open('w',newline='')as h:
  t=csv.DictWriter(h,fieldnames=list(rows[0]),lineterminator='\n')
  t.writeheader();t.writerows(rows)
def q(v):return round(v,6)
def quant(v):return [q(sorted(v)[math.ceil(p*len(v))-1]) for p in (.5,.95,1)]
for k in ['budget.json','guards.json','types.json','negatives.json','window.json']:
 shutil.copyfile(w/k,out/k)
shas=['engine.ts','profile.json','bindings.ts','clock.node']
manifest=get('window.json')
assert len(manifest['cells'])==49
assert get('types.json')['pin']==manifest['pin']==digest('area/index.json')
assert get('types.json')['epoch']==manifest['epoch']==get('profile.json')['epoch']
info={'source':get('profile.json')['commit'],'inputs':{k:digest(k) for k in shas},
      'privateHost':'native WorldCore / Node UI and disk adapter / no GPU',
      'web':'NOT RUN','android':'NOT RUN','apkEntry':'NOT RUN','physicalColdRead':'NOT RUN',
      'arms':{},'runs':1,'enabled':False}
frames=[];marks=[];geometry=[];summary=[];packets=[]
for arm in ['A1','B','A2']:
 def name(k):return arm+'.'+k
 assert (w/name('exit')).read_text().strip()=='0'
 data=get(name('raw.json'));obs=get(name('observed.json'))
 assert obs['arm']==arm and not obs['held'] and obs['build']==get('types.json')['candidate']
 s=data['summary'];r=data['rows'];ep=obs['details']
 assert s['quality']==2 and not s['adaptive']and s['step']==1/60 and not s['saved']
 assert s['origin']and s['dest']and s['layer']and not s['mount']and s['capsule']and s['grounded']
 assert s['total']==7784 and s['paused']==9 and s['confirm']['steps']==1 and len(r)==len(obs['frames'])==22
 assert all(x['count']==x['solves']==x['step1']-x['step0'] and x['pins']and not x['fallback']for x in r)
 assert len(s['cal'])==257 and len(s['traceTail'])==5
 assert all(x['fixed']==x['solves']==y['count']and x['queries']==y['queries']and x['owner']==y['step1']for x,y in zip(s['traceTail'],r[17:]))
 assert all(row['grounded']for row in r[16:])
 assert r[17]['actor']==r[21]['actor']and r[17]['cam']==r[21]['cam']and r[17]['cam']!=r[18]['cam']
 m={x['tag']:x for x in obs['marks']};base=m['tab']
 assert len(m)==len(obs['marks']) and (ep is not None)==(arm=='B')
 def rel(t):return q(t-base['t'])
 for key,x in m.items():
  marks.append(dict(arm=arm,tag=key,ms=rel(x['t']),threadMs=q((x['thread']-base['thread'])/1e3),
     processMs=q((x['proc']-base['proc'])/1e3),
     **{k:x[k]for k in ['rss','heap','external','buffers','hwm','ready','held','inflight','read','vol','invol','major','fsRead']},
     markUs=q(x['markUs'])))
 for i,(x,y) in enumerate(zip(r,obs['frames'])):
  a,am,b,bm=y['counts']
  assert y['i']==i and a+b==y['g']['enter'] and len(x['wall'])==len(x['thread'])==11
  line=dict(arm=arm,i=i,stampMs=rel(x['stamp']),gapMs=q(x['gap']),dtMs=q(x['dt']*1e3),
       wallMs=q(x['wallUs']/1000),threadMs=q(x['threadUs']/1000))
  for label,index in [('sim',4),('other',6),('eco',7),('grass',8)]:
   for clock,suffix in [('wall','Ms'),('thread','CpuMs')]:
    t=x[clock];line[label+suffix]=q((t[index]-t[index-1])/1e3)
  line.update({k:int(x[k])for k in ['step0','step1','count','solves','queries','active','registered','updates','pins','fallback','grounded','children']})
  line.update(original=a,originalMask=am,restore=b,restoreMask=bm)
  for k in ['g','u']:
   for j in ['enter','leave','total']:line[k+j]=y[k][j]
  line.update(snapshotUs=q(x['snapshotUs']),observerUs=q(y['observerUs']))
  frames.append(line)
 for f in obs['geometry']['result']:
  assert f['matched']==f['overlap']
  geo=dict(arm=arm)
  geo.update({k:v for k,v in f.items()if k not in ('g','u')})
  for k in ['g','u']:geo.update({k+j:v for j,v in f[k].items()})
  geometry.append(geo)
 io=obs['adapter'].copy()
 for k in ['firstRequest','firstBytes','lastRead','lastClose']:io[k]=rel(io[k])if io[k]else None
 if ep:
  assert ep['nFirst']==ep['hits']==obs['frames'][16]['counts'][2] and ep['misses']==obs['frames'][16]['counts'][0]
  assert ep['hits']+ep['misses']==49 and not ep['held']and not ep['inflight']and not io['open']
  for idx,start,got,end in ep.pop('timeline'):
   packets.append(dict(id=idx,bytes=manifest['cells'][idx]['bytes'],start=rel(start),received=rel(got),verified=rel(end)))
  for k in ['start','index','select','stop','settle']:ep[k]=rel(ep[k])
 else:assert not io['requests']and not sum(y['counts'][2]for y in obs['frames'])
 fields=['cfg','quality','step','node','three','paused','initial','ordinary','interruptedRows','deltaHistory','traceTail',
    'origin','dest','layer','mount','capsule','total','grounded','saved','adaptive','confirm','labels']
 info['arms'][arm]={'host':{k:s[k]for k in fields},'adapter':io,'loader':ep,
   'readyState':obs['before'],'finalState':obs['after'],'cameraTurnedAndReturned':True,'sameActor':True,
   'memoryPages':[get(name(k)) for k in ['pre','post']],
   'clockUs':{'calls':len(s['cal']),'wall':quant([t[0]for t in s['cal']]),'thread':quant([t[1]for t in s['cal']])},
   'digestAfterMs':q(obs['geometry']['ms']),'rawHashes':[digest(name(k))for k in ('raw.json','observed.json')],
   'startsEnds':[(w/name(k)).read_text().strip()for k in ['start','end']],
   'load1m':[float(line.split()[0]) for line in (w/name('load')).read_text().splitlines()]}
 def period(x,y,col='t'):return q((m[y][col]-m[x][col])/(1 if col=='t' else 1e3))
 def cost(x,y):return [period(x,y,c)for c in ['t','thread','proc']]
 d=dict(arm=arm)
 for key,start,end in [('tabToClick','tab','click'),('tabToStable','tab','end17'),('mapToStable','map','end17'),
   ('clickToGrounded','click','end16'),('confirmEndToGrounded','confirmed','end16'),('clickToStable','click','end17'),
   ('tabToReturn','tab','end21'),('tabToDrained','tab','drained')]:
  d.update({key+k:v for k,v in zip(['Ms','CpuMs','ProcMs'],cost(start,end))})
 d.update(confirmMs=q(s['confirm']['wall']/1e3),confirmCpuMs=q(s['confirm']['thread']/1e3),
     prepToStableMs=q(rel(m['end17']['t'])-ep['start']) if ep else '',
     requestToStableMs=q(rel(m['end17']['t'])-io['firstRequest'])if ep else '',
     firstMs=q(r[16]['wallUs']/1e3),firstCpuMs=q(r[16]['threadUs']/1e3),
     firstGrassMs=q((r[16]['wall'][8]-r[16]['wall'][7])/1e3),
     firstGrassCpuMs=q((r[16]['thread'][8]-r[16]['thread'][7])/1e3),
     firstIntervalMs=q(r[17]['gap']),turnMaxIntervalMs=q(max(x['gap']for x in r[18:])),
     turnMaxCallbackMs=q(max(x['wallUs']for x in r[18:])/1e3),
     entered=obs['frames'][16]['g']['enter'],original=obs['frames'][16]['counts'][0],hits=obs['frames'][16]['counts'][2],
     rssPreDelta=m['click']['rss']-m['tab']['rss'],buffersPreDelta=m['click']['buffers']-m['tab']['buffers'],
     peakBefore=m['tab']['hwm'],peakStable=m['end17']['hwm'],peakEnd=m['drained']['hwm'])
 summary.append(d)
assert all(geometry[j]=={**geometry[j%6],'arm':geometry[j]['arm']}for j in range(18))
info['geometryEqual']=True
for f,records in [('frames.csv',frames),('marks.csv',marks),('geometry.csv',geometry),('intervals.csv',summary)]:table(f,records)
if packets:table('ready.csv',packets)
emit('observed.json',info)
print('One native A/B/A,',len(frames),'callbacks,',len(packets),'ready cells,',len(geometry),'matching windows.')
