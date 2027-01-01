"""Recompute the cold pair, single real-browser visit and prior route controls. No game, browser or network."""
from pathlib import Path
import sys,subprocess,math,csv,io,gzip,base64,hashlib,json,statistics
if not __debug__:raise SystemExit('enable assertions')
D=Path(__file__).resolve().parent
P=D.parent/'p0-877-before-step-20270101'
emit=sys.argv[1:]==['--emit']
assert emit or len(sys.argv)==1
def sha(x):return hashlib.sha256(x).hexdigest()
def digest(p):return sha(p.read_bytes())
def read(k,d=D):return json.loads((d/k).read_bytes())
def raw(key,d=D):
 a=read('compressed.json',d)[key]
 data=gzip.decompress(base64.b64decode(b''.join((d/k).read_bytes().strip()for k in a['parts']),validate=True))
 assert len(data)==a['bytes']and sha(data)==a['SHA256'],key
 return [json.loads(x)for x in data.splitlines()]if key.endswith('.jsonl')else json.loads(data)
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

def stats(xs):
 assert xs
 return [len(xs),rr(sum(xs)),rr(statistics.median(xs)),rr(sorted(xs)[math.ceil(len(xs)*.95)-1]),rr(max(xs))]
def checkfiles(root):
 for row in (root/'SHA256SUMS').read_text().splitlines():
  h,k=row.split('  ',1);assert Path(k).name==k and digest(root/k)==h,k
if not emit:checkfiles(D)
assert digest(P/'SHA256SUMS')=='9e14171e81850a148dc4953004fc220c00de4d54aef7b627d5656101f02e89b7'
checkfiles(P)
ident=read('integration.json')
src=read('source.json',P)
assert ident['commit']=='0382fda55d12c7e6553f3df0f9ffe63b71154849' and ident['proof']==digest(P/'SHA256SUMS')
assert ident['rolled']==ident['A']['source']==src['oldSource']==src['reverseVerified']
assert ident['applied']==ident['B']['source']==src['source'] and ident['changed']==src['changed']
assert ident['B']['fileList']==digest(P/'files.json') and ident['B']['manifestFile']==digest(P/'manifest.json')
assert ident['A']['web']==src['oldWeb'] and ident['B']['web']==read('launcher.json')['web']
assert ident['A']['profile']!=ident['B']['profile'] and ident['A']['saveBridge']==ident['B']['saveBridge']
assert ident['A']['css']==ident['B']['css'] and ident['A']['lock']==ident['B']['lock']==src['lock']
assert ident['nativeDriver']==digest(D/'cold.mjs') and ident['browserDriver']==digest(D/'smoke.mjs')
for k in ('launcher.json','build.json'):assert digest(P/k)==digest(D/k)
assert all(ident['delta'][k]=={'bytes':(P/k).stat().st_size,'sha256':digest(P/k)}for k in ('ranges.patch','source.py','build.py'))
assert ident['delta']['ranges.patch']['sha256']==src['patchSHA'] and ident['delta']['ranges.patch']['bytes']==10515
for k in 'AB':
 m=ident[k]
 assert [m[x]for x in ('sourceFiles','webFiles','runtimeFiles','identicalArt')]==[877,101,121,70]
 assert m['verify']=='OK 101 '+m['web']and m['wrongDirectionRejected']
