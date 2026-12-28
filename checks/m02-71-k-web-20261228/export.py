"""Export only aggregate counters, diagnostics and selected public test states.
Run in a private directory. No network and no browser dependency on this path.
"""
from pathlib import Path
import collections,json,math,sys,os,datetime
from ledger import tables
from mask import crosscheck
from audit import archive,setup,inspect,negative,read,sha,digest,ID,HI,LO
assert __debug__
COUNTERS=['full','queries','shape']
def numbers(x):return [x[k] for k in COUNTERS]
def minus(a,b):return [v-w for v,w in zip(a,b,strict=True)]
def seconds(start,end):return round((datetime.datetime.fromisoformat(end)-datetime.datetime.fromisoformat(start)).total_seconds(),3)
def ranges(ns):
 out=[]
 for n in ns:
  if out and n==out[-1][1]+6:out[-1][1]=n
  else:out.append([n,n])
 return out
def rangeOf(xs):return [min(xs),max(xs)]
def storage(rows):
 changes=[x['n']for y,x in zip(rows,rows[1:])if y['storage']!=x['storage']]
 return dict(preserved=min(x['preserved']for x in rows),keyCounts=sorted(set(x['storage']['count'] for x in rows)),
  changes=len(changes),firstChange=next(iter(changes),None),lastChange=changes[-1]if changes else None,
  first=rows[0]['storage']['sha256'],last=rows[-1]['storage']['sha256'],sequence=digest([x['storage']for x in rows]))
def state(x):
 l=x['lift']
 v=x['tide']['position']
 t=x['stock'][2]
 z=x['points']['real']
 return dict(n=x['n'],hero=x['xyz'],body=[v[k]for k in 'xyz'],m=t[1],mps=t[2],
   lock=[z['locked'],z['seated'],z['moving'],z['occupied'],z['proved']],
   lift=None if not l else [l['side'],l['phase'],l['y'],l['v'],l['pins'],l['gate'],l['permit'],l['movingSteps'],l['rider']],
   station=x['station'],phase=x['phase'],ground=x['ground'],busy=x['busy'],capsule=x['capsule'],canBoard=x['canBoard'],counts=numbers(x))
def clockSummary(r,rows,raw):
 clocks=[x['clock'] for x in rows]
 wall=[b['elapsed']-a['elapsed'] for a,b in zip(clocks,clocks[1:])]
 picked={1,len(rows),116,117,118}
 for limit in [131072,262144]:
  i=next((x['frame'] for x in rows if x['clock']['stamp']>=limit),None)
  if i:picked.update([i-1,i,i+1])
 return dict(observer=r['observer'],record=sha(raw),start=r['start'],controlledStart=r['controlledStart'],
  startup=r['startup'],boundary=r['boundary'],frames=len(rows),bounds=[rows[0]['n'],rows[-1]['n']],
  fixed=sum(x['fixed']for x in rows),solves=sum(x['solves']for x in rows),simulatedSec=len(rows)/10,
  seenDeltas=sorted(set(c['delta']for c in clocks)),accRangeSeconds=rangeOf([c['acc']for c in clocks]),
  rawDeltaMs=rangeOf([round(b['raw']-a['raw'],6)for a,b in zip(clocks,clocks[1:])]),
  hostDeltaMs=rangeOf([round(v,4)for v in wall]),elapsedToLastReadSec=round(clocks[-1]['elapsed']/1000,6),
  clockAndStepDigest=digest([[x['frame'],x['n'],x['fixed'],x['solves'],x['clock']]for x in rows]),
  samples=[dict(frame=x['frame'],n=x['n'],fixed=x['fixed'],solves=x['solves'],**x['clock']) for x in rows if x['frame']in picked])
def host(r):
 rows=r['load']
 assert rows and all(len(x)==3 and all(type(v)in (float,int) and 0<=v<1e6 for v in x)for x in rows)
 return dict(cpu=r['cpu'],load1_5_15=dict(count=len(rows),first=rows[0],last=rows[-1],bounds=[rangeOf(series)for series in zip(*rows)]),
   start=r['start'],end=r.get('end'),elapsedSec=seconds(r['start'],r['end']) if 'end'in r else None)
