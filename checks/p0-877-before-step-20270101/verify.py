"""Recompute 877 pre-step results using only this folder, with Python 3.11+."""
from pathlib import Path
import json,hashlib,gzip,base64,math,statistics,csv,io,sys
if not __debug__:raise SystemExit('enable assertions')
D=Path(__file__).resolve().parent
emit=sys.argv[1:]==['--emit']
assert emit or len(sys.argv)==1
def sha(x):return hashlib.sha256(x).hexdigest()
def j(name):return json.loads((D/name).read_bytes())
def raw(key):
 a=catalog[key+'.json']
 data=gzip.decompress(base64.b64decode(b''.join((D/k).read_bytes().strip()for k in a['parts']),validate=True))
 assert len(data)==a['bytes']and sha(data)==a['SHA256'],key
 return json.loads(data)
def out(name,x):
 target=D/name
 if isinstance(x,list):
  f=io.StringIO();csv.writer(f,lineterminator='\n').writerows(x);b=f.getvalue().encode()
 else:b=(json.dumps(x,indent=1,ensure_ascii=False)+'\n').encode()
 if emit and not target.exists():
  with target.open('xb')as f:f.write(b)
 else:assert target.read_bytes()==b,name
def sign(data):return sha(json.dumps(data,separators=(',',':'),sort_keys=True).encode())
def rr(x):return round(x,3)
def stats(t):
 assert t
 return [len(t),rr(sum(t)),rr(statistics.median(t)),rr(sorted(t)[math.ceil(len(t)*.95)-1]),rr(max(t))]
def pair(t,i=1):return stats([a[i]for a in t])+stats([a[i+1]for a in t])[1:]
S='c0fb5bfd4628709bbc3461ce0abe12157bc0927561c21bfab7c96801d4a0831d'
T='ed429ed1d4d3ec12eb9896d5f56f14bcc5b60346271aa9c1ad0ec1796dc0ed17'
A='b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1'
B='880088d872e0b84eaca61d9682032104ba754f6eb8a38f79bc5bb093108b0651'
patch='3b915a209e98c5bc1490ec3d2e900cd811226afcd3e5865b5eabca60a054090c'
assert patch==sha((D/'ranges.patch').read_bytes())
catalog=j('compressed.json')
assert len(catalog)==16
if not emit:
 names=set()
 for line in (D/'SHA256SUMS').read_text().splitlines():
  h,name=line.split('  ')
  assert name not in names and Path(name).name==name and sha((D/name).read_bytes())==h,name
  names.add(name)
 assert names=={p.name for p in D.iterdir()if p.is_file() and p.name!='SHA256SUMS'}
src=j('source.json');build=j('build.json');files=j('files.json');launch=j('launcher.json');manifest=j('manifest.json')
assert src['oldSource']==src['reverseVerified']==S and src['source']==build['source']==launch['source']==T
assert src['oldWeb']==A and build['manifest']==launch['web']==B and src['patchSHA']==patch
assert src['unchanged']==873 and src['pinnedDependencies']==3234 and src['duplicateRefused']
assert set(src['changed'])=={'src/world/sealed-cells.ts','src/world/p0-owner53.ts','studio/forge/p0-playable-guarded.ts','tools/m04-69.mjs'}
for name,source,dest,a,b in [('apply',S,T,'old','new'),('reverse',T,S,'new','old')]:
 v=j(name+'.json')
 assert [v[k]for k in ('input','output','files','otherIdentical','duplicateRefused','delta')]==[source,dest,877,873,True,patch]
 assert v['changes']=={k:[p[a],p[b]]for k,p in src['changed'].items()}