assert ident['A']['patchCheck']=='forward'and ident['B']['patchCheck']=='reverse'
runs={k:raw(k+'.json')for k in 'BA'}
a,b=runs['A'],runs['B']
assert all(a[k]==b[k]for k in ('gps','frames','events','actions','adaptive','node','firstExposed'))
assert not a['adaptive'] and b['firstExposed']==7 and a['visits']==0 and 'tree'not in a and b['visits']>0
assert [s[:3]for s in a['solves']]==[s[:3]for s in b['solves']]
assert [f['anim']for f in a['frames']]==['idle','start','run','run','run','brake','brake','idle','idle']
for i,f in enumerate(a['frames']):
 assert f['quality']==2 and f['resolution']==1 and f['size']==[1280,720]
 assert f['bodies']==627 and f['grounded']and f['rail']==[False,True,True,True,False,False]
 assert f['vehicles']==5 and f['lifts']==2 and f['bones']==65 and f['clips']==28 and f['buffers']==[True,True]
 assert f['active']==106 and f['sealed']==7784 and f['steps']==f['restored']==(i+1)*6 and not f['window']['bypass']
 assert f['p']==a['gps'][i*6+5]and not a['events'][i]['guard']['fallbacks']
 assert sum(x[0]for x in f['passes'].values())==f['renderer']['calls']
 assert sum(x[1]for x in f['passes'].values())==f['renderer']['triangles']
assert a['gps'][5][2]-a['gps'][6][2]>.01 and a['gps'][5][2]-a['gps'][-1][2]>1.5
assert a['frames'][-1]['queries']==7158 and a['frames'][-1]['fullIndexes']==11
labels=['birth']+['press-'+str(i)for i in range(1,5)]+['released-'+str(i)for i in range(1,5)]
phases=['enter','steps','presentation','eco','cover','hud','mirror','list','post','exit']
timing=[['run','window','part','unit','n','total','p50','p95','max']]
timeline=[['run','event','wallMs','cpuMs','loading','ready']]
percall=[['run','stage','callbackWall','callbackCPU','fixedWall','fixedCPU','beforeWall','beforeCPU','solveWall','solveCPU','fixedGCoverlapWall','beforeGCoverlapWall','ecoCPU','coverCPU','listCPU']]
stageparts=[['run','window','segment','wallMs','cpuMs']]
report={}
for name,r in runs.items():
 assert r['pin']==dict(observed=ident[name]['web'],main=ident[name]['index'],dom=ident['dom'])
 assert len(r['steps'])==len(r['gps'])==len(r['pres'])==len(r['solves'])==54 and len(r['callbacks'])==9
 assert [c[0]for c in r['callbacks']]==labels and [s[0]for s in r['segments']]==phases*9
 assert [s[0]for s in r['steps']]==[s[0]for s in r['pres']]==[s[1]for s in r['solves']]==[s for s in labels for _ in range(6)]
 assert [s[0]for s in r['solves']]==list(range(1,55))
 for row in r['timeline']:timeline.append([name]+row)
 times=[s[0]for s in r['timeline']]
 expected=['start','arm','taken']+(['treeStart','treeReady']if name=='B'else[])+['preStart']+(['firstTreeUse']if name=='B'else[])+['preDone','armed','bootResolved','firstCallback','birthCallbackReturned','beforeRemove','afterRemove','arm','readyFlag','readyObserved','highConfirmed','press','firstMotion','firstMoveReturned','release','done']
 assert times==expected
 for idx,row in enumerate(r['timeline']):
  assert row[3]==(idx<times.index('afterRemove')) and row[4]==(idx>=times.index('readyFlag'))
  if idx:assert row[1]>=r['timeline'][idx-1][1]
 def at(tag,i=1):return r['timeline'][times.index(tag)][i]
 def span(x,y):return [rr(at(y,i)-at(x,i))for i in (1,2)]
 def overlap(part,lo,hi):
  # Node perf_hooks timestamps are relative to process start, unlike the startup markers.
  hits=[]
  for _,w,_,t in r[part][lo:hi]:
   for g,d,*_ in r['gc']:
    l,h=max(t,g),min(t+w,g+d)
    if h>l:hits.append((l,h))
  v=last=0
  for l,h in sorted(hits):
   v+=max(0,h-max(l,last));last=max(last,h)
  return rr(v)
 for n,cb in enumerate(r['callbacks']):
  sample=[]
  for part in ['steps','pres','solves']:
   vi=3 if part=='solves'else 1
   sample.extend(rr(sum(x[ii]for x in r[part][n*6:n*6+6]))for ii in (vi,vi+1))
  percall.append([name]+cb+sample+[overlap(k,n*6,n*6+6)for k in ('steps','pres')]+[r['segments'][10*n+i][2]for i in (3,4,7)])
 for window,lo,hi in (('birth',0,1),('post',1,9),('press',1,5),('release',5,9),('idleEnd',7,9),('all',0,9)):
  for part in ('pres','solves','steps','callbacks'):
   unit=1 if part=='callbacks'else 6
   for wi,c in enumerate(('wallMs','cpuMs'),3 if part=='solves'else 1):
    vals=[x[wi]for x in r[part][unit*lo:unit*hi]]
    timing.append([name,window,part,c]+stats(vals))
  for si,segment in enumerate(phases):
   stageparts.append([name,window,segment]+[rr(sum(r['segments'][10*n+si][i]for n in range(lo,hi)))for i in (1,2)])
 report[name]=dict(armAtWall=at('arm'),owner=span('arm','armed'),preflight=span('preStart','preDone'),
  tree=r.get('tree'),treeToFirstUse=span('treeReady','firstTreeUse')if name=='B'else None,treeToCallback=span('treeReady','firstCallback')if name=='B'else None,
  gatherCalls=r['visits'],callbackAt=at('firstCallback'),readyAt=at('readyFlag'),armToReady=span('arm','readyFlag'),firstPressAt=at('press'),
  firstMotionAt=at('firstMotion'),inputToMotion=span('press','firstMotion'),inputToCaptured=span('press','firstMoveReturned'),
  peakMiB=rr(r['peakKiB']/1024),rssEndMiB=rr(r['routeMemory']['rss']/1048576),heapUsedEndMiB=rr(r['routeMemory']['heapUsed']/1048576),gcOverlapPostStepsWall=overlap('steps',6,54),
  loadBefore=r['loadBefore'],loadAfter=r['loadAfter'])
