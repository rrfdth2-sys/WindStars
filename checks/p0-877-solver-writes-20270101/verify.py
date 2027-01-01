"""Offline verification from the published raw samples, no engine, network or save data."""
from pathlib import Path
import base64,gzip,hashlib,json,math,csv,io,sys
if not __debug__:raise SystemExit('Use Python without -O')
D=Path(__file__).resolve().parent
def sha(v):return hashlib.sha256(v).hexdigest()
def get(n):return json.loads((D/n).read_bytes())
def unpack(k):
 b=gzip.decompress(base64.b64decode((D/(k+'.gz.b64')).read_bytes()))
 assert get('compressed.json')[k]==dict(bytes=len(b),SHA256=sha(b))
 return json.loads(b)
def publish(k,b):
 f=D/k
 if f.exists():assert f.read_bytes()==b,k
 else:
  assert sys.argv[1:]==['--generate'],k
  with f.open('xb') as out:out.write(b)
def clean(v):return [{k:w for k,w in row.items()if k not in ('window','restored')}for row in v['frames']]
def writeCSV(name,rows):
 ioBuf=io.StringIO()
 w=csv.DictWriter(ioBuf,fieldnames=list(rows[0]),lineterminator='\n')
 w.writeheader();w.writerows(rows)
 publish(name,ioBuf.getvalue().encode())
def pretty(v):return (json.dumps(v,indent=1,ensure_ascii=False)+'\n').encode()
def q(a,x):return sorted(a)[math.ceil(len(a)*x)-1]
def rounded(x):return round(x,3)
def stat(a):
 return dict(zip(['sum','mean','p50','p95','max'],map(rounded,[sum(a),sum(a)/len(a),q(a,.5),q(a,.95),max(a)])))
def percent(a,b):return round(100*(b/a-1),2)
def index(s):return sha(json.dumps(s,ensure_ascii=False,separators=(',',':')).encode())
base='b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1'
trial='2b0021b92bda3ea1715c5f59b357050f4ebd6e3292d54046741d68c6daffaaae'
src=get('source.json');build=get('build.json');launcher=get('launcher.json');files=get('files.json')
assert src['oldWeb']==base and src['oldSource']==src['reverseVerified']=='c0fb5bfd4628709bbc3461ce0abe12157bc0927561c21bfab7c96801d4a0831d'
assert src['source']==build['source']==launcher['source']=='de4b32175bb753274169d1abe6ea8b83c61257fb4e49041c85fb017d37c657aa'
assert set(src['changed'])=={'src/world/solver-regions.ts','src/world/sealed-cells.ts','tools/m04-69.mjs'}
assert src['patchSHA']==sha((D/'retain.patch').read_bytes())and src['duplicateRefused'] and src['unchanged']==874
assert index(get('manifest.json'))==trial==build['manifest']==launcher['web']
assert [build[k] for k in ('sourceFiles','pins','effective','storage','rejected','entries','identicalAssets','typecheck','chunks','reachable','flagsAdded')]==[877,104,57,30,6,101,70,True,29,29,[]]
assert len(files)==121 and sha((D/'files.json').read_bytes())=='4e8b03e1daf0c3a0e2b08681d635ddeb4d4a96b3c72ed608601b08dd35d33ae1'
assert all(files['web/'+x['name']]==x['sha256'] for x in get('manifest.json'))
delta=get('web-diff.json')
assert delta['same']==82 and len(delta['references'])==17 and delta['codeChanges']==['assets/p0-owner53.js','assets/sealed-cells.js']
rb=[json.loads(row)for row in (D/'rollback.jsonl').read_text().splitlines()]
assert [(z['input'],z['output'])for z in rb]==[(src['oldSource'],src['source']),(src['source'],src['oldSource'])]
assert all(z['files']==877 and z['otherIdentical']==874 and z['delta']==src['patchSHA'] and z['duplicateRefused'] for z in rb)
bind=get('binding.json')
assert bind['version']=='0.17.3' and bind['hash']==get('edge.json')['library']
assert [[int(i) for i in v[1:]]for v in bind['rows']]==[[1,1,1,1,1],[0,1,0,1,1],[0,0,0,0,0],[1,0,0,0,0],[1,1,1,1,1]]
static=get('static.json')
assert [s['matching'] for s in static]==[True,True]
for s in static:
 x,y=s['rows'];assert x['body']==y['body'] and x['workHash']==y['workHash'] and y['lastPairs']>x['lastPairs']
