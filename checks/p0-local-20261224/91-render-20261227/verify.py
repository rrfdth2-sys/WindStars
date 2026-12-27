"""Independent replay of recorded numeric evidence. Exits nonzero on mismatches, including single-pixel deltas.
No game, network, private inputs, timing simulation or nonstandard Python package is required.
"""
from collections import Counter,defaultdict
from pathlib import Path
import json,math,statistics,hashlib,sys,copy
from survey import stats
from pack import unpack
if not __debug__:raise SystemExit('assertions required')
here=Path(__file__).resolve().parent
def read(k):return json.loads((here/(k+'.json')).read_bytes())
def sha(k):return hashlib.sha256((here/k).read_bytes()).hexdigest()
def entries(rows,key):return [r['value'] for r in rows if r['key']==key]
def one(rows,key):
 result=entries(rows,key)
 assert len(result)==1,key
 return result[0]
def same(a,b,label):assert a==b,(label,a,b)
def summary(vals):
 n=len(vals)
 return dict(n=n,mean=round(statistics.mean(vals),4),median=round(statistics.median(vals),4),p95=round(sorted(vals)[math.ceil(.95*n)-1],4))
def validateBuild():
 raw=unpack(here/'survey.raw.json')
 same(stats(raw),read('selection'),'baseline draw survey')
 base=read('inputs')
 assert raw['entry']['expected']==base['original']
 for k in ['on','off','reverse']:
  a=read(k)
  for key in ('commit','baseline','original','launcher69','sourceFiles','recipe','fixed','runtime','bindings','versions','sourceReceiptBlob','webReceiptBlob'):
   same(a[key],base[key],k+' '+key)
  assert a['mode']==k and a['patch']==sha('static91.patch') and a['inverse'] and a['originalIntact'] and a['verified']
  assert a['webCount']==100 and a['flags']==34+(k=='on')
  if k=='on':assert a['typechecked'] and a['sameWeb']>=70 and a['web']!=a['original']
  else:assert a['sameWeb']==100 and a['web']==a['original'] and a['launcher']==a['launcher69']
  if k=='reverse':assert a['source']==a['baseline'] and a['filesAfter']==849
  else:assert a['source']==read('on')['source'] and a['filesAfter']==850
 guards=read('guards')
 assert guards['disposed'] and guards['exceptionRestored'] and guards['count']==214
 ts=(here/'static91.patch').read_text().split('+++ b/src/world/p0-static91.ts\n')[1].splitlines()[1:]
 same(hashlib.sha256(('\n'.join(x[1:] for x in ts)+'\n').encode()).hexdigest(),guards['source'],'tested source')
 return raw
