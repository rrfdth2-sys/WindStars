"""Recompute the bounded controls verdict from recorded game callbacks and independent field queries."""
import sys,json,pathlib,hashlib,base64,gzip,math,collections,itertools,re
assert __debug__
P=pathlib.Path
D=(P(sys.argv[1]) if len(sys.argv)>1 else P(__file__).parent).resolve()
def load(f):return json.loads((D/f).read_bytes())
def h(b):return hashlib.sha256(b).hexdigest()
def pack(f):
 b=gzip.decompress(base64.b64decode((D/(f+'.gz.b64')).read_bytes().strip(),validate=True))
 assert index[f]==dict(bytes=len(b),sha256=h(b))
 if f.endswith('.jsonl'):return list(map(json.loads,b.splitlines()))
 return json.loads(b)
def spans(a,key):
 return [(g,min(ns),max(ns))for g,items in itertools.groupby(a,key=key) if (ns:=[r[1]for r in items])]
def span(y):return [min(y),max(y)]
def dx(a,b):return round(math.hypot(a[0]-b[0],a[2]-b[2]),6)
def stable(a):
 assert a[2]==a[3]==a[23]=='idle' and a[7] and not a[34] and a[14]<0 and not a[17]
def progress(x):
 assert set(x)=={'unlocked','stars','items','quests','enabled','visits'}and len(x['unlocked'])==1
 assert all(not v for k,v in x.items()if k!='unlocked')