g=get('guards.json');u=get('edge.json')
assert g['first']['held']==g['first']['off']==6140 and g['cold']['observed'] and g['cold']['hits']==[[g['cold']['id']]]*4
assert g['cold']['after']==0 and g['direct']['remaining']==6138
assert g['borrowed']==dict(borrowedWasMasked=True,publicRead=True,seenDuring=False,after=True,held=0,returns=1)
assert g['full']['allOn']and g['full']['count']==g['initial']['visible']
assert [x[0]for x in g['late']['lateHits']]==['late','support']*4
assert g['late']['sensorSeen'] and g['late']['locks'] and g['publicEdit']['disableHeld']
assert g['wide']['before']>0 and not g['wide']['after']and g['wide']['locks']
assert g['unknown']['forge']==[7784,7784]and g['unknown']['why']=='projectPoint'and g['unknown']['allOn']and g['unknown']['locks']
assert not g['unknown']['armed']and not g['unknown']['after']
assert u['source']==src['changed']['src/world/solver-regions.ts']['new']and u['unmovedExtraWrites']==0 and u['unchangedTreeHasDisabled']
assert u['readOverhang'][:2]==[0,1]and u['swept'][:2]==[1,0]and u['velocity'][:2]==[1,1]and u['negative'][2]
assert u['prop']['valid']and u['prop']['contact']and .25<u['prop']['y']<.35
assert u['actualWrites']['on']==u['finished']['on']==u['actualWrites']['off']==u['finished']['off']
assert all(all(u[k])for k in ('invalid','disallowed','failedWrite','failedSolve','failedRead'))
assert u['finished']['failed']==2 and not u['finished']['held']and not u['finished']['armed']
cold={k:get('walk-'+k+'.json')for k in ['A1','B','A2','B2']}
warm={k:unpack('warm-'+k+'.json') for k in ['A1','B']}
order=get('order.json')
assert len(order['order'])==49 and all(z[1:]==(['B','A1'] if i%2 else ['A1','B'])for i,z in enumerate(order['order']))
assert order['source']==sha((D/'travel.mjs').read_bytes().split(b" await frame('meadow-idle','meadow',true)")[0]+(D/'warm-end.mjs').read_bytes().split(b'`')[1])
assert order['stateHash']=='73a50ed25645a310e43aa0babab26d9a8cc2d54b6054a05600898d06dc887de6'
def compare(rows,warmMode):
 first=rows['A1']
 for tag,obj in rows.items():
  b=tag.startswith('B')
  assert obj['pin']['observed']==(trial if b else base) and obj['plan']==obj['pin']['main']
  assert obj['mode']==('B'if b else tag)
  assert obj['actions']==first['actions']and clean(obj)==clean(first)
  assert len(obj['steps'])==len(obj['frames'])*6==(306 if warmMode else 108)
  assert len(obj['solves'])==(307 if warmMode else 110)
  assert [v[:3]for v in obj['solves']]==[v[:3]for v in first['solves']]
  assert [f['stage']for f in obj['frames']]==[v[0]for v in obj['callbacks']]
  for f in obj['frames']:
   assert f['quality']==2 and f['size']==[1280,720] and f['resolution']==1 and f['vehicles']==5 and f['lifts']==2
   assert f['buffers']==[True,True]and f['rail']==[False,True,True,True,False,False] and f['bones']==65 and f['clips']==28
   assert f['grounded']and {'main','shadow','grade'}<=set(f['passes'])<={'main','shadow','mirror','grade'}
   r=f['window'];assert r['steps']==f['steps'] and not r['bypass']
   if b:assert r['armed'] and r['off']-r['on']==r['held'] and not r['borrow'] and not r['failed'] and r['steps']==r['closed']
   else:assert r['steps']==r['restored']
  if not warmMode:
   assert obj['evidence']==first['evidence']and obj['boundaries']==first['boundaries']
   assert obj['evidence']['instances']==2313 and obj['evidence']['noWrites']
   assert obj['frames'][-1]['queries']==14413 and obj['frames'][-1]['fullIndexes']==24
   if b:
    assert obj['beforeCheck']['off']==118595 and obj['beforeCheck']['on']==112455
    assert obj['fullCheck']['off']==obj['fullCheck']['on']==118595 and not obj['fullCheck']['held']
    assert obj['beforeCheck']['retained']==91 and obj['beforeCheck']['fullBuild']==24
   assert 2*sum(z[2]for z in obj['solves'])==1351088