def route(rows):
 start=rows[0]['stock'][2][1];end=rows[-1]['stock'][2][1]
 track=[x['tide']['travel'] for x in rows]
 assert track[0]==0 and all(v>=u for u,v in zip(track,track[1:]))
 assert len({x['tide']['body'] for x in rows})==1
 valid=[x for x in rows if x['station']==HI]
 assert all(x['stock'][2][2]==0 and x['stock'][2][1]==valid[0]['stock'][2][1] for x in valid)
 return dict(startM=start,endM=end,odometerM=track[-1],bodyIds=1,
   firstAtHigh=valid[0]['n'] if valid else None,
   firstBoardEnabled=next((x['n']for x in rows if x['controls']['board']),None),
   firstRide=next((x['n']for x in rows if x['phase']=='ride'),None),
   firstDismount=next((x['n']for x in rows if x['dismount']),None),
   walkOffGround=ranges([x['n']for x in rows if x['phase']=='walk'and not x['ground']]),
   driftM=rangeOf([x['stock'][2][1]-valid[0]['stock'][2][1]for x in valid])if valid else [],
   referenceM=rows[-1]['lift']['station'])
def metrics(rows,web):
 count=len(rows)
 window=rows[6:]
 assert rows[5]['n']==42 and window[0]['n']==48
 total=numbers(rows[-1])
 use=[x for x in window if not x['tag']]
 return dict(nStart=48,nEnd=rows[-1]['n'],windowFrames=len(window),windowSteps=sum(x['fixed'] for x in window),
   windowSolves=sum(x['solves'] for x in window),windowSimSec=len(window)/10,
   at42=numbers(rows[5]),endCounts=total,increment=minus(total,numbers(rows[5])),
   bodyCount=rows[-1]['body'][1],worldRange=rangeOf([x['body'][0] for x in rows]),
   terrain=digest([x['body'][0]-rows[0]['body'][0] for x in rows]),noPhotos=web.bench(use))
def compare(rows,A,prev,web):
 # Honor the archived scope of comparison. Keep every non-cost field from A.
 noncost=set(A[0])-set(web.COST)
 assert len(prev)==117 and rows[116]['n']==708 and rows[116]['solves']==rows[116]['fixed']==6
 legacy=[]
 for a,k in zip(prev[:-1],rows[:116],strict=True):
  assert all(a[key]==k[key]for key in a if key not in ['cpu','wall','readMs','rapier','ms'])
  legacy.append(a['n'])
 assert legacy[-1]==702
 assert all(set(b)==set(a)|{'rail','storage','clock'}for a,b in zip(A,rows,strict=True))
 diff=collections.defaultdict(list)
 for a,b in zip(A,rows,strict=True):
  for key in a:
   if a[key]!=b[key]:diff[key].append(a['n'])
 def normalized(data):return digest([{key:x[key] for key in noncost} for x in data])
 pair=[normalized(data)for data in [A,rows]]
 bodyDiff=sorted(set(a['body'][0]-b['body'][0]for a,b in zip(A,rows)))
 assert (pair[0]==pair[1])==(not set(diff)&noncost)
 return dict(oldKNonTimingEqualThrough=702,previousFailedStep=707,nowAtCallback117=708,
   overlap=len(rows),excluded=sorted(web.COST),addedObservation=['clock','storage','rail'],
   countByField={key:len(value)for key,value in diff.items()},
   differentStateRanges={k:ranges(diff[k])for k in sorted(set(diff)&noncost)},
   stateDigest=pair,colliderReduction=bodyDiff,exactState=pair[0]==pair[1] and bodyDiff==[2162])