index=load('index.json')
basis=load('basis.json');cpu=basis['cpu']
assert basis['sourceFiles']==876 and basis['pinsChecked']==3238 and cpu['files']==101 and cpu['mode']=='stock'
assert cpu['source']=='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
assert cpu['raw']=='574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee'
assert cpu['observed']=='42fb21e8c92f15e023248c3151ecbd667f4f5478672e839b62752490dc49158b'
assert basis['avatar']=='cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'
assert set(basis['focus'].values())=={'1'}
field=pack('water.json')
bed=pack('height-check.json')
assert all(abs(u-v)<.000001 for u,v in zip(bed['capsule'],(.56,.3),strict=True))
seen=[]
def route(tag):
 main=tag=='walk'
 meta=load(tag+'.json');stock=meta['stock'];raw=tag+'.jsonl'
 assert stock['source']==cpu['source']and stock['manifest']==cpu['raw']and stock['qa']==cpu['observed']and stock['host']==basis['env']
 assert stock['vehicles']==5 and stock['lifts']==2 and stock['bones']==65 and len(set(stock['clips']))==28
 assert meta['quality']==2 and meta['resolution']==1 and not meta['adaptive']and not meta['errors'] and meta['dt']==1/60
 assert meta['probes']==1 and meta['assets']==63 and meta['hash']==index[raw]['sha256']
 seen.append((stock,meta['assetList']))
 by=collections.defaultdict(list)
 for t in pack(raw):by[t[0]].append(t)
 assert not by['wall']
 n=meta['fixed']
 assert n==(744 if main else 680) and len(by['frame'])==meta['frames']==n-1
 assert [t[1] for t in by['frame']]==[t[1] for t in by['medium']]==[i for i in range(1,n+1)if i!=13]
 assert [x[1:]for x in by['mark']]==meta['marks']and[x[1:]for x in by['event']]==meta['events']
 f={r[1]:r for r in by['frame']};m={r[1]:r for r in by['medium']}
 marks={r[1]:r[2]for r in by['mark']}
 assert len(by['dest'])==len(by['arrive'])==1
 menu=by['dest'][0];landing=by['arrive'][0]
 assert menu[1:3]==[12,'windstars.base.water.shallows']and '织藻浅滩' in menu[3]and '自由传送 · L0' in menu[4]
 assert [r[1:4] for r in by['event'] if r[2]=='click']==[[12,'click','map'],[13,'click',menu[2]]]
 assert landing[1]==13 and landing[3]=='织藻浅滩 · L0 · 附近干地 9.0 m' and landing[4:]==[13,13,0,[True,True]]
 assert abs(dx(landing[2],[16,-.75,53])-9)<.01 and landing[2][1]>0
 stable(f[12]);stable(f[21]);stable(f[n]);assert dx(f[21][8:11],landing[2])<.03
 assert len(by['event'])==(25 if main else 42)
 events=by['event']
 held={};up={}
 for e in events:
  _,i,act,key,p,*_=e
  if act=='click':continue
  if act=='pointerdown':assert p not in held;held[p]=key
  elif act=='pointermove':assert held[p]==key=='stick'
  elif act=='pointerup':assert held.pop(p)==key;up[p]=(key,i)
  elif act=='lostpointercapture':assert up.pop(p)==(key,i)
  else:raise AssertionError(act)
 assert not held and not up
 wet={v[0]:v for v in field[tag]};geom={v[0]:v for v in bed['measured'][tag]}
 assert list(wet)==list(f) and list(geom)==list(range(14,n+1))
 assert all(g[3]==0 and abs(g[1]-g[2])<.00001 and f[i][9]>max(g[1],g[2]) for i,g in geom.items())
 assert min(r[6]for r in wet.values())>4.5
 assert not wet[21][1]
 # game.ts checks pool at the START of the fixed step. motion.depth records the resolved endpoint.
 buttons={};latest=None;depthLabels=[];guidanceBeforeRise=[];underAnalytic=[]
 for i,t in f.items():
  a=m[i];w=wet[i]
  assert t[2]==t[23] and t[19:21]==[100,1]and t[24:27]==[0,0,1] and t[30]
  assert all(math.isfinite(v)for v in t[8:14]) and a[5:7]==[0,0] and a[11:16]==[0,1,i,i,0]
  assert a[7]==('swim' if a[2]else'glide'if a[4]else'ground')
  assert w[1] in (None,'moon-lake')and w[5]in (None,'moon-lake')and abs(w[4]-a[8])<.00003
  if i>=15:
   prev=wet[i-1]
   expected=bool(prev[5]) and f[i-1][9] < prev[2]-(.28 if m[i-1][2]else .39)
   assert expected==bool(a[2]),(i,expected,a)
  if a[2]:assert t[2]=='swim' and a[9]is not None
  line=next((r for r in by['hud'] if r[1]==i),None)
  if line:latest=line[2:4];msg=line[4];routeHint=line[5]
  status=re.search(r'潜深 ([\d.]+) / ([\d.]+) m',msg)
  assert bool(status)==bool(a[2] and w[5])
  if w[1] and t[9]<w[3]:underAnalytic.append(i)
  if status:
   assert abs(float(status[1])-a[8])<.0501 and abs(float(status[2])-(w[2]-w[3]))<.0501
   if float(status[1])>float(status[2]):depthLabels.append([i,msg])
   if '按住「升」上浮' in routeHint and latest[1]=='跃':guidanceBeforeRise.append(i)
  buttons[i]=latest
  assert latest==['潜水'if a[2]else'奔跑','升'if a[3]else'跃']
 assert [a[0]for a in depthLabels]==(list(range(296,302))if main else [])
 assert len(guidanceBeforeRise)==(262 if main else 245)
 assert len(set(r[17]for r in m.values()if r[2]))>250
 assert all(f[r][31]>f[p][31] for p,r in zip(list(f),list(f)[1:]))
 inside=marks['swim-outbound'];dive=marks['dive'];stop=marks['neutral-depth'];rise=marks['rise']
 shore=next(i for i in f if f[i][3]=='shore')
 ground=marks['walk-out'];bank=marks['walk-attack']
 mode='walk' if main else 'run'
 poses=spans(by['frame'],lambda r:r[3])
 want=['air','idle','start',mode,'wade','crawl','coast','crawl','dive-entry','descend','submerged','hover','ascend','resurface','tread','crawl','resurface','shore','wade',mode,'brake','idle','start',mode,'brake','slash1','idle']
 if not main:want+=['start','jump','air','pull-up','glide','air','fall','land','idle','start','run','brake','idle']
 assert [a for a,b,c in poses]==want
 assert all(len({m[i][17]for i in range(b,c+1)if i in m})>1 for a,b,c in poses if c>b)
 assert all(f[i][7]and f[i][2]==mode for i in range(31,inside))
 assert [i for i in m if m[i][2]]==list(range(inside,shore))
 def press(k):return [r[1]for r in events if r[2]=='pointerdown'and r[3]==k]
 def release(k):return [r[1]for r in events if r[2]=='pointerup'and r[3]==k]
 assert press('run')==[dive]and release('run')==[stop] and buttons[dive][0]=='潜水'
 assert press('jump')[0]==rise and buttons[rise][1]=='升' and buttons[release('jump')[0]][1]=='跃'
 assert stop<rise and rise-stop>=36 and meta['events'] and not any(stop<e[1]<rise for e in events)
 assert m[stop][8]>1.5 and m[dive][8]<.8 and m[release('jump')[0]][8]<=1.02
 assert all(m[i][3]and abs(m[i][8]-m[stop][8])<.005 for i in range(stop,rise+1))and not f[rise][7]
 assert f[rise][3]=='hover' and f[marks['swim-back']][3]=='tread'
 assert ground==shore+8 and all(not f[i][7]and f[i][2]=='air' and f[i][3]=='shore' and f[i][10]>f[i-1][10]for i in range(shore,ground))
 clear=[round(f[i][9]-geom[i][1],6)for i in range(shore,ground+1)]
 assert min(clear)>0 and max(clear)<.06
 assert all(f[i][7]for i in range(ground,bank+1)) and wet[bank][1]is None
 stable(f[bank])
 attack=press('attack')[0]
 assert press('attack')==[bank+22]and release('attack')==[attack+2]
 assert f[attack][2]==mode and f[attack+3][23]=='slash1' and f[attack+3][4]=='slash1'
 assert all(f[i][7] and not wet[i][1] for i in range(bank,attack+31))
 assert dx(f[bank][8:11],f[attack][8:11])>.29
 stable(f[marks.get('jump-glide',n)])
 glide=None
 if main:
  assert by['rect']==[['rect',21,300,150]]and not any(a[4]for a in m.values())and press('jump')==[rise]
 else:
  assert press('jump')==[rise,541,561,578] and [i for i in m if m[i][4]]==list(range(562,579))
  assert all(f[i][2]=='glide'and not f[i][7]and not wet[i][1]for i in range(562,579))
  assert m[578][10]>.95 and m[613][10]<.01 and f[613][7]and f[613][23]=='land'
  assert f[651][23]=='run'and all(f[i][7]for i in range(613,n+1))
  stable(f[641]);dist=dx(f[641][8:11],f[658][8:11]);assert dist>.8
  glide=dict(jumps=press('jump')[1:],openSteps=[562,578],foldedStep=579,peakSpread=max(a[10]for a in m.values()),land=613,recovered=651,moveM=dist)
 stores=by['store']
 assert [r[2]for r in stores if r[2]!='auto']==['start','land-request','dry','surface','depth','ashore','after-slash','final']
 assert len({r[11] for r in stores if r[1]>=13})==1 and stores[-1][11]
 assert len({r[4]for r in stores})==1 and len({r[3]for r in stores})>6
 for r in stores:
  assert r[5:10]==[2 if r[1]<13 else 3,True,2,False,'L0']
  progress(r[10]);assert r[10]==stores[0][10]
 return dict(solves=n,ordinaryFrames=len(f),dt=meta['dt'],events=len(events),landing=landing[2],entry=mode,swim=[inside,shore-1],swimSteps=shore-inside,
  waterBody='moon-lake',sampledWet=span([i for i in wet if wet[i][1]]),nearestSiteM=min(w[6]for w in wet.values()),
  poses=poses,diveHold=[dive,stop],depthM=m[stop][8],neutralSteps=rise-stop,neutralDriftM=dx(f[stop][8:11],f[rise][8:11]),
  swimAndGrounded=[i for i in m if f[i][7]and m[i][2]],riseHeld=[rise,release('jump')[0]],
  shoreBeforeGround=[shore,ground-1],firstGround=ground,shoreClearanceM=span(clear),allPostWarpCapsuleChecks=len(geom),
  overlaps=sum(g[3]for g in geom.values()),maxAbsTerrainMeshDeltaM=round(max(abs(g[1]-g[2])for g in geom.values()),6),
  hudOverReportedColumn=depthLabels,aboveHintWithJumpLabelSteps=len(guidanceBeforeRise),belowAnalyticBedSteps=underAnalytic,
  minPointMinusWaterBedM=round(min(f[i][9]-w[3]for i,w in wet.items() if w[1]),5),
  groundedDry=bank,moveBeforeAttackM=dx(f[bank][8:11],f[attack][8:11]),attack=[attack,attack+3],glide=glide,final=[n,*f[n][8:11]],savesObserved=len(stores),
  progressChanges=0,hp=min(r[19]for r in f.values()),colliders=span([r[28]for r in f.values()]),active=span([r[27]for r in f.values()]),lastQueryCount=f[n][31])
