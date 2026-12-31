"""Offline evidence gate. No simulator or graphics. Read the pinned prior Web stream from the sibling directory."""
from pathlib import Path
import sys,hashlib,json,base64,gzip,collections,math,itertools
assert __debug__
D=Path(sys.argv[1]if len(sys.argv)>1 else __file__).resolve()
if D.is_file():D=D.parent
prev=Path(sys.argv[2]) if len(sys.argv)>2 else D.parent/'c03-drybank-shore-web-20261231'
h=lambda b:hashlib.sha256(b).hexdigest()
load=lambda n:json.loads((D/n).read_bytes())
def unzip(p):return gzip.decompress(base64.b64decode(p.read_bytes().strip(),validate=True))
b=load('build.json')
assert b['archive']=='45ecc5a4fc16d823e3a4f71c67a9f10356fd06cd56e97d6656484553a489b7ef'
assert b['base']=='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'and b['webA']=='574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee'
assert b['source']=='b3086ab6c10fe5ea023a94eb9ebd0266036d624c38b033d17b0dcc24f81594dc'and b['webB']=='b57d76fc20b0855a1d49e38128984641fc9e43a24fd1d39bd770af45f0009a0c'
assert b['before']=='e703aadceaf4cae5f5b46180b0dfe7c5c79038eeea714f23bbcb111ded304289'
assert b['after']=='b919021bd04bcb22ada3a72ddd716d40c4b0c2fecc86eedc991a07551d7bb844'
assert b['BOnly']==['src/main.ts']and b['buildOnly']==['tools/m04-69.mjs']and b['observedDiff']==['transformedMain']
assert b['typecheck']and b['rollbackExact']and b['unchangedInputs']and b['duplicateRejected']and b['reapplyExact']and not b['flagsAdded']
assert [b[k]for k in ('sourceFiles','pins','entries','identicalAssets','verifiedDeps','storage','rejected','effective')]==[876,102,101,70,3234,30,6,57]
assert b['webReceiptFile']=='00f99e1b0ff4f56c28e3e34edc7f667292412d011577a2c57f7dc96ac0acfb06'
assert b['dom']['A']['nodes']==b['dom']['B']['nodes']
raw=unzip(prev/'web.jsonl.gz.b64.00')
assert h(raw)=='b0426f9ca60acbfd6620e372824960d11d7c6b7f210f9fe2831a4b3ea0358403'
orig=[r for r in map(json.loads,raw.splitlines()) if r['kind']=='frame']
q=load('projection.json')
assert [q['meta'][k]['main']for k in 'AB']==[b['before'],b['after']]
assert len(orig)==len(q['pairs'])==len(set(v['step'] for v in orig))==123
dive='按住潜水下潜'
rise=' · 按住「升」上浮'
nav='(navigation)'
changes=[];deep=[]
for x,row in zip(orig,q['pairs'],strict=True):
 i,run,jump,en,a,hint=row
 assert [i,run,jump,en]==[x[k]for k in ('step','swim','rise','level')]
 assert x['quality']==2 and not x['adaptive']and x['size']==[844,390]
 if run=='潜水':
  assert a==x['guide']==dive+rise and '潜深' in en
  assert jump in ('跃','升')
  assert hint==(dive+rise if jump=='升'else dive)
  (changes if a!=hint else deep).append(i)
 else:assert a==hint==nav and run=='奔跑'and jump=='跃'and '潜深'not in en
assert len(changes)==52 and len(deep)==11 and [min(deep),max(deep)]==[427,487]
assert 307 in changes and 421 in changes and 493 in changes
t={r['name']:r for r in q['tests']}
assert len(t)==len(q['tests'])==18
for k,u in t.items():
 a,v=u['a'],u['b']
 assert all(a[j]==v[j]for j in ['reads','run','jump','en','hidden'])
 assert v['reads']==(0 if u.get('lens')or u.get('fly')else 1)
 if '上浮' in v['context']+v['route']:assert v['jump']=='升'and u['swim']
def hud(k):return t[k]['b']
for k in ['dry','ashore','flight','echo','vault','gallery-wet','gallery-hidden']:
 assert t[k]['a']==hud(k)