assert len(files)==121 and sha((D/'files.json').read_bytes())=='e822e7b52e0612252adfda2da454606f9318378017b06f18fe8b3ae159bb88f1'
assert len(manifest)==101 and all(files['web/'+x['name']]==x['sha256']for x in manifest)
assert sha(json.dumps(manifest,separators=(',',':'),ensure_ascii=False).encode())==B
assert build['typecheck'] and build['flagsAdded']==[] and build['pins']==104 and build['identicalAssets']==70 and build['chunks']==build['reachable']==29
assert files['web/'+build['index']]==build['indexSHA'] and files['web/'+build['css']]==build['cssSHA']
assert files['play.mjs']==launch['launcher'] and files['desktop-save.mjs']==launch['port']
abc=['A1','B','A2'];runs={k:raw(k)for k in abc};a=runs['A1']
identical=['gps','frames','actions','events']
col=['n','wall_sum','wall_p50','wall_p95','wall_max','cpu_sum','cpu_p50','cpu_p95','cpu_max']
metrics=[['case','window','part']+col];timelines=[['case','stage','firstSolve','lastSolve','wall','cpu','step_wall','step_cpu','pre_wall','pre_cpu','solve_wall','solve_cpu','nonStep_wall','nonStep_cpu','masked','active','numQueries','fullIndexes','layer','draws','triangles']]
groups={};memory={};stageSummary={}
for k,v in runs.items():
 assert v['pin']['observed']==(B if k=='B'else A)and v['plan']==v['pin']['main']
 assert v['node']=='v24.24.0'and v['webAfter'].endswith('.js')
 assert all(v[q]==a[q] for q in identical)and 'unexpected'not in v
 assert len(v['gps'])==len(v['steps'])==108 and len(v['frames'])==len(v['callbacks'])==18
 assert len(v['pres'])==len(v['solves'])==110
 assert [r[:3]for r in v['solves']]==[r[:3]for r in a['solves']]
 assert [r[0]for r in v['solves']if r[1].endswith('-travel')]==[49,98]
 assert [r[1]for r in v['solves']]==[r[0]for r in v['pres']]
 st=[r[0]for r in v['callbacks']]
 assert st==[r['stage']for r in a['frames']]and len(set(st))==18
 for f,ev,t in zip(v['frames'],v['events'],v['callbacks']):
  assert f['steps']==f['restored'] and f['buffers']==[True,True]and f['rail']==[False,True,True,True,False,False]
  assert f['grounded'] and f['bodies']==627 and f['sealed']==7784 and f['bones']==65 and f['clips']==28
  assert f['size']==[1280,720]and f['quality']==2 and f['resolution']==1 and not f['window']['bypass']
  assert ev['guard']['bodies']==627 and ev['guard']['vehicles']==5 and ev['guard']['lifts']==2 and not ev['guard']['fallbacks']and not ev['state']['fallback']
  assert [sum(p[i]for p in f['passes'].values())for i in (0,1)]==[f['renderer']['calls'],f['renderer']['triangles']]
  part=t[0];rows=[r for r in v['steps']if r[0]==part];pre=[r for r in v['pres']if r[0]==part];core=[r for r in v['solves']if r[1]==part]
  assert len(rows)==len(pre)==len(core)==6 and core[-1][0]==f['steps']
  def sums(rows,i=1):return [rr(sum(r[j]for r in rows))for j in (i,i+1)]
  timelines.append([k,part,core[0][0],core[-1][0],*t[1:],*sums(rows),*sums(pre),*sums(core,3),*[rr(t[j+1]-y)for j,y in enumerate(sums(rows))],f['masked'],f['active'],f['queries'],f['fullIndexes'],f['layer'],f['renderer']['calls'],f['renderer']['triangles']])
  if part=='birth':stageSummary[k]=timelines[-1][4:14]
 assert v['frames'][8]['layer']=='L-1'and v['frames'][-1]['layer']=='L0' and all(r[3]>2 for r in v['actions']if r[0]=='KeyW')
 memory[k]=[v['peakKiB'],v['routeMemory']['rss'],v['routeMemory']['heapUsed'],v['routeMemory']['arrayBuffers']]
 windows={'all':st,'spawn':st[:1],'normal':[s for s in st if s!='birth'and not s.endswith('arrival')],'arrival':[s for s in st if s.endswith('arrival')],'surface_walk':[s for s in st if s.startswith('meadow-walk')],'cave_walk':[s for s in st if s.startswith('cave-walk')]}
 for w,sel in windows.items():
  for target,i in [('pres',1),('solves',3),('steps',1),('callbacks',1)]:
   result=pair([r for r in v[target] if r[int(i==3)]in sel],i)
   metrics.append([k,w,target]+result)
   groups.setdefault((w,target),[]).append(result)
 for target,i in [('pres',1),('solves',3)]:
  metrics.append([k,'menu',target]+pair([r for r in v[target]if r[int(i==3)].endswith('travel')],i))