out('native.csv',timing)
out('timeline.csv',timeline)
out('callbacks.csv',percall)
out('segments.csv',stageparts)

# The archived Chromium route is one real WebGL program. Its own performance clock and
# the launcher's wall clock are distinct. Never subtract browser timestamps from Node ms.
trace=raw('smoke.jsonl')
def rows(tag):return [x for x in trace if x['tag']==tag]
def one(tag):
 row,=rows(tag)
 return row
lease=read('lease.json')
assert lease['exclusive'] and lease['attempts']==1 and lease['started'] and lease['exit']==0
assert lease['candidate']==ident['B']['web'] and lease['driver']==ident['browserDriver'] and lease['build']==digest(D/'launcher.json')
assert not rows('hold')and not rows('closeIssue')and trace[-1]['tag']=='closed'
assert one('boot')['empty']and one('boot')['opening']==1 and one('opened')['entry'] and one('opened')['fresh']
for k in ('source','web','launcher','profile'):assert one('boot')[k]==ident['B'][k]
assert one('boot')['main']==ident['B']['index']
assert one('config')['loadedScript']=='./'+read('launcher.json')['index']and 'SwiftShader'in one('config')['renderer']
assert one('closed')['closed']and one('closed')['disconnected']and one('closed')['onlyExpected']and one('closed')['freshPath']
assert not any(one('closed')[k]for k in ('nav','download','filePicker','observerFailure','exportsMade','loadedErrors'))
end=one('complete')
assert end['errors']==0 and end['high'] and end['trusted']and end['logBook']=={'v':2,'notes':0}
frames=rows('frame');events=rows('input')
assert len(frames)==end['frames']==16 and len(events)==end['events']==12
assert all(r['trusted'] and r['hit'] for r in events)
assert [(r['event'],r['control'])for r in events]==[('keydown','KeyW'),('keyup','KeyW'),('keydown','KeyM'),('keyup','KeyM')]+[(k,t)for t in ('L-1','windstars.base.strata.crystal')for k in ('pointerdown','pointerup','click')]+[('keydown','KeyW'),('keyup','KeyW')]
assert all(x['device']=='touch'for x in events[4:10])and len(rows('keyupSent'))==2
assert [r['n']for r in frames]==[48,54,60,66,72,78,84,90,90,91,97,103,109,115,121,127]
assert [f['n']for f in frames if f['open']]==[90]
assert len(rows('target'))==2 and all(not t['disabled']for t in rows('target')) and '辉晶洞窟'in rows('target')[1]['label']
table=[['step','browserMs','region','mapOpen','x','y','z','ground','animation','draws','triangles','colliders','active','queries','indexes','restored']]
for f in frames:
 assert f['ready'] and f['ground']and f['health']=='100%'and f['capsule']=='true' and f['webgl']and f['quality']==2 and not f['adaptive']
 assert f['viewport']==[844,390,844,390,1]and f['actor']==[65,28]and f['bodies']==627 and f['guard']==[7784,5,2]
 assert f['buffers']==[True,True]and f['solver']==[f['n'],f['n'],0]and not f['unsafe']and f['closeBoth']
 assert not f['busy']and min(f['drawn'])>0 and f['level'].startswith('L0'if f['n']<91 else 'L-1')
 table.append([f['n'],rr(f['time']),f['level'].split()[0],int(f['open']),*map(rr,f['p']),int(f['ground']),f['anim'],*f['drawn'],f['colliders'],f['active'],f['queries'],f['full'],f['solver'][1]])
