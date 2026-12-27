"""Read the two actual Web runs. No mutation of pages, raw records or images."""
from pathlib import Path
import sys,json,hashlib,math,collections,subprocess
from PIL import Image
import numpy as np
assert __debug__
here=Path(__file__).resolve().parent
P,B,W=map(Path,sys.argv[1:4])
sides=sys.argv[4] if len(sys.argv)>4 else 'BA'
def read(p):return json.loads(p.read_bytes())
def digest(b):return hashlib.sha256(b).hexdigest()
def compact(v):return json.dumps(v,ensure_ascii=False,separators=(',',':'),sort_keys=True)
def d(v):return digest(compact(v).encode())
def snap(a):return {k:a[k] for k in ('n','frame','phase','full','queries','draw','tri','shape','body','local')}|{'fromPortM':a['jade']['markers'][2]-a['stock'][1][1],'speed':a['stock'][1][2],'wheels':a['jade']['wheels'],'oldJoints':a['jade']['oldJoints']}
def neq(x,y):return [k for k in set(x)|set(y) if x.get(k)!=y.get(k)]
def percent(a):return [round(sum(a)/len(a),4),round(sorted(a)[math.ceil(len(a)*.95)-1],4)] if a else None
ident=read(here/'identity.json')
data={};output={'order':'BA','status':'HOLD','units':'length m, speed m/s, timings for a 6-step Web callback in wall ms, not CPU or display FPS'}
for key in sides:
 p=P/('jade'+key);r=read(p/'report.json')
 path=p/'frames.jsonl'
 raw=path.read_bytes()
 rows=[json.loads(s) for s in raw.splitlines()]
 assert r['web']==ident['manifest'+key] and r['boot']==ident['launcher'+key]
 assert r['env']['offline'] and r['env']['quality']=='高' and r['env']['notPublic'] and r['env']['viewport']==[844,390,1]
 assert r['materials']['unique']==r['materials']['meshes']==6439 and r['materials']['triangles']==79908 and r['materials']['lights']==12
 assert r.get('errors',0)==0 and all(x[3] for x in r['touches'])
 assert all(q['n']==(i+2)*6 and q['fixed']==q['solves']==6 and q['frame']==i+1 for i,q in enumerate(rows))
 assert all(q['quality']==2 and not q['auto'] and q['shadow'] and q['width']==844 and q['height']==390 and q['weather']==0 and len(q['cam'])==33 for q in rows)
 assert all(q['buffers']==[True,True] and q['fleet']==[5,2] and q['total']==7784 and q['active']==106 and q['preserved']==8 and q['hp']==100 and q['rig'][:2]==[65,28] and q['body'][1]==1414 and not q['lost'] and not q['fallback'] and not q['block'] for q in rows)
 assert all(q['full']==sum(q['local'][:2])+1 for q in rows)
 assert all(not any(q['jade'][k] for k in ('firstFault','conflicts','gap','authorized','public')) and q['jade']['asset']=='33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868' for q in rows)
 assert all((q['capsule'] and q['ground'] and not q['busy']) if q['phase']=='walk' else (not q['capsule'] and q['busy']) for q in rows)
 moving=[q for q in rows if q['stock'][1][2]]
 assert all(q['phase']=='ride' and q['jade']['handed'] and q['jade']['device']['ready'] and q['jade']['retired']==23 and len(q['jade']['device']['readings'])==2 and all(all(v[k] for k in ['ready','locked','steel','seated']) for v in q['jade']['device']['readings']) for q in moving)
 shots={}
 for name,f in r['shots'].items():
  q=rows[f['frame']-1]
  assert f['n']==q['n'] and f['width']==844 and f['height']==390
  for kind in ('png','rgba'):assert digest((p/(name+'.'+kind)).read_bytes())==f[kind]
  shots[name]=snap(q)|{k:f[k] for k in ('png','rgba')}
 fixed=r.get('fixed',[])
 for a in fixed:
  assert digest((W/a['name']).read_bytes())==a['sha256']
 geom=json.loads(subprocess.check_output(['node',str(here/'geometry.mjs'),str(B),str(W),str(path)]))
 first=lambda test:next((q['n'] for q in rows if test(q)),None)
 tail=[q for q in rows if moving and q['n']>moving[-1]['n']]
 if tail:assert all(q['stock'][1]==tail[0]['stock'][1] and q['cart']==tail[0]['cart'] and q['xyz']==tail[0]['xyz'] for q in tail)
 if r['status']=='CAPTURED':
  assert len(tail)>=13 and geom['fourFrames']>0 and len(shots)==10
  assert r['count']==len(rows)
 assert geom['frames']==len(rows)
 result={k:r.get(k) for k in ['web','boot','observer','browser','checkpoint','env','start','end','status','truncated','errors','seen','materials','touches']}
 result.update(dict(frames=len(rows),steps=rows[-1]['n'],seconds=rows[-1]['n']/60,fullAfterInitial=rows[-1]['full']-1,sourceTrace=digest(raw),fixedLoaded=len(fixed),fixedLoadedDigest=d(fixed),phase=dict(collections.Counter(q['phase'] for q in rows)),colliderWindows=dict(collections.Counter(q['body'][0] for q in rows)),platform=first(lambda q:q['controls']['board'] and q['capsule'] and q['ground']),board=first(lambda q:q['phase']=='board'),ride=first(lambda q:q['phase']=='ride'),handed=first(lambda q:q['jade']['handed']),moving=first(lambda q:q['stock'][1][2]),movingFrames=len(moving),firstZero=tail[0]['n'] if tail else None,zeroSamples=len(tail),holdSteps=(tail[-1]['n']-tail[0]['n']) if tail else 0,travelM=rows[0]['stock'][1][1]-rows[-1]['stock'][1][1],maxWheelErrorM=max(q['jade']['errorM'] for q in rows),last=snap(rows[-1]),jadeLast={k:rows[-1]['jade'][k] for k in ['firstFault','wheels','oldJoints','pointCasts','pins','lockedReads','errorM','back','gap','conflicts','mode','authorized','public','handed','retired']},geometry=geom,shots=shots))
 if 'inside' in shots:
  inside=shots['inside'];result.update(brake=[[q['n'],snap(q)['speed'],round(snap(q)['fromPortM']-inside['fromPortM'],6)] for q in rows if q['n']>=inside['n'] and (not tail or q['n']<=tail[0]['n'])])
 output[key]=result;data[key]=rows