def phases(rows,A,parts):
 def group(data):
  by=collections.defaultdict(list)
  for y,x in zip(data[5:],data[6:]):
   diff=minus(numbers(x),numbers(y))
   assert min(diff)>=0
   by[parts.role(x)].append([x['n'],*diff])
  return by
 a,b=group(A),group(rows)
 out={}
 for key in dict.fromkeys([*a,*b]):
  def totals(data):
   item=data[key]
   return dict(frames=len(item),bounds=ranges([x[0]for x in item]),counts=[sum(x[i] for x in item)for i in range(1,4)])
  aa,bb=totals(a),totals(b)
  out[key]=dict(A=aa,K=bb,saved=aa['counts'][0]-bb['counts'][0])
 assert sum(v['K']['frames']for v in out.values())==len(rows)-6
 for label,data in [('A',A),('K',rows)]:
  assert [sum(g[label]['counts'][i]for g in out.values())for i in range(3)]==minus(numbers(data[-1]),numbers(data[5]))
 return out
def motion(rows):
 positive=[x for x in rows if x['lift']and x['lift']['dy']>1e-9]
 negative=[x for x in rows if x['lift']and x['lift']['dy']< -1e-9]
 l=[x['lift'] for x in rows if x['lift']]
 occ=[x for x in rows if x['points']['real']['occupied']]
 return dict(active=sorted(set(x['active'] for x in rows)),owned=sorted(set(x['total'] for x in rows)),
   fleet=rows[0]['fleet'],buffers=rows[0]['buffers'],receiver=rows[0]['yard'][2:],
   tideId=ID,rig=rows[0]['rig'][:2],up=ranges([x['n']for x in positive]),down=ranges([x['n']for x in negative]),
   movingSteps=[l[0]['movingSteps'],l[-1]['movingSteps']] if l else [],
   movingWithPin=max((x['movingWithPin']for x in l),default=0),
   occupied=ranges([x['n']for x in occ]),turning=ranges([x['n']for x in rows if x['points']['real']['moving']]),
   controlsDuringOccupancy={k:sum(x['controls'][k] for x in occ)for k in ['main','points','board']},
   blockers=ranges([x['n'] for x in rows if x['block']]),hitPoints=rangeOf([x['hp']for x in rows]),
   stations={k:ranges([x['n'] for x in rows if x['station']==k]) for k in sorted(set(x['station']for x in rows))if k},
   phases={k:ranges([x['n'] for x in rows if x['phase']==k])for k in sorted(set(x['phase']for x in rows))},
   positions=digest([[x['n'],x['xyz'],x['tide']['position'],x['stock'],x['yard'][:2]]for x in rows]),
   interlocks=digest([[x['n'],x['lift'],x['points'],x['buffers'],x['controls'],x['station'],x['phase']]for x in rows]))