out('browser.csv',table)
def xz(p,q):return math.hypot(p[0]-q[0],p[2]-q[2])
assert xz(frames[0]['p'],[0,0,115])<.15 and math.dist(frames[9]['p'],[-144,-9.688,-90])<.32
assert one('arrival')['first']==91 and one('arrival')['n']==97
nav,=[x for x in rows('diag')if x.get('diag')=='navigation']
longs=[x for x in rows('diag')if x.get('diag')=='longtask'and x['start']<nav['readyBound']]
loafs=[x for x in rows('diag')if x.get('diag')=='long-animation-frame'and x['start']<nav['readyBound']]
assert nav['ready']and 0<nav['readyBound']<frames[0]['time']<events[0]['time']
slow=max(longs,key=lambda x:x['elapsed'])
longframe=max(loafs,key=lambda x:x['elapsed'])
assert slow['start']>=longframe['start'] and slow['start']<longframe['start']+longframe['elapsed']
def subset(r):return {k:rr(r[k])for k in ('start','elapsed','blocking','render','paint','presented')if k in r}
movements=[]
assert [w['region']for w in rows('walk')]==['L0','L-1']
for w,e,u in zip(rows('walk'),[events[0],events[10]],[events[1],events[11]]):
 before=next(f for f in frames if f['n']==e['n'])
 after=next(f for f in frames if f['time']>=e['time']and xz(before['p'],f['p'])>.1)
 within=[f for f in frames if e['n']<=f['n']<=w['to']]
 assert before['time']<=e['time']<after['time']and after['anim']=='start'and after['p'][2]<before['p'][2]-.1
 assert [f['anim']for f in within]==['idle','start','run','brake','brake','idle']
 assert u['time']>=after['time'] and w['distance']>.7 and abs(w['distance']-xz(w['first'],w['last']))<1e-8
 movements.append(dict(layer=w['region'],sampleStart=w['from'],keyStep=e['n'],keyMs=rr(e['time']),firstMovedStep=after['n'],firstMovedMs=rr(after['time']),
  delayToFirstSampleMs=rr(after['time']-e['time']),releaseStep=u['n'],end=w['to'],distanceFromSampleM=round(w['distance'],6),distanceFromKeyStepM=round(xz(before['p'],w['last']),6)))
