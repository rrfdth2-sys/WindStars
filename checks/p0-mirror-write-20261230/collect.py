"""Private reduction. Report every completed bracket, including cold, boundary and non-crossing rows."""
from pathlib import Path
import hashlib,json,csv,sys,math,re
assert __debug__
root,base,dest=[Path(x).resolve()for x in sys.argv[1:4]]
sha=lambda b:hashlib.sha256(b).hexdigest()
def load(p):return json.loads(p.read_bytes())
def output(name,data):(dest/name).write_text(json.dumps(data,indent=2)+'\n')
def signature(rows):return sha(json.dumps(rows,sort_keys=True,separators=(',',':')).encode())
def quant(v,p):return sorted(v)[math.ceil(len(v)*p)-1]
def ms(v):return round(v/1000,3)
def metrics(v):
 return {'n':len(v),'p50':ms(quant(v,.50)),'p95':ms(quant(v,.95)),'max':ms(max(v))}
def bundle(rows):
 selected={
 'cold':rows[:1],'boundary':rows[1:2],'hot':rows[2:],
 'enter':[r for r in rows[2:]if r['gNew']],
 'turn':[r for r in rows[2:]if r['gNew']and r['phase']=='swing'],
 'walk':[r for r in rows[2:]if r['gNew']and r['phase']in('walk','back','forward')],
 'other':[r for r in rows[2:]if not r['gNew']]}
 assert [len(g)for g in selected.values()]==[1,1,180,10,6,4,170]
 return selected
def paired(rows):
 stats={}
 for name,group in rows.items():
  stats[name]={k:metrics([f[k]for f in group])for k in ['grass','host','hostWall','sim','eco','build','copy']}
 return stats
def one(id,baseline):
 d=load(root/id/'raw.json')
 side='B'if id.endswith('B')else'A'
 assert d['mode']==side and d['quality']==2 and d['solved']==600 and d['moved']==27.53 and len(d['frames'])==182
 assert d['inputs']==baseline['inputs'] and d['step']==1/60
 assert sha((root/id/'camera-private.json').read_bytes())=='e0f31be143a0b5cca6d75a3f597927f1dd3e3fc366bdaee44037d43e0cd2de9d'
 rows=[]
 for f,q in zip(d['frames'],baseline['frames']):
  for k in ['i','name','px','stick','n','active','solved','state','delta','walk','geo']:assert f[k]==q[k],(id,f['i'],k)
  for k in 'gu':
   assert f['geo'][k]['seen']==(49 if k=='g'else 25)
   for t in ['make','drop','bytes']:assert f['times'][k][t]==q['times'][k][t]
  g=f['times']['g'];u=f['times']['u']
  assert f['direct']==(g['make']-f['masked'] if side=='B'else 0)
  assert f['alloc']==int(f['direct']>0)
  record=dict(id=id,i=f['i'],phase=f['name'],px=f['px'],stick=f['stick'],steps=f['solved'],
    gNew=g['make'],gDrop=g['drop'],uNew=u['make'],direct=f['direct'],masked=f['masked'],alloc=f['alloc'],gBytes=g['bytes'])
  record.update({k:f[k]for k in ('sim','follow','eco','grass','host','hostWall','tileWall')})
  record.update({k:g[k]for k in ('build','copy','attach','release')})
  record.update(dict(zip(['rss','heap','external','arrays'],f['mem'])))
  rows.append(record)
 assert sum(f['alloc']for f in rows)==(12 if side=='B'else 0)
 assert sum(f['gNew']for f in rows)==126 and sum(f['gDrop']for f in rows)==77
 assert sum(f['steps']for f in rows)==600
 mem=dict(start=d['startMemory'],peak=list(map(max,zip(*(r['mem']for r in d['frames'])))),afterGC=d['endMemory'],processMaxKiB=d['highWaterKiB'])
 assert mem['processMaxKiB']>0
 return rows,mem