def shaft(rows):
 # End-of-callback snapshots; the per-tick mechanics counter is separate.
 rack=next((x for x in rows if x['lift'] and x['lift']['phase']=='securing'),None)
 if not rack:return {}
 def transform(x):
  l=x['lift']
  return [l['side'],l['phase'],l['pins'],l['gate'],l['permit'],l['rider']]
 locks=[];controls=[]
 for x in rows:
  if x['lift']:
   v=transform(x)
   if not locks or locks[-1][1]!=v:locks.append([x['n'],v])
  u=[x['controls'][key]for key in ['call','stop-tide','board','exit']]
  if not controls or controls[-1][1]!=u:controls.append([x['n'],u])
 start=rack['tide']['position']
 ascent=[x for x in rows if x['lift'] and x['lift']['dy']>1e-9]
 for x in ascent:
  l=x['lift']
  assert l['owner']==ID and l['closed']==[True,True]and l['boltsClear']and l['clamped']and not l['free']
  assert l['brake']=='brake' and l['custody']=='deck' and not l['permit'] and not l['rider'] and l['deckFit']
  assert x['stock'][2][1:3]==[rack['stock'][2][1],0]
  assert x['tide']['position']['x']==start['x'] and x['tide']['position']['z']==start['z']
 moves=[x for x in rows if x['lift'] and x['lift']['movingSteps']]
 for before,after in zip(moves,moves[1:]):
  assert 0<=after['lift']['movingSteps']-before['lift']['movingSteps']<=6
 if not ascent:return dict(locks=locks,controls=controls)
 top=next((x for x in rows if x['lift'] and x['lift']['phase']=='landing'),None)
 paired=ascent+([top]if top else [])
 last=paired[-1]
 assert len(set(digest(x['stock'][:2])for x in rows))==1
 assert len(set(digest(x['yard'][:2])for x in rows))==1
 if top:assert top['lift']['movingSteps']==3019
 assert all(v['lift']['y']>u['lift']['y']for u,v in zip(ascent,ascent[1:]))
 release=next((x for x in rows if x['lift'] and x['lift']['side']=='high' and x['lift']['permit']),None)
 if release:
  assert top and top['n']<release['n'] and release['lift']['gate']==release['lift']['pins']==[False,True]
  assert release['lift']['align']==[False,True] and release['lift']['phase']=='dock'
 end=rows[-1];foot=end['dismount']
 result=dict(locks=locks,controls=controls,rack=rack['n'],shaftS=rack['stock'][2][1],
  originalXYZ=start,latestLiftXYZ=last['tide']['position'],travelM=last['lift']['y'],
  firstObservedMotion=ascent[0]['n'],lastObservedMotion=ascent[-1]['n'],movingSamples=len(ascent),
  movingPhysicalSteps=last['lift']['movingSteps'],upperPermit=release['n']if release else None,
  landing=top['n']if top else None,staticOtherFour=True,
  maxBodyMinusDeckDisplacementM=max(abs(x['tide']['position']['y']-start['y']-x['lift']['y'])for x in paired),
  dismount=foot,walkWithLastLiftRider=ranges([x['n']for x in rows if x['phase']=='walk'and x['lift']and x['lift']['rider']]))
 if foot:
  assert foot['id']==HI and foot['capsuleEnabled'] and end['phase']=='walk'
  result['lastFootDeltaM']=math.dist(end['xyz'],foot['xyz'])
  assert result['lastFootDeltaM']<.08
 return result