compare(cold,False);compare(warm,True)
stationA=unpack('station-prior.json');stationB=get('station.json');count=get('station-write.json')
assert get('compressed.json')['station-prior.json']['SHA256']=='3ffa15f2894f71ed74154ec26a49dd1f5aa811cfecccfa053a97198e672962ad'
assert stationA['pin']['observed']==base and stationB['pin']['observed']==trial
assert all(stationA[k]==stationB[k]for k in stationA if k not in ['boot','calls','startLoad','endLoad','hooked','pin','duration','peakKiB','final'])
assert len(count)==len(stationB['steps'])==260 and stationB['inputs']==118 and stationB['end']==1221 and stationB['saveUnchanged']
assert all(x[0]==y[0] and x[1]==6143 and x[3]-x[4]==x[2] and x[6]==0 for x,y in zip(count,stationB['steps']))
assert stationB['steps'][-1][15:]==[163609,91]
assert stationB['final']['closed']==1221 and not stationB['final']['bypass'] and not stationB['final']['failed']
assert stationA['final']['peak']==stationA['final']['masked']==stationB['final']['masked']==6143
assert stationA['final']['activated']==stationB['final']['activated']
report=[];memory=[];board=[]
def mark(name,tag,zone,kind,rows):
 assert rows
 for metric,i in [('cpu',-1),('wall',-2)]:
  v=[row[i] for row in rows]
  report.append(dict(series=name,arm=tag,scope=zone,part=kind,clock=metric,n=len(v),**stat(v)))
for kind,runs in [('cold',cold),('paired',warm)]:
 for key,obj in runs.items():
  b=key.startswith('B')
  areas=['meadow','cave']if kind=='cold' else ['surface','underground']
  def inZone(k,j):
   return k.startswith(j+'-') and not k.endswith(('-arrival','-travel')) and '-prime-' not in k
  for area in [*areas,'common','all']:
   def use(name):return area=='all' or (any(inZone(name,z)for z in areas) if area=='common' else inZone(name,area))
   for part in ['steps','solves','callbacks']:
    entries=[row for row in obj[part] if use(row[int(part=='solves')])]
    mark(kind,key,area,part,entries)
  a=obj['routeMemory'];m=obj['frames'][-1]['window']
  countA=2*sum(v[2]for v in obj['solves'])
  total=m['off']+m['on'] if b else countA
  held=m['held']if b else 0
  memory.append(dict(series=kind,arm=key,bootCPU=obj['startup'][1],bootWall=obj['startup'][0],
   load1mBefore=obj['loadBefore'][0],load1mAfter=obj['loadAfter'][0],
   rssMiB=rounded(a['rss']/2**20),peakMiB=rounded(obj['peakKiB']/1024),heapUsedMiB=rounded(a['heapUsed']/2**20),
   externalMiB=rounded(a['external']/2**20),steps=m['steps'],queries=obj['frames'][-1]['queries'],
   fullIndexes=obj['frames'][-1]['fullIndexes'],maskWrites=total,endHeld=held,balancedCost=held+total,reference=countA,
   balancedPct=percent(countA,held+total),borrow=m.get('borrow',0)))
for key,t in [('A-prior',stationA),('B',stationB)]:
 mark('station',key,'all','callbacks',[[z[1]/1000,z[0]/1000]for z in t['calls']])
 countA=2*6143*1221
 full=t['final']
 actual=countA if key=='A-prior' else full['on']+full['off']
 held=full.get('held',0)
 board.append(dict(arm=key,routeCpuMs=t['duration'][0]/1000,routeWallMs=t['duration'][1]/1000,peakMiB=rounded(t['peakKiB']/1024),
  query=t['steps'][-1][15],indexes=t['steps'][-1][16],steps=t['end'],input=t['inputs'],recallM=t['events'][1][14],wins=full.get('retained',0),
  maskWrites=actual,endHeld=held,balancedCost=actual+held,balancedPct=percent(countA,actual+held)))
