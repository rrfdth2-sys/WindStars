"""Recheck captured scope, outcomes AND failures, without production inputs or a network."""
import hashlib,lzma,json,math,base64,sys,statistics as st,csv
from pathlib import Path
if not __debug__:raise SystemExit('enable assertions')
d=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def load(n):return json.loads((d/n).read_bytes())
def digest(x):return sha(json.dumps(x,sort_keys=True,separators=(',',':')).encode())
def unpack(k,row):
 b=lzma.decompress(base64.b64decode(b''.join((d/n).read_bytes().strip()for n in row['parts']),validate=True))
 assert sha(b)==row['SHA256']and len(b)==row['bytes']
 if k.endswith('.csv'):return list(csv.DictReader(b.decode().splitlines()))
 return json.loads(b)
manifest=load('raw.json')
raw={k:unpack(k,row)for k,row in manifest.items()}
assert len(raw)==14
if len(sys.argv)==3 and sys.argv[1]=='--show':
 print(json.dumps(raw[sys.argv[2]],ensure_ascii=False,indent=1));sys.exit(0)
P=load('pins.json')
S=load('source.json')
T=load('build.json')
L=load('launcher.json')
s0='c0fb5bfd4628709bbc3461ce0abe12157bc0927561c21bfab7c96801d4a0831d'
s1='83dc9d433fd0d40d343c9ea41230344558458fdc648de92d193087d43aee491e'
assert S['oldSource']==S['reverseVerified']==s0 and S['source']==L['source']==T['source']==s1
assert P['A']['observed']==S['oldWeb']=='b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1'
assert P['B']['observed']==T['manifest']==L['web']=='201c0fd15edf28a86fe947b7d8264f67b9be187ee0afc0e3027e9f8d9775238e'
assert S['duplicateRefused'] and S['unchanged']==875 and S['pinnedDependencies']==3234
assert T['sourceFiles']==877 and T['effective']==57 and T['pins']==103 and T['typecheck'] and T['flagsAdded']==[]
assert L['directFiles']==len(raw['files.json'])==121 and L['webFiles']==101 and L['art']==T['identicalAssets']==70
assert raw['files.json']['play.mjs']==L['launcher'] and raw['files.json']['web/'+T['index']]==P['B']['main']
assert P['A']['rap']==P['B']['rap'] and P['A']['owner']==P['B']['owner'] and P['A']['seal']==P['B']['seal']
assert S['patchSHA']==sha((d/'sections.patch').read_bytes())=='c6deb5a596ee5375fe19c147386381dbd7a3099853df1a4fea6a5f44847365e8'
for k,u,v in [('apply',s0,s1),('reverse',s1,s0)]:
 r=load(k+'.json')
 assert r['input']==u and r['output']==v and r['delta']==S['patchSHA'] and r['files']==877 and r['duplicateRefused'] and r['otherIdentical']==875
 assert set(r['changes'])=={'src/cartography/m02-s43-carrier.ts','tools/m04-69.mjs'}
 for path,change in r['changes'].items():
  it=S['changed'][path];assert change[::1 if k=='apply' else -1]==[it['old'],it['new']]
def stats(series):
 xs=sorted(series)
 return dict(n=len(xs),sum=round(sum(xs),3),p50=round(st.median(xs),3),p95=round(xs[math.ceil(.95*len(xs))-1],3),peak=round(xs[-1],3))
def elapsed(rows):return {'wall':stats(t[1]for t in rows),'thread':stats(t[2]for t in rows)}
def stable(m,skip):return {k:v for k,v in m.items()if k not in skip}
def common(f):
 x=stable(f,['bodies','bodyRoster','scans','window'])
 x['window']=stable(f['window'],['scans','visits'])
 return x
def safe(f):
 assert f['restored']==f['steps'] and f['window']['bypass']==0 and f['buffers']==[True,True]
 assert (f['vehicles'],f['lifts'],f['sealed'],f['bones'],f['clips'])==(5,2,7784,65,28)
 assert f['quality']==2 and f['resolution']==1 and f['size']==[844,390] and f['closed'] and not f['authority']
 assert [sum(row[i]for row in f['passes'].values())for i in [0,1]]==[f['renderer']['calls'],f['renderer']['triangles']]
