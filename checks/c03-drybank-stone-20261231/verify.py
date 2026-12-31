"""Replay the captured assertions with the standard library. The expected release decision is HOLD."""
from pathlib import Path
import base64,gzip,json,hashlib,math
assert __debug__
root=Path(__file__).resolve().parent
def read(k):return(root/k).read_bytes()
def load(k):return json.loads(read(k+'.json'))
def sha(b):return hashlib.sha256(b).hexdigest()
def decode(k):return gzip.decompress(base64.b64decode(read(k+'.jsonl.gz.b64').strip(),validate=True))
def records(b):return list(map(json.loads,b.splitlines()))
def flat(p,q):return round(math.dist(p[::2],q[::2]),6)
build=load('build');scope=load('scope');g=load('contact');support=load('support');obs=load('observers')
assert build['base']==g['source']=='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
assert build['source']=='7f0360c2a9fc664b68b43b17af3061f2fa68053e56996b8fb0ffb287be477025'
assert build['webA']==g['web']=='574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee'
assert build['webC']=='e1476c214767ffcddbd514f279e1adb22c281c8020565d9191bd2da63bb5cc6c'
assert build['COnly']==scope['scope']==['src/cartography/props.ts'] and build['dryBankOnly']==scope['dryBank']==['src/perf-travel.ts']
assert sha(read('surface.patch'))==build['patch']=='e8392e8cf6d3f48a67e86de68680ab6a177d5987286eba3a2eb104cc8bae3474'
assert build['typecheck'] and build['unchangedInputs']and build['rollbackExact']and build['reapplyExact']and build['duplicateRejected']
assert build['sourceFiles']==876 and scope['intactVsDryBank']==875 and scope['intactVsCloud']==874
assert scope['dryBankAdded']==scope['dryBankRemoved']==2
assert build['entries']==101 and scope['allPublicIdentical']==build['identicalAssets']==70 and build['storage']==30 and build['rejected']==6
assert build['liora']==g['skin']and build['scenery']==g['scenery'] and .56<g['overreach']<.561
assert g['count']==522 and g['vertices']==531 and g['edgesTwice']==783
lease=load('lease')
assert lease['code']==0 and lease['exclusive']and lease['started']and lease['released']and lease['attempts']==1
assert [(s['arm'],s['code'])for s in lease['sessions']]==[('A',0),('C',0)]
assert lease['driver']==sha(read('touch.mjs'))
md=load('native');inputs={};streams={};nr={};wr={};webgestures={};starts=[]
def extract(meta,data,arm,count):
 assert sha(data)==meta['hash'] and meta['dt']==1/60 and meta['fixed']==meta['frames']==count
 assert meta['quality']==2 and not meta['adaptive']and meta['resolution']==1 and not meta['errors']
 m=meta['stock']
 assert m['source']==obs[arm]['source']==build['base'if arm=='A'else'source']
 assert m['manifest']==obs[arm]['raw']==build['web'+arm]and m['qa']==obs[arm]['observed']
 assert m['bones']==65 and len(set(m['clips']))==28 and m['vehicles']==5 and m['lifts']==2
 rows=records(data)
 f=[dict(zip(meta['columns'],v[1:],strict=True))for v in rows if v[0]=='frame']
 assert [r['step']for r in f]==list(range(1,count+1))
 for r in f:
  assert r['buffers']==1 and r['hp']==100 and not r['mounted']and not r['busy']and r['enabled']and r['active']==106
  assert r['registered']in [19630,19636]and r['sword']==1 and not r['support']
  assert all(math.isfinite(r[n])for n in ('x','y','z','vx','vy','vz'))
 assert f[-1]['queue']==''and f[-1]['hold']<0 and f[-1]['grounded']and f[-1]['anim']=='idle'
 return rows,{r['step']:r for r in f},[r[1:7]for r in rows if r[0]=='event']