def routes():
 assert sha((base/'raw.json').read_bytes())=='ffd3e7dc8e19f1beedb94c9adf93988d026d3769997451604fb6d75f60a5f5c4'
 baseline=load(base/'raw.json')
 allSides={'A':{},'B':{}}
 report={'origin':'90ccaa86d1f27ed7077ed4dc2593fc093ed9dd92','input':baseline['inputs'],'camera':sha((base/'camera-private.json').read_bytes()),'state':signature([r['state']for r in baseline['frames']]),'geometry':signature([r['geo']for r in baseline['frames']]),'metresPerRun':27.53,'stepsPerRun':600,'callbacksPerRun':182,'quality':2,'memoryOrder':['rss','heapUsed','external','arrayBuffers'],'runs':{},'brackets':[]}
 for i in (1,2,3):
  runs=[]
  with (dest/f'route-{i}.csv').open('w',newline='')as f:
   for label in 'ABC':
    id='r'+str(i)+label
    side='B'if label=='B'else'A'
    rows,mem=one(id,baseline)
    if label=='A':
     writer=csv.DictWriter(f,fieldnames=list(rows[0]),lineterminator='\n');writer.writeheader()
    writer.writerows(rows)
    groups=bundle(rows)
    for name,vals in groups.items():allSides[side].setdefault(name,[]).extend(vals)
    runs.append(paired(groups))
    peak=max(groups['hot'],key=lambda x:x['host'])
    stage=dict(side=side,mem=mem,hotCPU=runs[-1]['hot']['host'],hotWall=runs[-1]['hot']['hostWall'],peakRow=peak['i'],peakSim=ms(peak['sim']),peakGrass=ms(peak['grass']),
       firstGrass=ms(rows[0]['grass']),enter=runs[-1]['enter']['grass'],turn=runs[-1]['turn']['grass'],walk=runs[-1]['walk']['grass'])
    report['runs'][id]=stage
  each={'index':i,'deltasPct':{},'tailRegressions':[]}
  for segment,key,stat in [('cold','grass','p50'),('enter','grass','p50'),('enter','grass','p95'),('turn','grass','p50'),('walk','grass','p50'),('hot','host','p50'),('hot','host','p95'),('hot','host','max'),('hot','hostWall','p95'),('hot','hostWall','max')]:
   x,y,z=[r[segment][key][stat]for r in runs]
   name='.'.join([segment,key,stat])
   each['deltasPct'][name]=round((2*y/(x+z)-1)*100,2)
   if segment=='hot'and stat in ('p95','max')and 2*y>x+z:each['tailRegressions'].append(name)
  report['brackets'].append(each)
 report['pooled']={k:paired(g)for k,g in allSides.items()}
 report['geometryBytesPerRun']=sum(f['times']['g']['bytes']for f in baseline['frames'])
 report['hotGeometryBytesPerRun']=sum(f['times']['g']['bytes']for f in baseline['frames'][2:])
 report['dynamicMaskHits']=sum(f['masked']for f in allSides['B']['hot'])
 report['routeOnly']='HOLD_OFF'if any(t['tailRegressions']for t in report['brackets'])else'CPU_ONLY_OFF'
 output('outcome.json',report)
 print('route',report['routeOnly'],[t['tailRegressions']for t in report['brackets']])
def extractGC():
 # The final forced collection closes the allocation interval. Exclude its pause.
 slices={};name=None;past=False
 for line in (root/'unit.log').read_text().splitlines():
  if line.startswith('@@begin '):
   assert not name
   name=line.split()[1];slices[name]=[];past=False
  elif line.startswith('@@end '):
   assert name==line.split()[1]
   past=True
  elif line.startswith('@@post '):
   assert name==line.split()[1]and past
   name=None
  elif name and ' gc='in line:
   fields=dict(re.findall(r'\b(gc|allocated|pause)=([^ ]+)',line))
   slices[name].append((fields['gc'],int(fields['allocated']),float(fields['pause']),past))
 assert len(slices)==11 and not name
 with (dest/'gc.csv').open('w',newline='')as file:
  writer=csv.writer(file,lineterminator='\n')
  writer.writerow(['id','collector','allocatedBytes','pauseMs','forcedEnd'])
  for name,events in slices.items():
   for event in events:writer.writerow([name,*event[:-1],int(event[-1])])
 result={}
 for name,events in slices.items():
  assert sum(e[3]for e in events)==1 and events[-1][0]=='mc'
  assert all(e[1]>=0 for e in events)
  result[name]=dict(v8Allocated=sum(n for _,n,_,_ in events),naturalGC=len(events)-1,naturalPauseMs=round(sum(e[2]for e in events[:-1]),3),forcedEndGC=events[-1][0])
 return result