assert [hud(k)['route']for k in ['below','equal','above','reverse']]==[dive,dive,dive+rise,dive]
assert [hud(k)['jump']for k in ['below','equal','above','reverse']]==['跃','跃','升','跃']
assert len({hud(k)['en']for k in ['below','equal','above','reverse']})==1
assert hud('keyboard-shallow')['route']=='按住 Shift 下潜' and hud('keyboard-deep')['route']=='按住 Shift 下潜'+rise
assert hud('shallow-site')['route']=='◇ 织藻浅滩 · '+dive and hud('deep-site')['route']=='◇ 沉钟星仪'+rise+' · 松开保持深度'
assert hud('vault')['route']=='沿蓝灯穿洞 · 南北双出口' and hud('echo')['route']=='西返琉璃暗河 · 东行蓝萤庭'
assert hud('gallery-dry')['context']=='按住潜水穿过石幕' and hud('gallery-keyboard')['context']=='按住 Shift 潜过石幕'
assert hud('gallery-wet')['context']=='按住潜水穿过石幕'+rise and t['gallery-wet']['layer']=='L-2'
assert hud('gallery-hidden')['hidden']and not hud('gallery-hidden')['context']
assert hud('lens')['jump']==hud('flight')['jump']=='升' and '上浮'not in hud('lens')['route']
def byarm(tag):
 meta=load(tag+'.json')
 raw=unzip(D/(tag+'.jsonl.gz.b64'))
 assert h(raw)==meta['hash']
 st=meta['stock'];cpu=b['dom'][tag]
 assert st['source']==cpu['source']==b['base'if tag=='A'else'source']
 assert st['manifest']==cpu['raw']==b['web'+tag] and st['qa']==cpu['observed']
 assert st['host']=='c9c969f15770e06e2796fc2e3625630e3409960736014bae02dce0bb5d932086'
 assert st['bones']==65 and len(set(st['clips']))==28 and st['vehicles']==5 and st['lifts']==2
 assert meta['quality']==2 and meta['resolution']==1 and not meta['adaptive']and not meta['errors']
 assert meta['dt']==1/60 and meta['assets']==63 and meta['probes']==1 and meta['fixed']==314 and meta['frames']==313
 g=collections.defaultdict(list)
 for r in map(json.loads,raw.splitlines()):g[r[0]].append(r)
 assert not g['wall']
 assert [r[1:]for r in g['event']]==meta['events']and [r[1:]for r in g['mark']]==meta['marks']
 assert len(g['event'])==19 and len(g['edge'])==10
 assert g['dest'][0][1:3]==[12,'windstars.base.water.shallows'] and '织藻浅滩' in g['dest'][0][3]
 assert len(g['dest'])==len(g['arrive'])==1 and g['arrive'][0][3:] ==['织藻浅滩 · L0 · 附近干地 9.0 m',13,13,0,[True,True]]
 assert g['arrive'][0][2]==[22.36396,.79931,59.36396]
 assert [r[1:4]for r in g['event']if r[2]=='click']==[[12,'click','map'],[13,'click',g['dest'][0][2]]]
 owners={};released={}
 for r in g['event']:
  _,i,kind,key,pid,*_=r
  if kind=='click':continue
  if kind=='pointerdown':assert pid not in owners;owners[pid]=key
  elif kind=='pointermove':assert owners[pid]==key=='stick'
  elif kind=='pointerup':assert owners.pop(pid)==key;released[pid]=(key,i)
  elif kind=='lostpointercapture':assert released.pop(pid)==(key,i)
  else:raise AssertionError(kind)
 assert not owners and not released
 assert [(r[1],r[3])for r in g['event']if r[2]=='pointerdown']==[(21,'stick'),(102,'run'),(123,'jump'),(152,'stick'),(222,'jump')]
 assert [(r[1],r[3])for r in g['event']if r[2]=='pointerup']==[(98,'stick'),(119,'run'),(147,'jump'),(224,'jump'),(286,'stick')]
 f={r[1]:r for r in g['frame']};m={r[1]:r for r in g['medium']}
 assert len(g['frame'])==len(g['medium'])==len(f)==len(m)==313
 assert list(f)==list(m)==[i for i in range(1,315) if i!=13]
 assert all(r[6]and r[7:10]==[2,False,'L0']and r[10]==g['store'][0][10]for r in g['store'])
 assert len(g['store'])==6 and g['store'][-1][2]=='ashore'
 assert [i for i in m if m[i][2]]==list(range(79,223))
 assert [i for i in m if m[i][3]]==list(range(114,147))+list(range(186,215))
 assert [f[i][2]for i in [21,79,123,147,222,223,286,314]]==['idle','swim','swim','swim','swim','jump','land','idle']
 assert f[123][9]<-1.4 and f[147][9]>-1.02 and f[130][3]=='ascend'and f[147][12]>0
 assert f[222][9]>-1.02 and f[223][12]>6 and f[223][4]=='jump'
 assert all(f[i][7]and f[i][9]>0 for i in range(286,315))
 assert all(f[i][2]=='idle'and not f[i][17]and f[i][14]<0 for i in range(307,315))
 lines={r[1]:r[2:]for r in g['hud']}
 assert len(lines)==len(g['hud']) and set(lines)<=set(f)
 current=None;bad=[];per={}
 for i,t in f.items():
  a=m[i]
  assert t[2]==t[23] and t[19:21]==[100,1]and t[24:27]==[0,0,1]and t[30]
  assert all(math.isfinite(v)for v in t[8:14])and a[4:7]==[0,0,0]and a[11:16]==[0,1,i,i,0]
  assert a[7]==('swim' if a[2]else'ground')
  if i in lines:current=lines[i]
  run,jump,level,hint=current
  per[i]=current
  assert run==('潜水'if a[2]else'奔跑') and jump==('升'if a[3]else'跃')
  if a[2]:
   assert '潜深'in level and hint==(dive+rise if tag=='A'or a[3]else dive)
   if '上浮'in hint and jump!='升':bad.append(i)
  else:assert '潜深'not in level and '上浮'not in hint and '下潜'not in hint
 for _,i,label,sw,allow,*ui in g['edge']:
  assert [sw,allow]==m[i][2:4] and ui[:4]==per[i]
 assert len(bad)==(82 if tag=='A'else 0)
 return meta,g,per,bad,f