writeCSV('metrics.csv',report);writeCSV('windows.csv',memory);writeCSV('station.csv',board)
rows=[];pairs=[]
for i,(a,b) in enumerate(zip(warm['A1']['frames'],warm['B']['frames'])):
 label=a['stage']
 if label.startswith(('surface-','underground-'))and'-prime-'not in label:
  _,first,other=next(e for e in order['order']if e[0]==label)
  row=dict(label=label,first=first,n=a['steps'],queries=a['queries']-warm['A1']['frames'][i-1]['queries'],
    builds=a['fullIndexes']-warm['A1']['frames'][i-1]['fullIndexes'])
  for idx in [-1,-2]:
   for typ in ['steps','solves','callbacks']:
    for arm,src in warm.items():
     rows=[v for v in src[typ] if v[int(typ=='solves')]==label]
     assert len(rows)==(1 if typ=='callbacks' else 6)
     row[('CPU' if idx==-1 else 'Wall')+'_'+typ+'_'+arm]=rounded(sum(x[idx]for x in rows))
  prior=warm['B']['frames'][i-1]['window'];current=b['window']
  row.update(writesA=a['masked']*12,writesB=current['off']+current['on']-prior['off']-prior['on'])
  pairs.append(row)
writeCSV('paired.csv',pairs)
assert len(pairs)==32
def compareMetric(series,group,part,clock='cpu'):
 entries=[m for m in report if m['series']==series and m['scope']==group and m['part']==part and m['clock']==clock]
 a=[v for v in entries if v['arm'].startswith('A')];b=[v for v in entries if v['arm'].startswith('B')]
 assert a and b
 return dict(series=series,scope=group,part=part,clock=clock,arms=[v['arm']for v in entries],N=entries[0]['n'],means=[v['mean']for v in entries],
    p50=[v['p50']for v in entries],p95=[v['p95']for v in entries],worst=[v['max']for v in entries],
    meanPct=percent(sum(v['sum']for v in a)/len(a),sum(v['sum']for v in b)/len(b)),
    firstBvsBracketPct=percent(sum(v['sum']for v in a)/len(a),b[0]['sum']))
summary=[compareMetric(name,z,part,clock)for name,zs in [('cold',['meadow','cave','common','all']),('paired',['surface','underground','common','all'])]
 for z in zs for part in ('steps','solves','callbacks') for clock in ['cpu','wall']]
summary+= [compareMetric('station','all','callbacks',k)for k in ['cpu','wall']]
def pairResult(segment):
 return dict(n=len(segment),stepCpuLower=sum(r['CPU_steps_B']<r['CPU_steps_A1']for r in segment),
  callbackCpuLower=sum(r['CPU_callbacks_B']<r['CPU_callbacks_A1']for r in segment),
  stepCpuPct=percent(sum(r['CPU_steps_A1']for r in segment),sum(r['CPU_steps_B']for r in segment)),
  callbackCpuPct=percent(sum(r['CPU_callbacks_A1']for r in segment),sum(r['CPU_callbacks_B']for r in segment)),
  callbackWallPct=percent(sum(r['Wall_callbacks_A1']for r in segment),sum(r['Wall_callbacks_B']for r in segment)))
obj={'percent':'(B/A-1)*100. Cold means average both runs per arm and separately report first B vs A1/A2. P50 and P95 nearest rank. All times in ms.',
 'series':summary,'pairing':{k:pairResult([r for r in pairs if k=='all'or k==r['first']or r['label'].startswith(k)])for k in ['all','surface','underground','A1','B']}}
publish('summary.json',(json.dumps(obj,separators=(',',':'))+'\n').encode())
print('PASS input hashes, identical source resources, measured controllers, gates, transport, raw counters, timing summaries. No claim of stable net benefit.')