def unit():
 runs=load(root/'unit/unit.json')
 assert [r['id']for r in runs]==['warmA','warmB']+[f'u{i}{k}'for i in (1,2,3)for k in 'ABC']
 events=extractGC()
 allTimes={k:[]for k in 'AB'};allGroups={k:[]for k in 'AB'}
 result={}
 with (dest/'tiles.csv').open('w',newline='')as f:
  writer=csv.writer(f,lineterminator='\n')
  writer.writerow(['id','group','bytes','groupCPU','wall','rss','heap','external','arrays']+['tile'+str(k)for k in range(7)])
  for r in runs:
   name,side=r['id'],r['side']
   assert r['hash']=='bca93dd33236d658c097a2cdb2b136622f8a6f5cbfe3754eae0d09dccc6993b7'
   groups=r['groups']
   assert len(groups)==10
   vals=[v for q in groups for v in q['grid']]
   assert len(vals)==70
   for i,g in enumerate(groups):writer.writerow([name,i,g['bytes'],g['cpu'],g['elapsed'],*g['memory'],*g['grid']])
   times=[g['cpu']for g in groups]
   if not name.startswith('warm'):
    allTimes[side]+=vals;allGroups[side]+=times
   result[name]=dict(side=side,bytes=sum(q['bytes']for q in groups),single=metrics(vals),seven=metrics(times),before=r['before'],peak=list(map(max,zip(*(q['memory']for q in groups)))),afterGC=r['after'],**events[name])
 assert len(set(z['bytes']for z in result.values()))==1
 pooled={k:{'single':metrics(allTimes[k]),'seven':metrics(allGroups[k])}for k in 'AB'}
 output('tiles.json',dict(runs=result,pooled=pooled,hash=runs[0]['hash']))
 print('unit',pooled)
def decision():
 r=load(dest/'outcome.json');t=load(dest/'tiles.json')
 # Match the worst candidate group to a route crossing by private key sequence, not by byte size alone.
 runs=load(root/'unit/unit.json')
 worst=max([(g['cpu'],v['id'],i,g)for v in runs if v['id'].startswith('u')and v['side']=='B'for i,g in enumerate(v['groups'])])
 _,name,index,group=worst
 j=group['grid'].index(max(group['grid']))
 keys=load(root/'unit/keys-private.json')
 side=load(root/f'r{name[1]}B/camera-private.json')
 def window(i):
  x,_,z=side[i][0];a=math.floor(x/10);b=math.floor(z/10)
  return [f'{a+di},{b+dj}'for di in range(-3,4)for dj in range(-3,4)]
 matched=[]
 for i in range(1,len(side)):
  old=set(window(i-1));fresh=[key for key in window(i)if key not in old]
  if keys[index*7:index*7+7]==fresh:matched.append(i)
 frame=matched[0]if matched else None
 points={}
 for trial in (1,2,3):
  for role in 'ABC':
   key=f'{trial}{role}'
   record=load(root/f'r{key}/raw.json')['frames'][frame]if matched else None
   isolated=next(x for x in runs if x['id']=='u'+key)['groups'][index]
   assert isolated['bytes']==group['bytes']
   if record:assert record['times']['g']['bytes']==isolated['bytes']
   points[key]=dict(single=ms(isolated['grid'][j]),group=ms(isolated['cpu']),groupWall=ms(isolated['elapsed']),routeGrass=ms(record['grass'])if record else None,routeHost=ms(record['host'])if record else None)
 issues=[]
 if r['routeOnly']=='HOLD_OFF':issues.append('route_tail')
 for scale in ['single','seven']:
  for metric in ['p95','max']:
   if t['pooled']['B'][scale][metric]>t['pooled']['A'][scale][metric]:issues.append(f'{scale}_{metric}')
 verdict=dict(decision='HOLD_OFF' if issues else 'LAB_ONLY_OFF',routeOnly=r['routeOnly'],tailRisks=issues,defaultEnabled=False,deviceVerified=False,browserRuns=0,changedGameFiles=0,newRailMetres=0,
  worstGroup=dict(name=name,group=index,withinGroup=j,ordinal=index*7+j,routeRow=frame,sameKeyOrder=bool(matched),bytes=group['bytes'],observationsMs=points))
 output('decision.json',verdict)
 print('decision',verdict['decision'],issues)
if __name__=='__main__':
 routes()
 unit()
 decision()