out('metrics.csv',metrics);out('stages.csv',timelines)
gain=[['window','part','stat','A1','B','A2','pctVsAmean','betterThanBoth']]
for (key,part),results in groups.items():
 for ix in [1,2,3,5,6,7]:
  m,n,p=[d[ix]for d in results]; avg=(m+p)/2
  gain.append([key,part,col[ix],m,n,p,rr(100*(1-n/avg))if avg else None,int(n<min(m,p))])
out('gains.csv',gain)
# Dedicated profiles are never pooled into the minimal A/B/A run.
attr=[['case','window','span','measurements','calls','wall_ms','cpu_ms','wall_median_ms','wall_p95_ms','wall_max_ms','max_n']]
tallies={};ranges={};slow=[['case','n','stage','ordinary','pre_wall_ms','pre_cpu_ms','step_wall_ms','step_cpu_ms','solve_wall_ms','solve_cpu_ms','largest_pre_wall_scope','largest_pre_wall_ms','gc_wall_overlap_ms']]
groupTable=[['kind','visits','dockReuse','speedPositive','nextDiff','knownSame','intersectUnion','coldCellTests','setup_wall_ms','readPose_wall_ms','observe_wall_ms','sweep_wall_ms','reach_wall_ms','reuse_wall_ms','rest_wall_ms']]
picks={};watch={}
for k in ['broad','detail','after']:
 prof=raw(k+'-pre');dur=raw(k+'-durations');rows=prof['measure']
 assert prof['detail']==(k=='detail')and prof['pin']['observed']==(B if k=='after'else A)
 assert len(rows)==110 and dur['frames']==a['frames'] and prof['events']==a['events'] and dur['actions']==a['actions']
 assert [r['n'] for r in rows]==list(range(1,111))
 assert [r['n']for r in rows if not r['ordinary']]==[49,98]
 regular=[r for r in rows if r['ordinary']]
 assert len(regular)==108 and len(dur['steps'])==108 and len(dur['solves'])==110
 assert [r['stage']for r in regular]==[s[0]for s in dur['steps']]
 assert [r['stage']for r in rows]==[s[1]for s in dur['solves']]
 assert all(r['wall']==sum(v[1]for v in r['spans'].values())and r['cpu']==sum(v[2]for v in r['spans'].values()) for r in rows)
 assert set().union(*(r['spans'].keys()for r in rows))==set(prof['fields'])
 tallies[k]=[sum(col)for col in zip(*(r['totals']for r in regular))]
 ranges[k]=dict(fixed108=rr(sum(t[2]for t in dur['steps'])),pre108=rr(sum(r['cpu']for r in regular)*.001),wall108=rr(sum(r['wall']for r in regular)*.001),
  before50=[rows[49]['wall']*.001,rows[49]['cpu']*.001],middle=rr(sum(r['spans'].get(s,[0,0,0])[2]for r in regular for s in ['lookup','validate'])*.001))
 for n,subset in [('fixed',regular),('warp',[r for r in rows if not r['ordinary']]),('first-land',[rows[49]])]:
  for f in prof['fields']:
   visit=[(v['spans'][f],v['n'])for v in subset if f in v['spans']]
   if not visit:continue
   values=stats([row[1]*.001 for row,_ in visit])
   attr.append([k,n,f,len(visit),sum(row[0]for row,_ in visit),values[1],rr(sum(row[2]for row,_ in visit)*.001),*values[2:],max(visit,key=lambda t:t[0][1])[1]])
 pairs=iter(dur['steps'])
 for r,q in zip(rows,dur['solves']):
  step=next(pairs)if r['ordinary']else [None]*3
  name,span=max(r['spans'].items(),key=lambda z:z[1][1])
  t=r['start']*.001;u=t+r['wall']*.001
  overlap=sum(max(0,min(h+width,u)-max(h,t))for h,width,*_ in prof['gc'])
  slow.append([k,r['n'],r['stage'],int(r['ordinary']),rr(r['wall']*.001),rr(r['cpu']*.001),*step[1:3],*q[3:5],name,rr(span[1]*.001),rr(overlap)])
 if k=='detail':
  for r in rows:assert sum(g[0]for g in r['groups'].values())==627
  for name in sorted(regular[0]['groups']):
   counts=[sum(col)for col in zip(*(r['groups'][name]for r in regular))]
   groupTable.append([name,*counts[:7],*[rr(v*.001)for v in counts[7:]]])
  assert sum(r[1]for r in groupTable[1:])==627*108
  planned=[r for r in regular if 'actors'in r];assert len(planned)==44
  for role in planned[0]['actors']:
   picks[role]=[sum(col)for col in zip(*(r['actors'][role]for r in planned))]
  assert sum(n for n,_ in picks.values())==45*44
  watch={k:[sum(g[i]for g in groupTable[1:])] for k,i in [('scanned',1),('dockReuse',2),('union',6),('cold',7)]}