summary={'scope':'scoped test only, production HOLD','evidence':{},'timing':{},'local':{}}
prev=raw['previous-members.csv']
assert manifest['previous-members.csv']['SHA256']=='9aa89c23c09bf79a9f1185060817f50bc93e86d47e2392ef01adffb3c544b2a1'
assert sum(int(x['visits'])for x in prev)==108*627
old=next(x for x in prev if 'foothill' in x['kind'])
assert [int(old[k])for k in ['visits','speedPositive','nextDiff','dockReuse']]==[192*108,17869,0,0]
summary['previous108']=old
for m,total,ss in [('A',627,192),('B',499,64)]:
 a=raw['audit-'+m+'.json']
 it=a['inspection'];arms=it['groups']
 assert it['version']=='0.17.3'and len(it['samples'])==48 and a['plan']==P[m]['main'] and 'unexpected'not in a
 assert it['kinds']==dict(player=1,dynamic=18,kinematic=total-19,fixed=0)
 assert it['guard']['bodies']==total and it['guard']['fallbacks']==0 and it['guard']['groups']==38
 assert len(arms)==4 and [g['registered']for g in arms]==[192,110,142,142]
 assert [g['bodies']for g in arms]==[ss,110,142,142]
 assert all(len(s)==4 and all(t[:2]==[g['bodies'],g['registered']] and t[7]=='dock' for t,g in zip(s,arms))for s in it['samples'])
 for idx,g in enumerate(arms):
  assert g['pinSeparate']and not g['sensors']and g['types']==[2] and g['groups']==g['filters']==[4294967295] and g['channels']==[15]
  assert g['perBody']==([3]if idx==0 and m=='B'else [1])
  assert set(g['sections'])==({'head'}if idx else {'foot','web','head'})
  assert g['feedback']['rail'] and g['feedback']['locked']=='main'
  z=g['sections'].values()
  assert sum(y['n']for y in z)==g['registered']and all(y['n']==y['own']==y['direct'] and y['masked']==0 for y in z)
 for f in a['frames']:safe(f)
 samples=[s[0]for s in it['samples']]
 assert max(row[6]for row in samples)==0 and arms[0]['feedback']['tick']==0
 summary['evidence'][m]={'inspection':it['kinds'],'enabledAtSolve':sum(g['registered']for g in arms),
  'scopedBodies':ss,'stationarySamples':len(samples)*ss,'positive':sum(row[2]for row in samples),
  'peakLinearMps':max(row[4]for row in samples),'peakAngular':max(row[5]for row in samples),'peakNextM':max(row[6]for row in samples),
  'geometry49':[max(row[k]for row in it['prediction'])for k in [1,2,3,4]]}
assert raw['audit-A.json']['inspection']['prediction']==raw['audit-B.json']['inspection']['prediction']
assert [common(f)for f in raw['audit-A.json']['frames']]==[common(f)for f in raw['audit-B.json']['frames']]
ref=raw['route-A1.json']
for m in ['A1','B','A2']:
 x=raw['route-'+m+'.json'];f=x['frames'];n=499 if m=='B'else 627
 assert 'unexpected'not in x and x['plan']==P[m[0]]['main']and x['adaptive']==False and x['viewport']==[844,390,1]
 assert x['actions']==ref['actions'] and x['gps']==ref['gps'] and x['pins']==ref['pins']
 assert [common(a)for a in f]==[common(a)for a in ref['frames']]
 assert [a[0]for a in x['timetable']]==[a['stage']for a in f]
 assert [len(x[k])for k in ['frames','gps','steps','pre','solves','timetable']]==[21,126,126,127,127,21]
 assert [t[3:]for t in x['solves']]==[t[3:]for t in ref['solves']]
 assert f[15]['stage']=='cave-land' and f[15]['steps']==97 and f[15]['layer']=='L-1'and f[-1]['steps']==127
 for i,a in enumerate(f):
  safe(a)
  assert a['bodies']==a['bodyRoster']==n and a['window']['scans']==n*(1+a['steps'])
  assert ref['frames'][i]['scans']-a['scans']==(627-n)*(1+a['steps'])
 for prefix in ['surface-','cave-']:
  walk=[t for t in f if t['stage'].startswith(prefix)and t['stage']!=prefix+'land']
  assert len(walk)==5 and walk[-1]['grounded']and walk[-1]['anim']=='idle' and walk[0]['p'][2]-walk[-1]['p'][2]>.4
 c={k:elapsed(x[k])for k in ['pre','solves','steps','timetable']}
 c['warm']=elapsed([t for t in x['timetable']if t[0]not in ('birth','cave-land')])
 for prefix in ['surface-','cave-']:
  c[prefix[:-1]+'Move']=elapsed([t for t in x['steps']if t[0].startswith(prefix)and t[0]!=prefix+'land'])
 c.update(peakKiB=x['peakKiB'],endHeapBytes=x['memory']['heapUsed'],boot=x['boot'],gateScans=f[-1]['scans'],actorScans=f[-1]['window']['scans'],visits=f[-1]['window']['visits'])
 summary['timing'][m]=c