def completeReturn(r,rows):
 back=r.get('returnTrip')
 if not back:return dict(status='HOLD',reason='Original itinerary incomplete')
 assert back['start']==10884 and rows[1812]['n']==10884
 tags=back['steps'];labels=[v[0] for v in tags]
 sequence='high seated deck ready down low-dock signal main target low out stable'.split()
 assert labels==sequence[:len(tags)]
 assert all(x[1]<=y[1]for x,y in zip(tags,tags[1:]))
 marks={k:rows[n//6-2]for k,n in tags}
 events=r.get('touches',[])[9:]
 planned=[]
 for name in ['board','KeyS','lift','KeyS','main','auto',LO,'KeyS','exit']:
  if name=='KeyS':planned.extend([(k,name,'keyboard')for k in ['keydown','keyup']])
  else:planned.extend([(k,name,'touch')for k in ['pointerdown','pointerup','click']])
 assert [(e[1],e[2],e[4])for e in events]==planned[:len(events)]
 if 'seated'in marks:
  x=marks['seated'];assert x['phase']=='ride' and x['station']==HI and x['lift']['rider']
 if 'ready'in marks:
  x=marks['ready'];l=x['lift']
  assert l['ready']and l['brake']=='brake' and l['side']=='high'and l['rider']and l['deckFit']and x['stock'][2][2]==0
 if 'down'in marks:assert marks['down']['lift']['dy']<0
 if 'low-dock'in marks:
  l=marks['low-dock']['lift']
  assert l['side']=='low' and l['permit']and l['pins'][0] and l['gate'][0]and l['align'][0]
 if 'signal'in marks:
  x=marks['signal'];assert x['rail']['reverse']['observations']==1 and x['points']['real']['locked']=='west'and not x['points']['real']['occupied']
 if 'main'in marks:assert marks['main']['points']['real']['locked']=='main'
 if 'target'in marks:assert marks['target']['rail']['target']==LO and marks['target']['rail']['mode']=='MANUAL'
 if 'low'in marks:assert marks['low']['station']==LO and marks['low']['stock'][2][2]==0
 if back['status']=='CAPTURED':
  assert labels==sequence and len(events)==len(planned) and r['status']=='CAPTURED'
  assert marks['stable']['n']-marks['out']['n']==60
  assert marks['stable']['stock']==marks['out']['stock']
  for k in ['out','stable']:
   x=marks[k];assert x['phase']=='walk'and x['ground']and x['capsule']and not x['busy']and x['canBoard']
   assert x['dismount']['id']==LO and x['dismount']['capsuleEnabled']
   assert math.dist(x['xyz'],x['dismount']['xyz'])<.08
  assert all(x['phase']=='ride'for x in rows if marks['seated']['n']<=x['n']<=marks['low']['n'])
 return dict(back,additionalFrames=len(rows)-1813,additionalSteps=rows[-1]['n']-10884,
  events=events,states={key:state(x)for key,x in marks.items()},final=state(rows[-1]))
def build(checks,arch,root,live=False):
 c,web,parts=setup(checks)
 base,ar,A,prev=archive(arch,checks,web)
 probe,short,probeRaw=inspect(root/'probe','probe',ar)
 r,rows,raw=inspect(root/'full','full',ar,partial=live)
 assert probe['end']<=r['start'] and ar['end']<=probe['start']
 pin=read(root/'full/verified.json')
 assert pin==read(root/'probe/verified.json')
 assert r['mode']=='full' and len(rows)>116
 leg=rows[:1813];n=leg[-1]['n'];original=A[:len(leg)]
 assert [x['tag']for x in leg]==[x['tag'] for x in original]
 prefix=b''.join(raw.splitlines(True)[:len(leg)])
 a,b=metrics(original,web),metrics(leg,web)
 assert a['terrain']==b['terrain']and a['nEnd']==b['nEnd']and a['windowSteps']==b['windowSteps']==b['windowSolves']
 assert leg[23]['controls']['call']and leg[23]['n']==150 and leg[24]['tide']['calling']
 pair=compare(leg,original,prev,web)
 reference=root/'mask-reference.json'
 assert sha(reference.read_bytes())=='cdb4f7ec4559e04c7563f255e6df79551ce92124b6020964f3c5808b72c075c9'
 masked=crosscheck(read(reference),original,leg)
 groups=phases(leg,original,parts)
 # Stop at the latest complete receipt during an in-progress audit.
 common=[x['tag']for x in leg if x['tag'] and x['tag']in r['shots']]
 left=dict(ar,shots={tag:ar['shots'][tag] for tag in common})
 images=web.compare_shots((left,arch/'fullA'),(r,root/'full'))
 same=sum(not v['webGL']['changed'] for v in images.values())
 screens=sum(not v['screen']['changed'] for v in images.values())
 complete='ascent'in r
 status='HOLD'
 if complete:
  assert n==10884 and len(leg)==1813 and len(common)==15
  h=r['ascent']
  assert h['n']==10884 and h['count']==1813 and h['sha256']==sha(prefix)
  assert h['inputs']==ar['touches'] and h['errors']==0 and h['seen']==89
  if not live:assert r['touches'][:9]==h['inputs']
  assert b['windowSteps']==10842 and b['windowFrames']==1807
  assert a['increment']==[31096,9261634,61991]and a['endCounts']==[31100,9278524,61991]
  assert pair['stateDigest'][0]==base['state']
  assert a['noPhotos']==base['windowNoPhoto']and len(set([a['noPhotos']['count'],b['noPhotos']['count']]))==1
  assert [*ar['shots']]==common==h['shots'] and not set(common)-set(r['shots'])
  d={x['n']:x for x in leg}
  assert d[10530]['controls']['board']and d[10530]['station']==HI
  assert d[10704]['phase']=='ride'and d[10704]['controls']['exit']
  assert d[10884]['dismount']['id']==HI and d[10884]['dismount']['capsuleEnabled']
  assert all(x['phase']=='walk'and x['ground']and x['capsule']and x['canBoard']and not x['busy']for x in leg if x['n']>=10740)
  assert leg[-1]['lift']['movingSteps']==3019
  status='PASS' if pair['exactState']and same==15 else 'HOLD'
 elif not live:
  assert r['status']=='HOLD' and n<=10884
  assert r['touches']==ar['touches'][:len(r['touches'])]
  assert len(r['touches'])==sum(x[0]<n for x in ar['touches'])
 assert not live or not r.get('closed')or r.get('count')==len(rows)
 stop='running' if live else 'closed'
 if not live:
  log=(root/'full/full.log').read_text()
  assert 'CLOSED full '+r['status']+' '+str(len(rows))in log
  if 'wall budget reached' in log:stop='wall budget'
  if r['status']=='HOLD'and stop!='wall budget':stop='test interrupted'
 count=len(leg)
 samples={12,42,48,150,156,210,300,318,330,390,450,702,708,846,852,2220,2232,2250,2268,2292,3528,3534,3600,4332,4338,5280,5286,5304,5334,5346,5436,8184,10020,10422,10476,10530,10536,10548,10566,10596,10704,10710,10722,10740,10770,10884,n}
 for group in groups.values():
  for f,t in group['K']['bounds']:samples.update([f,t])
 highlights=[state(x)for x in leg if x['n']in samples]
 proof=dict(source=pin,host=dict(A=host(ar),K=host(r)),route=route(leg),profile=r['env'],browser=r['browser'],checkpoint=r['checkpoint'],fixedSeen=len(ar['fixed'])if not live else None,
  fixedSeenDigest=digest(ar['fixed'])if not live else None,seen=r.get('seen'),startupThreshold=131072,
  probe=dict(clock=clockSummary(probe,short,probeRaw),status=probe['status'],end=probe['end'],elapsedSec=seconds(probe['start'],probe['end']),
    controlledSec=round(probe['controlledMs']/1000,6),closed=probe['closed'],errors=probe['errors']),
  clock=clockSummary(r,rows,raw),end=r.get('end'),elapsedSec=seconds(r['start'],r['end'])if 'end'in r else None,
  closed=r.get('closed',False),stop=stop,allStatus=r['status'],errors=r.get('errors'),
  recoveredAscent=status,routeCaptured=complete,ascentSteps=n,ascentTrace=sha(prefix),ascentElapsedSec=round(r['ascent']['elapsed']/1000,6)if complete else None,
  ascentStartToEndSec=seconds(r['start'],r['ascent']['at'])if complete else None,
  inputs=r.get('touches',[])[:9],storage=storage(rows),mechanical=motion(rows),ascentShaft=shaft(leg),badCopiesRejected=negative(rows),
  outcome=completeReturn(r,rows)if not live else dict(status='RECORDING'))
 reduction=minus(a['increment'],b['increment'])
 fields=dict(origin='Archived unmodified A versus K-only. Same input schedule, matched prefix only. No FPS.',ARecord=base['rawHash'],KRecord=sha(prefix),
   matchedAscent=status,A=a,K=b,reducedBy=reduction,percent=[round(100*m/den,4)if den else None for m,den in zip(reduction,a['increment'])],
   compare=pair,groups=groups,webglEqual=same,screenEqual=screens,shots=images)
 return {'mask.json':masked,'evidence.json':proof,'comparison.json':fields,'milestones.json':highlights,**tables(short,'probe'),**tables(rows,'full')}
def main():
 os.umask(0o077)
 paths=[Path(x).resolve()for x in sys.argv[1:4]]
 live=sys.argv[4]=='--live'
 results=build(*paths,live=live)
 r=results['evidence.json'];c=results['comparison.json']
 print('K',r['clock']['bounds'],r['clock']['solves'],'same state',c['compare']['exactState'],'differences',c['compare']['differentStateRanges'])
 print('ascent',r['recoveredAscent'],'return',r['outcome']['status'],'shots',c['webglEqual'],c['screenEqual'],len(c['shots']))
 print('window',c['A']['increment'],c['K']['increment'],c['percent'],'controls',len(r['badCopiesRejected']))
 if not live:
  dest=Path(sys.argv[4]);dest.mkdir(mode=0o700)
  (dest/'clock').mkdir(mode=0o700)
  for key,value in results.items():
   (dest/key).write_text(value if key.endswith('.csv') else json.dumps(value,ensure_ascii=False,indent=1,allow_nan=False)+'\n')
if __name__=='__main__':main()