a,ga,ua,ma,f=byarm('A')
z,gb,ub,mb,_=byarm('B')
assert ga.keys()==gb.keys()
for kind in ga:
 if kind in ('hud','edge'):continue
 assert ga[kind]==gb[kind],kind
assert [v[1:5]for v in ga['hud']]==[v[1:5]for v in gb['hud']]
assert [v[:8]+v[9:]for v in ga['edge']]==[v[:8]+v[9:]for v in gb['edge']]
assert [n for n in ua if ua[n]!=ub[n]]==ma
assert {k:v for k,v in a['stock'].items()if k not in ('source','manifest','qa')}=={k:v for k,v in z['stock'].items()if k not in ('source','manifest','qa')}
assert a['assetList']==z['assetList']
# Whole-transform hashes describe unrounded time interpolation. Report exact mismatch separately.
# All actor, animation, contact, input and rounded quaternion samples were compared above.
poses=load('poses.json')
assert poses['through']==147 and poses['pairs']==146*65
for arm in 'AB':
 w=unzip(D/(arm+'.jsonl.gz.b64'))
 seq=w.splitlines(keepends=True)
 limit=next(i for i,s in enumerate(seq)if json.loads(s)[:2]==['mark','returned-to-shallow'])
 r=poses['receipts'][arm]
 assert r['prefixMatch']and r['samples']==146 and r['prefixSha']==h(b''.join(seq[:limit+1]))
assert all(0<=poses[k]['value']<1e-6 for k in ('translation','rotationRad','scale'))
result=dict(status='PASS_LOCAL_HUD_AND_ORIGINAL_CALLBACKS_ONLY',production='HOLD / OFF',
 previousWeb=dict(commit='d1c3662d4ce9423d95e098c406f0881d143a9af9',sha256=h(raw),readOnlyReplay=True,frames=len(orig),swim=len(changes)+len(deep),mismatchesA=len(changes),mismatchesB=0,deepRetained=deep,onlyGuidanceChanged=changes),
 valueProbes=len(t),paired=dict(fixed=a['fixed'],ordinary=a['frames'],landingStep=13,dtSeconds=a['dt'],controls=len(ga['event']),swim=[79,222],rise=[[114,146],[186,214]],shallowMismatches=[len(ma),len(mb)],changedOnlyRoute=len(ma),sameFrameRows=len(ga['frame']),sameMediumRows=len(ga['medium']),sameSaveObservations=len(ga['store']),sameRoundedQuaternionRows=len(ga['medium']),fullPoseExact=a['poseDigest']==z['poseDigest'],poseProbe=poses,sameAssetsLoaded=a['assets'],lastQueries=f[314][31],lastRegistered=f[314][28],lastActive=f[314][27],arrival=f[286][8:11],idle=f[314][8:11],edgeSteps=[[v[1],v[2],v[5],v[6],v[8]]for v in gb['edge']]),
 unchanged='Original assets, controller, water, solves and locks. Test-specific build pin only.',notRun=['new browser rendering','pixel comparison / wrapping','trusted touch','Android','Windows hardware','full journey','unrounded transforms after 147 at component precision'])
print(json.dumps(result,indent=1,ensure_ascii=False))