def pos(r):return [r[k]for k in 'xyz']
for a in 'AC':
 data=decode('native-'+a)
 rows,f,ev=extract(md[a],data,a,260)
 streams[a]=f;inputs[a]=ev
 assert len(ev)==24 and ev[0][:3]==[12,'pointerdown','stick']and ev[1][2]=='run'and ev[2][:3]==[30,'pointerdown','jump']
 assert [(r[0],r[2])for r in ev if r[1]=='pointerdown']==[(12,'stick'),(12,'run'),(30,'jump'),(164,'world'),(194,'stick'),(207,'attack')]
 terms=[r for r in rows if r[0]=='terminal']
 (_,pre,post,rays,vertical),=terms
 assert pre['queries']==f[260]['queryTotal']and dict(pre,queries=pre['queries']+30)==post
 assert pre['step']==260 and not pre['fallback']and pre['buffers']==[True,True]and pre['active']==106
 arm=g['arms'][a]
 assert arm['hash']==sha(data)and arm['frames']==260 and arm['minClearanceCap10cm']>.0119
 assert len(rays)==len(arm['rays'])==8 and len(vertical)==len(arm['vertical'])==7
 assert all(x[1:3]==y[3:5]for x,y in zip(arm['rays'],rays))
 assert all(x[:4]==y[:4]and x[4]==y[4][1]for x,y in zip(arm['vertical'],vertical))
 assert arm['views']==sum(1 for r in rows if r[0]=='view')and not arm['eyeOccluded']and not arm['heroLayerOff']
 assert -86<arm['cameraYawDeg'][1]<-85 and arm['cameraYawDeg'][0]==0
 assert [f[t]['anim']for t in (22,204,210,238,260)]==['sprint','walk','slash1','idle','idle']
 assert all(f[t]['grounded']for t in range(arm['firstPlant'],261))
 assert f[arm['firstPlant']]['anim']=='land'
 changes=[[i,r['anim'],r['pose']]for i,r in f.items()if i==1 or (r['anim'],r['pose'])!=(f[i-1]['anim'],f[i-1]['pose'])]
 nr[a]=dict(fixed=260,registered=sorted({v['registered']for v in f.values()}),active=106,queriesBeforeProbes=pre['queries'],
  walkDuringInputXZ=flat(pos(f[194]),pos(f[207])),events=len(ev),transitions=changes,
  cameraReadings=arm['views'],terminalQueries=30,bladeTopSeatCount=sum(k[3]!=None for k in arm['vertical'][:5]))
assert inputs['A']==inputs['C'] and md['A']['assetList']==md['C']['assetList']
A,C=streams['A'],streams['C']
assert A[23]['anim']=='climb'and A[30]['anim']=='air'and A[31]['anim']=='glide'
assert all(C[t]['grounded']for t in range(12,31))and C[31]['pose']=='jump' and not C[31]['grounded']
assert not any(r['pose']in ('mantle','glide','climb')for r in C.values())
assert 0<nr['C']['walkDuringInputXZ']<nr['A']['walkDuringInputXZ']
assert nr['C']['bladeTopSeatCount']==3 and nr['A']['bladeTopSeatCount']==5
assert [v[0]for v in g['arms']['C']['rays']if abs(v[4])>.00002]==[1]
assert [v[0]for v in g['arms']['C']['rays']if v[2]==0]==[1,2]
assert all(abs(v[2]-v[5])<.00002 for v in g['arms']['C']['vertical'][:5])
assert [x[4] for x in g['arms']['C']['vertical'][:5]if x[3]==None]==[.66693,.43394]
data=decode('neutral')
rows,f,ev=extract(load('neutral'),data,'C',300)
assert len(ev)==9 and ev==inputs['C'][:9]and max(r[0]for r in ev)==30
assert support['neutral']==sha(data)and support['count']==300 and support['capsuleMinimum']>.0119
assert all(f[i]==C[i]for i in range(1,165))
assert all(f[t]['anim']==f[t]['pose']=='idle'and f[t]['grounded']and f[t]['vx']==f[t]['vy']==f[t]['vz']==0 for t in range(127,301))
probe,=[r[1] for r in rows if r[0]=='probe']
assert probe['rockVerified']and probe['queries']==f[300]['queryTotal'] and probe['terrainType']==7
assert [m['tick']for m in probe['metrics']]==[108,132,162,192,228,264,300]
for m,k in zip(probe['metrics'],support['sampled'],strict=True):
 assert m['tick']==k['step'] and k['position']==pos(f[k['step']])
 assert len(m['contacts'])==1 and m['contacts'][0][:3]==[True,6,[-3,17.761,114]]
 assert all(v['count']==1416 and v['distinct']==1414 and v['terrainGap']>0 for v in m['boots'])
 if m['tick']in (132,162,192):
  assert k['normalDeg']>g['slideStartDeg'] and all(v['rockDist']>.05 and v['underBoot']>.2 for v in m['boots'])
slope=dict(inputReleasedAt=30,matchedThrough=164,idleFrom=127,idleTo=300,seconds=round(173/60,5),
 xz=flat(pos(f[127]),pos(f[300])),dy=round(f[300]['y']-f[127]['y'],6),probes=probe['metrics'])