assert tallies['detail']==[992214,496217,18396,11016,71]and tallies['after']==[0,110,8628,5012,4724]
out('scopes.csv',attr);out('members.csv',groupTable)
# Sort only for inspection. All observations remain in their original order in the log.
out('slow.csv',[slow[0]]+sorted(slow[1:],key=lambda row:-row[4]))
g=j('boundaries.json');faces=j('faces.json')
assert g['runs']==['requests','planner','cold','late','leave','epoch']and g['interlock']and not g['errors'] and not g['complete']
assert len(g['fail'])==1 and g['fail'][0][0]=='geometry'and 'tree.gather(...p,...p,1).includes(c)'in g['fail'][0][1]
assert g['history']==a['events'][-1]['state']
assert g['requests']['requests']==5191 and g['requests']['counts']=={'scan':[1913,1008151,1650,1650],'lookup':[2026,1067702,782,782],'protect':[1252,659804,2455,2455]}
h=g['planner'];assert h['recorded']==len(h['replay'])==46 and all(v[1]==45 for v in h['replay'])
assert h['crossings']==527 and h['halo']==[22,20]and h['seen']==7784 and len(h['faults'])==6 and 'geometry-epoch'in h['faults']
assert g['cold']['step']==[110,110]and g['cold']['active']==[201,659]and g['cold']['pointHits']>0
assert g['late']['sensor']and [s[0]for s in g['late']['hits']]==['late','support']*4
assert all(l[1]<r[1] for l,r in zip(g['late']['hits'][::2],g['late']['hits'][1::2]))
assert g['leave']['returned'] and g['leave']['live'][-1]==[212,106,553,False]and g['leave']['after']==564
assert g['epoch']==dict(before=564,after=7784,enabled=7784,step=[212,212],reason='geometry-epoch',epoch=[1,2])
assert faces['points']==15568 and faces['invalid']==5 and faces['links']==37160
assert faces['originalPadded']==faces['exactDistance']==faces['faces']==1581
assert not faces['falseNegative']and faces['strictInside']+len(faces['strictOutside'])==1581 and len(faces['strictOutside'])==7
for index,axis,x,p,d,rr0,hit in faces['strictOutside']:
 assert 0<=index<527 and 0<=axis<3 and x+1==p and p-x==d and d*d==rr0 and 1<rr0<=1+1e-7 and not hit
old=raw('station-a-station');new=raw('station-b-station')
stationFields=['restored','beforeCopy','afterCopy','initialSnap','probes','assetSet','slotHash','high','start','end','vehicle','sameHandles','guards','recovery','events','waits','inputs','inputSha','frames','frameSha','steps','missing','saveUnchanged','final']
assert all(old[x]==new[x]for x in stationFields)and not old['candidate']and new['candidate']
assert catalog['station-a-station.json']['SHA256']=='d64fc7d32b313a288a8bb5e9354b34d7b8be63ea71df211e38438763d5fc5aa3'
assert new['saveUnchanged']and new['guards']==[5,2,[True,True]]and new['frames']==271 and new['inputs']==118 and new['end']==new['final']['restored']==1287 and not new['final']['bypass']
assert [r[0]for r in new['events']]==['pre-call','passenger','deploy','plate','aisle','bench','sit','seated','stand','exit','platform','retract','off']
assert new['events'][-1][9:12]==[0,'brake',False]and new['events'][7][8]=='seated'
assert (old['pin']['observed'],new['pin']['observed'])==(A,B)
a0=raw('station-a-station-write');b0=raw('station-b-station-write')
assert len(a0)==len(b0)==271 and all([p[0],p[1],p[5]]==q[:3]and q[2]==q[0]for p,q in zip(a0,b0))
station={k:dict(cpuMS=stats([r[0]/1000 for r in s['calls']]),wallMS=stats([r[1]/1000 for r in s['calls']]),peakKiB=s['peakKiB'],routeCpuMS=s['duration'][0]/1000)for k,s in [('historicalA',old),('B',new)]}
birth={}
for key in ['birth-B1','birth-A','birth-B2']:
 z=raw(key);assert z['gps']==a['gps'][:6] and z['frames']==a['frames'][:1] and z['events']==a['events'][:1]
 assert z['pin']['observed']==(A if key=='birth-A'else B)
 assert len(z['segments'])==10 and len(z['steps'])==6 and len(z['callbacks'])==1
 assert abs(z['callbacks'][0][1]-sum(t[1]for t in z['segments']))<1
 birth[key]=dict(nativeReady=z['startup'],tree=z.get('tree'),callback=z['callbacks'][0][1:],parts={r[0]:r[1:]for r in z['segments']},peakKiB=z['peakKiB'])