summary['trajectory']=dict(gps=digest(ref['gps']),states=digest([common(a)for a in ref['frames']]),queries=ref['frames'][-1]['queries'],fullIndexes=ref['frames'][-1]['fullIndexes'])
a,b=raw['station-base.json'],raw['station.json']
assert manifest['station-base.json']['SHA256']=='3ffa15f2894f71ed74154ec26a49dd1f5aa811cfecccfa053a97198e672962ad'
for k in ['restored','beforeCopy','afterCopy','assetSet','slotHash','vehicle','guards','recovery','events','waits','inputs','inputSha','frames','frameSha','steps','missing','saveUnchanged','start','end']:
 assert a[k]==b[k],k
assert a['initialSnap']==dict(registered=19369,bodies=627) and b['initialSnap']==dict(registered=19369,bodies=499)
assert b['saveUnchanged'] and not b['missing'] and b['guards']==[5,2,[True,True]]and b['beforeCopy']==b['afterCopy']=={'v':2,'notes':0}
assert b['frames']==260 and b['inputs']==118 and b['end']==b['final']['restored']==1221 and b['final']['bypass']==0
assert stable(a['final'],['visits','scans'])==stable(b['final'],['visits','scans'])
assert a['sameHandles']!=b['sameHandles']
summary['station']={k:b[k]for k in ['frames','inputs','inputSha','frameSha','vehicle','guards','end','saveUnchanged']}
summary['station'].update(events=[[x[0],x[1]]for x in b['events']],counts=[a['final']['scans'],b['final']['scans']],sameAcrossBuilds=False)
t=raw['turnout.json'];a,b=t['A'],t['B']
keys=['steel','heads','staticHeads','orderedNames','meshes','lockIndependent','changes','run','travel','casts','overlaps','faults','support','sample']
for k in keys:assert a[k]==b[k],k
for k in ['steel','heads','orderedNames','meshes','lockIndependent','faults','changes','support']:
 assert raw['before-kcc.json']['A'][k]==raw['before-kcc.json']['B'][k]
assert a['parents']==192 and b['parents']==64 and b['steel']==192 and b['heads']==64 and b['lockIndependent']
assert len(b['guards'])==4 and set(b['guards'].values())=={192}
assert [row['side']for row in b['changes']]==['west','main','west']
for row in b['changes']:
 assert row['held']==4 and row['blocked']==53 and row['phases']=={'unlock':1,'move':51,'lock':1,'dock':1}
for row in b['support']:
 assert row['wheels']==row['capsules']==row['capsuleSelected']==134 and row['exactSide']==192
 assert len(row['firstHeadOffArm'])==(2 if row['side']=='main'else 0)
 assert all(v[2]=='m02.s43.west.-1.0.19.0'for v in row['firstHeadOffArm'])
p=t['pair']
assert p['faces']==31104 and p['headSamples']==10368 and p['maxHeadShiftM']==0 and p['maxMeshShiftM']==0 and p['maxMeshQ']<1e-5
assert p['maxCastingShiftM']<.0005 and p['maxCastingRadians']<.001
for k in ['pin','foot','web','head','occupied']:
 assert b['faults'][k]['denied']['blockerId'].startswith('s43.')