def refusal():
 aux=load('danger.json');idn=aux['identity.json']
 assert idn['source']==cpu['source'] and idn['assets']==basis['avatar']and idn['bindings']==basis['adapter']['bindings']
 assert idn['points']==h((P(__file__).parent/'lake-check.js').read_bytes())
 a=aux['start.json'];z=aux['end.json'];p=aux['post.json'];samples=aux['deep.json']
 v,=aux['visits.jsonl']
 assert a['fresh']and a['source']==z['source']==cpu['source'] and z['live'] and not z['dialog']
 assert (v['x'],v['z'],v['layer'])==(-32,12,'L0')and v['preview']=='传送至 L0 · X -32.0 / Z 12.0'
 assert len(samples)==17 and samples[0][:2]==[-32,12] and all(s[3:]==['moon-lake',0,-9] for s in samples)
 assert not v['accepted']and v['delta']==0 and '没有本层可站立的干地'in v['message']and not v['notices'] and v['outcome']=='REJECTED_SAFELY'
 assert a['spawn']==p['here0']==v['from']==p['denied0']==p['walk']['begin'] and not p['dialog']
 assert v['from']['n']==v['through']==28 and a['save']==v['start']==v['denied']and p['deniedSave']==v['end']==z['save']
 assert v['start']['main']!=v['end']['main']
 for row in (v['start'],v['denied'],v['end'],z['save']):
  progress(row['slot'])
  assert row['data']==row['slot']==a['save']['slot']and row['compatible']and row['writable']and row['protected']
  assert row['quality']==2 and not row['adaptive'] and row['layer']=='L0' and row['legacy']==a['save']['legacy'] and row['samePrefs']==a['save']['samePrefs']
 log=pack('steps.jsonl')
 assert [s['n']for s in log]==list(range(1,59)) and z['through']==p['step']==z['solves']==58
 assert len(aux['changes.jsonl'])==1 and aux['changes.jsonl'][0]['n']==1
 assert all(s['solve']==s['n']==s['restore']and not s['bypass'] and s['cap']and s['hp']==100 and not s['swim'] and s['buffers']==[1,1] and s['receiver']==[True]*5 and s['identity'] and s['guard']==[5,2]and not s['donor']and not s['busy'] and not s['mounted'] for s in log)
 assert ['pointerdown']+['pointermove']*16+['pointerup']==[g[5]for g in aux['gestures.jsonl']]
 assert any(s['anim']=='walk'for s in log[28:]) and p['walk']['end']==p['later']==z['p'] and z['p']['ground']and z['p']['stick']==[0,0]
 # The adapter stopped after 13 settling ticks. Preserve the observed brake boundary.
 assert z['p']['v']==0 and log[-1]['anim']=='brake'and all(s['ground']and s['stick']==[0,0]for s in log[-13:])
 assert not any(s['anim']=='idle' for s in log[28:])
 dist=dx(v['from']['p'],p['later']['p']);assert dist>.5
 return dict(body=samples[0][3],selected=[v['x'],v['z']],samples=len(samples),waterColumnM=9,message=v['message'],blockedAt=28,delta=v['delta'],sameSnapshot=True,sameImmediateSave=True,mainHashChangedOnClose=True,progressChanges=0,steps=58,distanceThroughStopM=dist,endClip=log[-1]['anim'],idleAfterReleaseObserved=any(s['anim']=='idle'for s in log[45:]))
lease=load('lease.json')
assert lease['attempts']==1 and not lease['exclusive']and not lease['ran']and lease['code']==73
assert lease['launcher']==basis['launcher']and h((P(__file__).parent/'water-touch.mjs').read_bytes())==lease['driver']
a,b=route('walk'),route('lake3')
assert seen[0]==seen[1]
r=refusal()
print(json.dumps(dict(gate='NATIVE ROUTE ONLY',build=cpu['source'],web=cpu['raw'],walk=a,runAndGlide=b,rejection=r,
 stockBrowser=lease['status'],trustedInput='NOT RUN',hardware='NOT RUN',productChanges=0),indent=1,ensure_ascii=False))