assert slope['dy']<-.54 and slope['xz']>.11
wraw={'A':'490b118dc60ba6664f07a79155c7452d70683f7ca3e43653b6041b9fedcdafcb','C':'faceae14a6b72393102499a426f8cd1159fb0bab9cbd717410efefda4c41362a'}
for a in 'AC':
 meta=load('web-'+a);data=read('web-'+a+'.jsonl')
 assert sha(data)==wraw[a]
 assert meta['closed'] and meta['launched'] and meta['fresh']and meta['pages']==1 and not meta['errors']and not meta['launcherErrors']
 assert meta['expected']==build['web'+a]and lease['launcher'+a]==build['launcher'+a]and not meta['pressedAtEnd']
 w=records(data);ready,=[r for r in w if r['kind']=='ready']
 assert ready['bones']==65 and ready['clips']==md[a]['stock']['clips']and ready['courtSkills']
 ev=[r for r in w if r['kind']=='event']
 sends=[r for r in w if r['kind']=='send']
 assert len(sends)==meta['requests'] and len(ev)==meta['events']
 assert all(v['trusted'] and v['device']=='touch'and v['type']!='pointercancel'and v['key']!='other'for v in ev)
 pressed=[r for r in ev if r['type']=='pointerdown']
 assert [r['key']for r in pressed[:3]]==['stick','run','jump']
 first,jump=pressed[0]['step'],pressed[2]['step'];starts.append(pressed[0]['p'])
 assert first==pressed[1]['step']==meta['startTick']and jump==meta['jumpTick']and jump-first==36
 assert sends[1]['step']-first==18
 webgestures[a]=[[r['step']-first,r['key'],r['type'],r['id'],r['x'],r['y'],r['primary']]for r in ev[:9]]
 frames=[t for t in w if t['kind']=='frame'];fr={r['step']:r for r in frames}
 assert len(fr)==len(frames)==meta['frames']==scope['web'][a]['count'] and scope['web'][a]['capsuleMinimumCappedAt10cm']>.0119
 assert all(q['step']-p['step']==6 for p,q in zip(frames,frames[1:]))
 for r in frames:
  assert r['safe']and r['pins']==[True,True]and not r['guardFallback']and r['quality']==2 and not r['adaptive']
  assert r['size']==[844,390] and not r['busy']and r['hp']==100 and r['courtSkills']
  assert r['renderer']['calls']>0 and r['renderer']['triangles']>0 and r['colliders']==19636 and r['bodies']==627
 limit=[i for i,r in fr.items()if math.hypot(r['p'][0],r['p'][2]-115)>10]
 if a=='A':
  assert limit==[180] and meta['reason']=='safety gate' and not fr[96]['grounded']
  assert pressed[2]['pose']=='mantle' and not pressed[2]['grounded']and fr[jump+6]['pose']=='glide'
 else:
  assert not limit and meta['reason']=='recovered'and all(fr[i]['grounded']for i in range(first,jump+1,6))
  assert pressed[2]['pose']=='step-over'and pressed[2]['grounded']and fr[jump+6]['pose']=='jump'
  assert not any(r['pose']in ('mantle','glide','climb') for r in frames)
  assert [fr[i]['pose']for i in [198,222,384,408,432,438]]==['land','idle','walk','slash1','idle','idle']
  assert all(fr[i]['grounded']for i in fr if i>=198)
  assert [(p['key'],p['step'])for p in pressed[3:]]==[('world',288),('stick',372),('attack',396)]
  assert [v['label']for v in meta['shots']]==['settle','angle']
  assert [{k:v for k,v in q.items()if k!='wall'}for q in w if q['kind']=='capture']==meta['shots']
 changes=[[r['step'],r['anim'],r['pose']]for i,r in enumerate(frames)if i==0 or any(r[k]!=frames[i-1][k]for k in ('pose','anim'))]
 wr[a]=dict(frames=len(frames),events=len(ev),stepInterval=6,first=first,jump=jump,delayFromSprint=jump-first,
  onJump=[pressed[2][k]for k in ['anim','pose','grounded','p']],afterJump=fr[jump+6]['pose'],limit=limit,transitions=changes,
  wallMsIncludingLaunchAndShots=meta['elapsedMs'],end=meta['reason'],shots=meta['shots'])
 if a=='C':
  wr[a]['idleTurnXZ']=flat(fr[234]['p'],fr[372]['p'])
  wr[a]['postOrbitWalkXZ']=flat(fr[372]['p'],fr[402]['p'])
assert webgestures['A']==webgestures['C']and math.dist(*starts)<.001
assert wr['C']['idleTurnXZ']<.004 and wr['C']['postOrbitWalkXZ']>.45
print(json.dumps(dict(status='HOLD / OFF',reason='C resolves the measured early mantle. Neutral short-jump landing stays in grounded idle while sliding down the side with a visible-support risk.',
 browser='Chromium CDP touch, SwiftShader, fresh profiles. No hardware or Android measurements.',
 webStartOffset=round(math.dist(*starts),7),web=wr,native=nr,neutral=slope),indent=1))