if set(sides)=={'A','B'}:
 a,b=output['A'],output['B'];A,C=data['A'],data['B'];N=min(len(A),len(C));u,v=A[:N],C[:N]
 mismatches=collections.defaultdict(list)
 for f,g in zip(u,v):
  for k in neq(f,g):
   if k not in ('ms','body'):mismatches[k].append(f['n'])
  assert f['body'][0]-g['body'][0]==3018
 assert a['checkpoint']==b['checkpoint'] and a['env']==b['env'] and a['materials']==b['materials']
 counts=lambda z:{k:d([q[k] for q in z]) for k in ['cam','xyz','cart','stock','jade','draw','tri','full','queries','local','shape']}
 def common(t):return [e for e in t['touches'] if e[0]<u[-1]['n']]
 paired={'frames':N,'steps':u[-1]['n'],'seconds':u[-1]['n']/60,'inputsThroughPenultimateFrame':common(a)==common(b),'inputsA':len(common(a)),'inputsB':len(common(b)),'sameMaterials':a['materials']==b['materials'],'sameFixedLoaded':a['fixedLoadedDigest']==b['fixedLoadedDigest'],'allDelta3018':True,'differences':{k:[len(n),n[:5]] for k,n in sorted(mismatches.items())},'lastA':snap(u[-1]),'lastB':snap(v[-1]),'A':counts(u),'B':counts(v)}
 def pixels(key,tag,kind):
  p=P/('jade'+key)/(tag+'.'+kind)
  if kind=='rgba':return np.frombuffer(p.read_bytes(),dtype=np.uint8).reshape(390,844,4)
  return np.asarray(Image.open(p).convert('RGBA'))
 def diff(tag,kind):
  x=pixels('A',tag,kind);y=pixels('B',tag,kind)
  assert x.shape==y.shape==(390,844,4) and np.ptp(x[:,:,:3])>0 and np.ptp(y[:,:,:3])>0
  delta=np.abs(x.astype(np.int16)-y);per=delta.max(axis=2)
  ys,xs=np.where(per[::-1] if kind=='rgba' else per)
  bounds=[int(xs.min()),int(ys.min()),int(xs.max()),int(ys.max())] if len(xs) else None
  return dict(boundsTopLeftInclusive=bounds,changed=int((per>0).sum()),gt1=int((per>1).sum()),gt8=int((per>8).sum()),max=int(delta.max()),meanAbsRGBA=float(delta.mean()))
 paired['pixels']={}
 for tag,f in a['shots'].items():
  if tag not in b['shots']:continue
  ix=f['frame']-1
  assert f['n']==b['shots'][tag]['n'] and u[ix]['cam']==v[ix]['cam']
  paired['pixels'][tag]={'n':f['n'],'rgba':diff(tag,'rgba'),'png':diff(tag,'png')}
 paired['timing']={}
 for label,test in [('all',lambda q:True),('beforeMove',lambda q:q['n']<216),('travel',lambda q:abs(q['stock'][1][2])==1.15),('stopped',lambda q:q['n']>216 and not q['stock'][1][2])]:
  paired['timing'][label]={}
  for k,z in zip('AB',[u,v]):
   w=[f for f in z if test(f)]
   paired['timing'][label][k]=dict(count=len(w),**{name:percent([q['ms'][j] for q in w]) for j,name in enumerate(['frame','simulation','solver','render'])})
 output['paired']=paired
print(json.dumps(output,indent=2,ensure_ascii=False))