fast=[r for r in gain[1:]if r[0]in ['all','normal']and r[1]in ['pres','steps','callbacks']and r[2]in ['cpu_sum','cpu_p95']]
assert all(v[-1]for v in fast if v[0:3]!=['all','callbacks','cpu_p95'])
assert all(stageSummary[k][1]<stageSummary['B'][1]for k in ('A1','A2'))
assert all(birth[k]['callback'][1]>birth['birth-A']['callback'][1]and birth[k]['parts']['steps'][1]<birth['birth-A']['parts']['steps'][1] for k in ('birth-B1','birth-B2'))
assert j('web-diff.json')['codeChanges']==['assets/p0-owner53.js','assets/sealed-cells.js']
# A raw frame cannot establish a device frame rate. Retain memory and
# pre-step tails separately, including GC events overlapping their wall time.
mem=[['run','web','startup_wall_ms','startup_cpu_ms','maxRSS_KiB','endRSS_B','heapTotal_B','heapUsed_B','external_B','arrayBuffers_B']]
tails=[['case','solver_n','stage','pre_wall_ms','pre_cpu_ms','GC_overlap_ms','timing_role']]
for case,r in [*runs.items(),*((nm,raw(nm+'-durations')) for nm in ['broad','detail','after']),*((nm,raw(nm)) for nm in birth)]:
 m=r['routeMemory']
 mem.append([case,r['pin']['observed'],*r['startup'],r['peakKiB'],*[m[x]for x in ['rss','heapTotal','heapUsed','external','arrayBuffers']]])
 if case in runs:
  assert sum(v[2]for v in r['solves'])*2==1351088
  assert r['frames'][-1]['queries']==14413 and r['frames'][-1]['fullIndexes']==24
  assert r['frames'][-1]['window']['scans']==627*111
  assert r['events'][-1]['guard']['plans']==47 and r['events'][-1]['guard']['covered']==64
  assert r['events'][-1]['dock']['reused']==43069 and r['events'][-1]['dock']['expanded']==271
  assert set(x['colliders']for x in r['frames'])=={19368,19374,19400}
  for i,(stage,w,c,t)in enumerate(r['pres'],1):
   overlap=sum(max(0,min(h+width,t+w)-max(h,t))for h,width,*_ in r['gc'])
   tails.append([case,i,stage,w,c,rr(overlap),'menu'if stage.endswith('travel')else 'fixed'])
out('memory.csv',mem)
out('pre-step.csv',[tails[0]]+sorted(tails[1:],key=lambda x:-x[3]))
assert watch=={'scanned':[67716],'dockReuse':[42281],'union':[1878],'cold':[954444]}
assert a['frames'][0]['renderer']==dict(calls=4755,triangles=6625766)and a['frames'][8]['renderer']==dict(calls=1289,triangles=2705058)
data=dict(same={k:sign(a[k])for k in identical},stable=fast,columns=gain[0],profile=ranges,
 scanned=watch,actors=picks,counters=tallies,peakKiB_rssB_heapUsedB_arraysB=memory,station=station,
 birthOrder='wall,threadCPU ms',cold=birth,birthMain=stageSummary,mainColumns=timelines[0][4:14],actualLookups=g['requests'],additionalCases=faces,
 unresolved=['first callback P95','device FPS','GPU','complete transport'],production=False)
out('summary.json',data)
print('OK',len(catalog),'logs, 108 fixed + two travel, 46 planner records, 527 synthetic crossings, 1287 station steps, actor/rail/scene match')
print('PASS pre-step / fixed / routine callbacks in this host. HOLD launch tail and production. WebGL / hardware NOT RUN.')