def checkedRoots():
 d=unpack(here/'survey.raw.json')
 table={o[0]:o for o in d['meta'] if o[2]=='mine-lanterns'}
 # These are the observed groups in this exact build, not runtime selection by ID.
 # First mount produces 18 consecutive roots. Second produces 10 after the intervening meshes.
 cells={k:tuple(map(int,nm.split('/')[1:])) for k,nm,p,n in d['lampRoots']}
 assert sorted(cells)==list(range(2070,2160,5))+list(range(2231,2281,5))
 blocks={}
 for mount,keys in enumerate([sorted(cells)[:18],sorted(cells)[18:]]):
  lo=[min(xs) for xs in zip(*(cells[k] for k in keys))]
  for k in keys:blocks[k]=(mount,*((u-v)//3 for u,v in zip(cells[k],lo)))
 return table,blocks
TABLE,BLOCKS=checkedRoots()
def inspectGroups(v):
 order=defaultdict(list);instances=0
 for calls,n,ids in v['groups']:
  sig=set();tri=0
  for i in ids:
   a=TABLE[i];root=a[1]
   sig.add((BLOCKS[root],i-root,a[6],a[7],a[12],a[13],a[14],a[15],a[16],a[17],a[19]))
   tri+=a[18]*(12 if a[10]=='BoxGeometry' else 32)
   instances+=a[18];order[root].append(i-root)
  same(len(sig),1,'installation, space, geometry and material')
  same(n,tri,'sum of original instance triangles')
 same(instances,v['instances'],'actual instance count')
 return dict(order)
def extract(v):
 assert not v['issues'] and not v['late']
 n=0;flat=[];t=0;packed=0
 for calls,tri,ids in v['groups']:
  assert calls==1 and len(ids)>0
  flat+=ids;n+=1;t+=tri;packed+=len(ids)>1
 assert len(flat)==len(set(flat))
 same([n,t,packed],[v['lamps'],v['lampTri'],v['batches']],'expanded lamp counters')
 assert v['otherDraws']+v['lamps']==v['draw']
 return flat
surveyRaw=unpack(here/'survey.raw.json')
spheres={item[0]:item[1:] for item in surveyRaw['lampData']}
assert set(spheres)==set(TABLE) and len(spheres)==112
def frustum(camera):
 # Column-major WebGL. Rigid camera inverse followed by projection.
 # Recover six normalized clip planes without any batch or runtime culler.
 w=camera[:16];proj=camera[16:32];mask=camera[32]
 assert w[3::4]==[0,0,0,1]
 R=[w[i:i+3] for i in (0,4,8)]
 for i,col in enumerate(R):
  for j,col2 in enumerate(R):
   delta=sum(a*b for a,b in zip(col,col2))-(i==j)
   assert abs(delta)<1e-9,(i,j,delta)
 offset=w[12:15]
 worldToEye=[row+[-sum(x*y for x,y in zip(row,offset))] for row in R]+[[0,0,0,1]]
 clip=[[sum(proj[k*4+i]*worldToEye[k][j] for k in range(4)) for j in range(4)] for i in range(4)]
 planes=[]
 for axis in range(3):
  for sign in [-1,1]:
   plane=[clip[3][j]+sign*clip[axis][j] for j in range(4)]
   norm=math.sqrt(sum(z*z for z in plane[:3]))
   planes.append([q/norm for q in plane])
 visible=[];margin=1e9
 for k,(x,y,z,r) in spheres.items():
  dist=min(a*x+b*y+c*z+d+r for a,b,c,d in planes)
  margin=min(abs(dist),margin)
  if dist>=0 and TABLE[k][15]&mask:visible.append(k)
 return sorted(visible),margin
def expected(ids):
 rows=[[i,TABLE[i][6],TABLE[i][7],TABLE[i][18],TABLE[i][19]] for i in sorted(ids)]
 return hashlib.sha256(json.dumps(rows,separators=(',',':')).encode()).hexdigest()
def comparePass(x,y,key):
 u,v=x[key],y[key]
 oa,ob=extract(u),extract(v)
 same(sorted(oa),sorted(ob),'original lamp ids')
 assert u['batches']==0
 same(u['set'],expected(oa),key+' survey geometry/material/count/color digest')
 if 'camera' in u and key!='shadow':
  accepted,margin=frustum(u['camera'])
  same(accepted,sorted(oa),key+' independent test of original source spheres')
  assert margin>1e-8
 else:
  assert not oa and not ob
  margin=None
 for k in ['set','tri','otherDraws','instances','lampTri','camera']:
  same(u.get(k),v.get(k),x['tag']+' '+key+' '+k)
 assert u['draw']-v['draw']==u['lamps']-v['lamps']>=0
 if u['draw'] and key!='shadow':
  assert 'signature' in u and 'signature' in v
  for k in ['nodes','skin','instanceBytes','instancesAndColors','materialCount']:
   same(u['signature'][k],v['signature'][k],key+' original '+k)
 if key=='shadow':same(u['otherOrder'],v['otherOrder'],'shadow sequence')
 tris={ids[0]:n for calls,n,ids in u['groups']}
 for _,n,ids in v['groups']:same(n,sum(tris[i] for i in ids),'source triangles')
 same(inspectGroups(u),inspectGroups(v),'order within each original lantern cell')
 return dict(before=u['draw'],after=v['draw'],removed=u['draw']-v['draw'],sourceDraws=u['lamps'],
   targetDraws=v['lamps'],instances=u['instances'],tri=u['tri'],lampTri=u['lampTri'],batches=v['batches'],minAbsoluteSphereMargin=margin)
def checkFrame(x,y,diffs):
 for k in ['tag','actor','settings','eye','input','post','memory']:same(x[k],y[k],k)
 tag=x['tag']
 assert x['settings']==[2 if tag=='high' else 1,0,False,False,False,False,'21.85' if tag=='night' else '10.35',1,1]
 for a in [x,y]:
  t=a['trace']
  assert t['pins'] and not t['fallback'] and t['active']==106 and t['steps']==t['solverCalls']==6
  assert a['actor'][2]==1414 and a['actor'][5:]==[7784,106,True,'L0']
  for k in ('draw','tri'):same(sum(a[p][k] for p in ['main','mirror','shadow','post']),t[k],tag+' '+k)
  assert a['post']==({'draw':1,'tri':2} if tag=='high' else {'draw':0,'tri':0})
 same({k:v for k,v in x['trace'].items() if k!='draw'},{k:v for k,v in y['trace'].items() if k!='draw'},'game trace')
 out={'tag':tag,'drawA':x['trace']['draw'],'drawB':y['trace']['draw'],'tri':x['trace']['tri'],'post':x['post']['draw']}
 for key in ['main','mirror','shadow']:
  out[key]=comparePass(x,y,key)
 assert out['shadow']['removed']==0
 assert set(x['images'])==set(y['images'])==({'main','shadow','mirror'} if x['mirror']['draw'] else {'main','shadow'})
 for k,im in x['images'].items():
  ref=y['images'][k];p=diffs[tag+'/'+k]
  assert im['width']*im['height']==p['n'] and im['varied']>0 and ref['varied']>0
  assert im['width']==ref['width'] and im['height']==ref['height']
  assert (im['sha']==ref['sha'])==(p['count']==0)
  assert (p['count']==0)==(p['max']==p['channels']==p['total']==0)
  assert 0<=p['count']<=p['n'] and p['count']<=p['channels']<=4*p['count']
  assert 0<=p['max']<=255 and p['channels']<=p['total']<=p['channels']*p['max']
  assert p['max']<=p['total'] and (not p['count'] or p['max']>0)
  if k=='main':assert [im['width'],im['height']]==[1280,720]
 if tag.startswith('fixture'):
  for v in [x,y]:
   for key in ['main','mirror']:
    samples=[r for r in v['samples'] if r[0]==key]
    assert len(samples)==v[key]['lamps'] and all(h in [0,1] for _,_,h in samples)
  out['queryComparisons']={}
  for key in ['main','mirror']:
   # A separate query for every original draw, versus one for an entire batch.
   before=[r for r in x['samples'] if r[0]==key];after=[r for r in y['samples'] if r[0]==key]
   original={ids[0]:h for (_,_,ids),(_,_,h) in zip(x[key]['groups'],before)}
   for (_,_,ids),(_,pooled,h) in zip(y[key]['groups'],after):
    same(bool(pooled),len(ids)>1,'query kind')
    same(bool(h),any(original[i] for i in ids),'depth sample OR')
   out['queryComparisons'][key]=dict(matching=len(after),passed=sum(a[2] for a in after),
                        passedPools=sum(a[2] for a in after if a[1]))
  out['samples']=[dict(tested=len(a['samples']),passed=sum(j[2] for j in a['samples']),passedPools=sum(j[2] for j in a['samples'] if j[1])) for a in [x,y]]
 return out
def discrepancy(X,Y):
 # An unequal digest is a hard stop, even when the baseline repeat is itself unstable.
 # Report mismatches explicitly rather than aborting before the rest of the comparisons.
 diffs=defaultdict(list);counts=Counter()
 def check(path,label,u,v):
  counts[label]+=1
  if u!=v:diffs[label].append(path)
 assert len(X)==len(Y)
 for x,y in zip(X,Y):
  same(x['tag'],y['tag'],'frame')
  same(set(x['images']),set(y['images']),'targets')
  for key in x['images']:
   path=x['tag']+'/'+key
   check(path,'pixelBuffer',x['images'][key]['sha'],y['images'][key]['sha'])
   check(path,'nonLampDrawSequence',x[key]['otherOrder'],y[key]['otherOrder'])
   if key=='shadow':continue
   u,v=x[key]['signature'],y[key]['signature']
   same(set(u),set(v),'scene signature fields')
   for k in u:check(path,k,u[k],v[k])
 return dict(comparisons=dict(counts),mismatchCounts={k:len(diffs[k]) for k in counts},
             mismatches={k:d for k,d in diffs.items() if d})
def verify(A,B,partial):
 receipt=read('on')
 armInfo=[]
 for i,r in enumerate((A,B)):
  a,b=one(r,'begin'),one(r,'end')
  assert a['empty'] and a['fresh'] and a['offline'] and a['isolatedContext'] and a['nodes']==14663 and a['boot']==6
  assert 'SwiftShader' in a['gpu'] and a['source']==112 and a['web']==b['web']==100
  assert a['expected']==b['expected']==receipt['web' if i else 'original']
  assert a['launcherHash']==b['launcherHash']==receipt['launcher' if i else 'launcher69']
  assert b['errors']==[] and b['entry']=='https://appassets.androidplatform.net/index.html'
  assert (a['pools']>0)==(i==1)
  armInfo.append({k:a[k] for k in ['start','nodes','pools','source','poolBytes','browser','web','seen','gpu']}|{'end':b['end']})
 assert armInfo[0]['end']<=armInfo[1]['start']
 assert armInfo[1]['pools']==90 and armInfo[1]['poolBytes']==337256
 for k in ['browser','gpu','web','nodes','seen','source']:same(armInfo[0][k],armInfo[1][k],k)
 same(entries(A,'settings'),entries(B,'settings'),'menu')
 frames=entries(A,'frame');other=entries(B,'frame')
 tags=['meadow','right','left','back','walk','night','high','fixture-near','fixture-facing','fixture-hall','edge-in','edge-out','follow']
 same([f['tag'] for f in frames],tags,'coverage')
 same([f['trace']['serial'] for f in frames],list(range(1,len(tags)+1)),'serial')
 assert len(other)==len(tags) and all(frames[i]['input'][-1][0]=='pointermove' for i in [1,2,3])
 assert frames[1]['eye']!=frames[2]['eye'] and frames[3]['eye']!=frames[2]['eye']
 assert frames[4]['actor'][0]!=frames[3]['actor'][0]
 assert frames[-3]['eye'][:3]==[0,36,162.99] and frames[-3]['mirror']['draw']
 assert frames[-2]['eye'][:3]==[0,36,163.01] and not frames[-2]['mirror']['draw']
 assert len(partial)==3
 for i,p in enumerate(partial):
  for k in ['tag','actor','trace','eye','input','settings']:same(p[k],frames[i][k],'interrupted repeat '+k)
  for key in ('main','mirror','shadow'):
   for k in ['groups','tri','camera','set','draw']:
    same(p[key][k],frames[i][key][k],'interrupted repeat '+key+' '+k)
 diffs={r['k']:r for r in entries(B,'pixels')}
 assert len(diffs)==len(entries(B,'pixels'))==sum(len(f['images']) for f in frames)
 rows=[checkFrame(x,y,diffs) for x,y in zip(frames,other)]
 assert rows[0]['drawA']==4519 and rows[0]['drawA']-rows[0]['drawB']>=100
 assert rows[0]['main']['instances']==rows[0]['mirror']['instances']==1150
 assert rows[2]['main']['instances']==0 and rows[3]['main']['instances']==1150
 total={k:sum(d[k] for d in rows) for k in ['drawA','drawB','tri','post']}
 for key in ('main','mirror','shadow'):total[key]={k:sum(row[key][k] for row in rows) for k in rows[0][key] if k!='minAbsoluteSphereMargin'}
 image={k:dict(buffers=len(v),pixels=sum(d['n'] for d in v),changed=sum(d['count'] for d in v),max=max(d['max'] for d in v)) for k in ['main','mirror','shadow'] if (v:=[d for d in diffs.values() if d['k'].endswith('/'+k)])}
 native=[]
 for records in [A,B]:
  seq=one(records,'realtime')
  assert len(seq)==14 and all(r['active']==106 and r['pins'] and not r['fallback'] and r['steps']==r['solverCalls'] for r in seq)
  assert all(r['serial']==seq[0]['serial']+i for i,r in enumerate(seq))
  native.append({k:summary([f[k] for f in seq]) for k in ['raf','render','sim','frame','draw','tri']})
 nDiff=sum(v['changed'] for v in image.values())
 sameSteps=[]
 for x,y in zip(one(A,'realtime'),one(B,'realtime')):
  for k in ['steps','ownerSteps','solverCalls','serial','tri','active','pins','fallback']:
   same(x[k],y[k],'realtime '+k)
  sameSteps.append(x['draw']-y['draw'])
 assert len(sameSteps)==14 and set(sameSteps)=={122}
 ab=discrepancy(frames,other);aa=discrepancy(partial,frames[:len(partial)])
 assert ab['mismatchCounts']['pixelBuffer']==sum(d['count']>0 for d in diffs.values())
 gate=not ab['mismatches'] and not aa['mismatches'] and not nDiff
 def pairs(q):
  return {k:sum(f[k] for f in q) for k in ['drawA','drawB','tri']}
 change={k:{f:d[f] for f in ['count','channels','max','total']} for k,d in diffs.items() if d['count']}
 distances=[f[k]['minAbsoluteSphereMargin'] for f in rows for k in ['main','mirror'] if f[k]['minAbsoluteSphereMargin'] is not None]
 assert len(distances)==24
 qs=[stats for f in rows for stats in f.get('queryComparisons',{}).values()]
 return dict(status='HOLD',baseline=receipt['commit'],sphereChecks=len(distances)*len(spheres),closestPlaneMargin=min(distances),
   queryComparisons={k:sum(v[k] for v in qs) for k in ('matching','passed','passedPools')},arms=armInfo,pairs=len(frames),stepsEach=sum(f['trace']['steps'] for f in frames),
   matchingCameraAndSettings=True,matchingSubmittedLanternMembers=True,matchingLanternSourcesAtDraw=True,
   matchingOriginalInstanceArraysAndColors=True,matchingShadowSequence=True,
   wholeSceneEquivalentProven=gate,strictGate='PASS' if gate else 'FAIL',baselineRepeat=aa,pairedDigests=ab,
   pixelDifferences=change,firstSevenGameViews=pairs(rows[:7]),nativeDrawReduction=sameSteps,
   renderTargets=image,changedPixels=nDiff,total=total,measurements=rows,browserDriven=native,
   overheadNote='14 intervals each, SwiftShader wall times; no hardware FPS conclusion.')
if __name__=='__main__':
 validateBuild()
 a,b,part=[unpack(here/(n+'.raw.json')) for n in ['A','B','partial-A']]
 result=verify(a,b,entries(part,'frame'))
 print(json.dumps(result,indent=2))
 if result['strictGate']!='PASS':sys.exit(2)