browser=dict(fresh=True,leaseS=lease['elapsedS'],version=one('opened')['browser'],renderer=one('config')['renderer'],seen=one('opened')['seen'],
 navigationToReadyObservedMs=rr(nav['readyBound']),hostGotoToReadyMs=one('readyObserved')['ms']-one('goto')['ms'],firstCheckedMs=rr(frames[0]['time']),
 longestTaskBeforeReady=subset(slow),overlappingAnimationFrame=subset(longframe),movements=movements,landingClickMs=rr(events[9]['time']),
 landingSeenMs=rr(frames[9]['time']),tapToGroundSampleMs=rr(frames[9]['time']-events[9]['time']),frames=len(frames),trusted=len(events),lastSolver=frames[-1]['solver'])
# Reuse stock WebGL observations, including the old harness stop at n=54. Match
# step numbers and comparable fields. Do not compare speed between separate visits.
J=D.parent/'p0-877-journal-straight-20270101'
stockReceipt=[]
for saved,h,steps in [('boot-only.jsonl','bcd9cc6d71c457ef7f5148101f64873a3dbf235f312d9d0862a9eb182e67aac1',[54]),
                      ('dock.jsonl.gz.b64','32524c334eb72748ebc3a981ffa4d6f0c8c7ac808e96b4c995dd42a39fa13674',[48,54])]:
 data=(J/saved).read_bytes()
 assert sha(data)==h
 if saved.endswith('.b64'):data=gzip.decompress(base64.b64decode(data))
 reference=[json.loads(line)for line in data.splitlines()]
 opened=next(r for r in reference if r['tag']=='opened')
 boot=next(r for r in reference if r['tag']=='boot')
 cfg=next(r for r in reference if r['tag']=='config')
 assert all(boot[k]==ident['A'][k]for k in ('web','source','launcher','profile'))
 assert cfg['renderer']==one('config')['renderer']and cfg['screen']==one('config')['screen']and opened['browser']==one('opened')['browser']
 assert reference[-1]['tag']=='closed'and reference[-1]['disconnected']
 if saved.startswith('boot'):
  assert any(r['tag']=='hold'for r in reference)and not any(r['tag']=='input'for r in reference)
 else:assert any(r['tag']=='complete'for r in reference)
 for step in steps:
  f=next(r for r in reference if r['tag']=='frame'and r['n']==step and not r['open'])
  k=next(r for r in frames if r['n']==step and not r['open'])
  assert set(k)-set(f)=={'full','checks','masked','plans','queries'}and not set(f)-set(k)
  values={key:f[key]for key in f if key not in ('ms','time','tag','n')}
  assert len(values)==28 and values=={key:k[key]for key in values}
  stockReceipt.append(dict(file=saved,step=step,fields=len(values),valueHash=sign(values),drawn=k['drawn'],oldOpenedMs=opened['ms'],newOpenedMs=one('opened')['ms']))
out('same-step.json',dict(excluded=['n','ms','time','tag'],matched=sorted(values),rows=stockReceipt))
# Historical station runs share actions and trajectory, not a concurrent timing environment.
catalog=read('compressed.json',P)
old=raw('station-a-station.json',P);new=raw('station-b-station.json',P)
A,B=ident['A']['web'],ident['B']['web']

stationFields=['restored','beforeCopy','afterCopy','initialSnap','probes','assetSet','slotHash','high','start','end','vehicle','sameHandles','guards','recovery','events','waits','inputs','inputSha','frames','frameSha','steps','missing','saveUnchanged','final']
assert all(old[x]==new[x]for x in stationFields)and not old['candidate']and new['candidate']
assert catalog['station-a-station.json']['SHA256']=='d64fc7d32b313a288a8bb5e9354b34d7b8be63ea71df211e38438763d5fc5aa3'
assert new['saveUnchanged']and new['guards']==[5,2,[True,True]]and new['frames']==271 and new['inputs']==118 and new['end']==new['final']['restored']==1287 and not new['final']['bypass']
assert [r[0]for r in new['events']]==['pre-call','passenger','deploy','plate','aisle','bench','sit','seated','stand','exit','platform','retract','off']
assert new['events'][-1][9:12]==[0,'brake',False]and new['events'][7][8]=='seated'
assert (old['pin']['observed'],new['pin']['observed'])==(A,B)