assert not b['faults']['head']['obs']['railProved']and b['faults']['pin']['obs']['locked']is None
assert not b['faults']['occupied']['request'] and b['faults']['occupied']['obs']['occupied']
assert b['faults']['late']['hit']['blockerId']=='late' and b['travel']['minMargin']>0 and b['travel']['deniedOccupiedThrow']
assert b['run'][2]['reason']=='OBSTACLE' and b['run'][2]['blockedBy']=='late' and b['run'][2]['v']==b['run'][-1]['v']==0
assert b['run'][-1]['reason']=='BRAKE'and b['run'][-1]['s']>48
assert a['walk'][1:]==b['walk'][1:] and a['walk'][0]!=b['walk'][0] and a['walk'][0]['stress']and b['walk'][0]['stress']
assert all(not q['missed']for q in b['walk'])and sum(q['progress']>=5.13 for q in b['walk'])==3
assert not a['walk'][0]['firstPredicate']and not b['walk'][0]['firstPredicate'] and b['walk'][2]['progress']<5.13
logs=raw['logs.json']
assert 'capsule missed main' in logs['turnout-1.log']and 'm02.s43.west.-1.0.19.0'in logs['turnout-2.log']
assert 'AssertionError [ERR_ASSERTION]: walk'in logs['turnout-6.log']
summary['fixture']={'supportEach':[sum(r[k]for r in b['support'])for k in ['wheels','capsuleSelected','capsules','exactSide']],
 'pair':p,'trajectory':b['travel'],'faults':{k:v['denied']['blockerId']if 'denied'in v else v['hit']['blockerId']for k,v in b['faults'].items()},
 'ordinaryWalkIdentical':True,'ordinaryEndM':[r['progress']for r in b['walk'][1:]],'offArmMain':b['support'][0]['firstHeadOffArm'],
 'forcedDownwardEndM':[a['walk'][0]['progress'],b['walk'][0]['progress']],'strictWalkGate':'FAIL'}
contact=raw['contacts.json']
assert contact['confirm']==[[key,[x['path']for x in t[key]['walk'][:3]]]for key in 'AB']
for k in 'AB':
 side=contact['right'][k]
 assert side['wallCriterion']==0 and side['ids']=={'m02.s43.west.-1.0.19.0':1860}and side['last10']=={'m02.s43.west.-1.0.19.0':200}
 assert side['final'][3]==[0,0,0]
 assert contact['forced'][k]['last10']=={'m02.s43.carrier.-1.0.19.0':200}
 assert contact['forced'][k]['wallCriterion']==0
assert contact['right']['divergence']==70 and contact['forced']['divergence']==0
summary['contact']={'rightFirstMotionDiffIndex':contact['right']['divergence'],'forcedFirstMotionDiffIndex':contact['forced']['divergence'],'rightIds':contact['right']['B']['ids'],'forcedLast10':contact['forced']['B']['last10']}
r=raw['paired.json']
for a,b in zip(r['A']['entries'],r['B']['entries'],strict=True):
 assert stable(a,['wall','thread','times'])==stable(b,['wall','thread','times'])
for mode in 'AB':
 result=summary['local'][mode]={}
 assert r[mode]['stats']['calls']==21504
 for phase in ['bare-step','motion']:
  ls=[o for o in r[mode]['entries']if o['phase']==phase]
  assert len(ls)==4 and all(len(o['times'])==56 and o['decision']['authorized']for o in ls)
  result[phase]={'thread':stats(o['thread']for o in ls),'wall':stats(o['wall']for o in ls),
   'totalPerTickWall':stats(sum(p)for o in ls for p in o['times']),'nativeStepWall':stats(p[1]for o in ls for p in o['times'])}
def improvement(u,v):return round(100*(1-v/u),2)
for phase in ['bare-step','motion']:
 s=summary['local'];s[phase+'Pct']=improvement(s['A'][phase]['thread']['sum'],s['B'][phase]['thread']['sum'])
for k in ['steps','pre','solves','timetable','warm','surfaceMove','caveMove']:
 ts=[summary['timing'][n][k]['thread']['sum']for n in ['A1','B','A2']]
 summary.setdefault('threadMsPct',{})[k]=dict(vsA1=improvement(ts[0],ts[1]),vsA2=improvement(ts[2],ts[1]),vsMean=improvement((ts[0]+ts[2])/2,ts[1]))
payload=(json.dumps(summary,ensure_ascii=False,indent=1)+'\n').encode()
if sys.argv[1:]==['--emit']:
 sys.stdout.buffer.write(payload)
else:
 assert not sys.argv[1:]and (d/'metrics.json').read_bytes()==payload
 print('Verified evidence including inherited seam and stress failure. Production HOLD. NOT RUN WebGL, hardware or full route.')