assert [new['events'][i][1]for i in (0,2,8)]==[84,780,1053]
history=[['source','window','startExclusive','endInclusive','unit','callbacks','total','p50','p95','max']]
for mode,r in [('historical-A',old),('historical-B',new)]:
 assert len(r['calls'])==len(r['steps'])==271
 for phase,mn,mx in [('start',0,84),('wait',84,780),('board',780,1053),('off',1053,1287),('afterCall',84,1287),('all',0,1287)]:
  for j,unit in enumerate(('cpuMs','wallMs')):
   data=[c[j]/1000 for s,c in zip(r['steps'],r['calls'])if mn<s[0]<=mx]
   history.append([mode,phase,mn,mx,unit]+stats(data))
out('station-history.csv',history)
g=read('boundaries.json',P);faces=read('faces.json',P)
assert len(g['fail'])==1 and g['fail'][0][0]=='geometry'and len(faces['strictOutside'])==7 and faces['falseNegative']==0
assert g['runs']==['requests','planner','cold','late','leave','epoch']and g['interlock']and not g['errors'] and not g['complete']
priorRoutes=[raw(k+'.json',P)for k in ('A1','B','A2')]
for priorRun in priorRoutes:
 assert g['history']==priorRun['events'][-1]['state']
 assert len(priorRun['steps'])==108 and len(priorRun['solves'])==110 and priorRun['gps'][:6]==a['gps'][:6]
 assert priorRun['frames'][0]==a['frames'][0]
assert g['requests']['requests']==5191 and g['requests']['counts']=={'scan':[1913,1008151,1650,1650],'lookup':[2026,1067702,782,782],'protect':[1252,659804,2455,2455]}
assert g['cold']['step']==[110,110]and g['cold']['active']==[201,659]and g['cold']['pointHits']>0
assert g['late']['sensor']and [s[0]for s in g['late']['hits']]==['late','support']*4
assert g['leave']['returned'] and g['leave']['live'][-1]==[212,106,553,False]and g['leave']['after']==564
assert g['epoch']==dict(before=564,after=7784,enabled=7784,step=[212,212],reason='geometry-epoch',epoch=[1,2])
assert faces['points']==15568 and faces['invalid']==5 and faces['links']==37160
assert faces['originalPadded']==faces['exactDistance']==faces['faces']==1581
# Adjacent, not pooled. Startup covers the full import through the host waiting for ready.
# The older A/B/A had no instrumentation around the tree itself.
compare=[['series','run','order','startupWall','startupCPU','callbackWall','callbackCPU','stepsWall','stepsCPU','beforeWall','beforeCPU','treeWall','treeCPU']]
for series,keys in [('prior-route',['A1','B','A2']),('prior-birth',['birth-B1','birth-A','birth-B2']),('this-pair',['B','A'])]:
 for pos,key in enumerate(keys,1):
  r=runs[key]if series=='this-pair'else raw(key+'.json',P)
  assert r['gps'][:6]==a['gps'][:6] and r['frames'][0]==a['frames'][0]
  assert r['pin']['observed']==ident['B'if 'B'in key else 'A']['web']
  compare.append([series,key,pos,*r['startup'],*r['callbacks'][0][1:3],*[rr(sum(x[i]for x in r[p][:6]))for p in ('steps','pres')for i in (1,2)],*r.get('tree',['',''])])
out('first-comparison.csv',compare)
out('summary.json',dict(parent=ident['commit'],order='B,A',nativeIntervals='[wall_ms,thread_cpu_ms]',native=report,trajectorySha=sign(a['gps']),framesSha=sign(a['frames']),eventsSha=sign(a['events']),browser=browser))
print('OK: both pinned 877 builds, 54 matching steps, 9 matching scenes, 1 clean WebGL route, 16 samples and 12 trusted events. No device FPS claim.')
