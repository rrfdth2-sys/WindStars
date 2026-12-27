"""Independent CSV replay audit for M02-66. Standard library Python 3.10+ only."""
import csv,io,gzip,hashlib,math,json,sys,itertools,collections,copy
from pathlib import Path
if not __debug__:raise RuntimeError('assertions required')
BASE=Path(__file__).resolve().parent
RUNS=['one','three']
SAFE=(-62.161033630371094,31.243931427001954,-202.97425842285156)
HIGH=(-94.55598900613522,29.0568,-194.12351106938866)
def load(p):return json.loads(p.read_bytes())
def sha(b):return hashlib.sha256(b).hexdigest()
def xz(p):return p[0],p[2]
def dxz(p,q):return math.dist(xz(p),xz(q))
def fmt(v):return round(v,9)
def csvrows(p,files):
 for item in files:
  b=(p/item['file']).read_bytes()
  assert len(b)==item['bytes'] and sha(b)==item['sha256'],item['file']
  raw=gzip.decompress(b);assert sha(raw)==item['plainSha256']
  data=list(csv.DictReader(io.StringIO(raw.decode())))
  assert len(data)==item['count']
  yield from data
def survey(p):
 m=load(p/'survey.json')
 assert m['n']==48 and m['inc']==.025 and (m['x0'],m['z0'])==(-87.5,-185.8)
 points={}
 for r in csvrows(p,m['archive']):
  i,j=int(r['i']),int(r['j']);assert (i,j) not in points
  points[i,j]=tuple(float(r[k]) for k in ['y','normalY','shape','blocked','wet','landY'])
 assert len(points)==18753 and set(points)==set(itertools.product(range(141),range(133)))
 assert sum(v[3]for v in points.values())==m['blocked']==2892 and sum(v[4]for v in points.values())==0
 def pair(j,i):
  a,b=points[i,j],points[i+1,j]
  return dict(z=fmt(m['z0']+j*.025),x=fmt(m['x0']+i*.025),y0=a[0],y1=b[0],normal0=a[1],normal1=b[1],
      stepM=fmt(a[0]-b[0]),blocked=[int(a[3]),int(b[3])])
 probes=[pair(j,i) for j,i in [(48,70),(56,74),(64,80),(66,79),(72,72),(80,62)]]
 assert abs(probes[2]['stepM']-.0521)<.0002 and not any(probes[2]['blocked'])
 return {'count':len(points),'wet':0,'blockedAtSurveyPose':m['blocked'],'pairs':probes},points
def readrun(p):
 m=load(p/'run.json');pins=load(p/'pins.json')
 rows=[]
 for d in csvrows(p,m['files']):
  r={k:(None if v=='' else v if k in ['leg','anim','surface','layer','hits','castSurface'] else float(v))for k,v in d.items()}
  r['p']=[r[k]for k in 'xyz'];r['n']=int(r['n']);rows.append(r)
 assert pins['observer']['yard.mjs']==m['nativeDriver'] and pins['source']==m['source']=='c904e5237d2bdf7475369a4d2f63e4f299c8aaa3604ed359727206854fd96513'
 assert pins['runtime']=='056657a817c8d2ccd6a0942f0b09e3c93abc599b943dadbb40014b19e499a91c' and pins['files']==854 and pins['runtimeFiles']==120
 return rows,m
def validate(r,m):
 assert len(r)==m['ticks']==m['solves']==sum(t[2]for t in m['ledger']) and m['buttonsPressed']==m['stockMovedM']==0
 assert m['run'] in RUNS and m['commands'][-1]==['finish'] and all(z[0]in ('finish','walk','still','ramp','survey')for z in m['commands'])
 assert m['nativeDriver']=={'one':'47aec065455dd2d344fc500a8bba81daea83adc7d3024a4c79f5ca42a0ff5fd0','three':'bd94948f4a14c15408ea7ca625cc64e8294c3aabb144833f1e6403e89e70c37b'}[m['run']]
 for n,t in enumerate(r,1):
  assert n==t['n']==t['solves'] and all(math.isfinite(v)for v in t.values()if isinstance(v,float))
  assert t['grounded']==t['computed']==1-t['air'] and t['grounded'] in (0,1)
  assert t['hp']==100 and t['dry']==t['capsule']==t['buffers']==1 and t['overlap']==0
  assert t['active']==106 and t['oldKeys']==8 and t['tideCall']+t['coachCall']<=1
  assert t['headRayM']==5 and .30<min(t[k]for k in ('east','west','north','south'))<=2
  assert .8<t['normalY']<=1.00001 and -.001<t['y']-t['floorY']<.32
  assert t['stepM']<.11 and t['stepM']>=0 and math.hypot(t['stickX'],t['stickY'])<=1.00001
  assert t['surface'] in {'terrain','mesh','board',*('exit.'+str(i)for i in range(7))}
  if m['run']=='three':
   assert 0<t['castDownM']<.1 and t['castUpM']>=3.27999 and 0<t['minUpperM']<=1
   assert t['castSurface'] in {'terrain','mesh','board',*('exit.'+str(i)for i in range(7))}
  else:assert t['castDownM']==t['castUpM']==t['minUpperM']==None
  if n>1:
   assert abs(t['stepM']-math.dist(t['p'],r[n-2]['p']))<4e-9
   assert abs(t['y']-r[n-2]['y'])<.1
  if n>48:assert abs(t['vy'])<=.327001 and t['anim']!='fall'
 for e in m['tape']:
  t=r[e['n']-1];assert e['p']==t['p'] and e['ground']==t['grounded']
  assert e['station']==[t['coachCall'],t['tideCall']] and e['dry'] and e['stand'] and e['ground']
  assert abs(e['floorY']-t['floorY'])<1e-6
  if t['coachCall']:assert e['coach']==[False,False,False,'召唤客车','function']
  if t['tideCall']:assert e['tide']==[False,False,False,'召唤潮汐矿车','function']
 assert [t['n']for t in r if t['air']]==({'one':[1,2,3,5488],'three':[1,2,3,2489,3811,3812]}[m['run']])
 assert m['tape'][-1]['n']==len(r) and m['tape'][-1]['id']=='finish'
 assert dxz(r[47]['p'],HIGH if m['run']=='one'else SAFE)<.10
 assert r[47]['tideCall'if m['run']=='one'else'coachCall']==1
 return {t['id']:t['n']for t in m['tape']}
def groups(a,test):
 return [list(g) for k,g in itertools.groupby(a,test) if k]
def record(t):
 return {'n':t['n'],'p':t['p'],'ground':int(t['grounded']),'vy':t['vy'],'floorY':t['floorY'],'ny':t['normalY'],
   'centerGapM':fmt(t['y']-t['floorY']),'castDownM':t['castDownM'],'surface':t['surface'],'castSurface':t['castSurface'],'hits':t['hits']}
def airgroup(r,u):
 first,last=u[0]['n'],u[-1]['n'];a=r[first-2:last+1];assert a[0]['grounded'] and a[-1]['grounded']
 peak=a[0]['y'];fall=0
 for t in a:
  peak=max(t['y'],peak);fall=max(fall,peak-t['y'])
 return {'steps':[first,last],'ms':fmt(len(u)*1000/60),'maxDrawdownToGroundM':fmt(fall),
   'netHeightChangeM':fmt(a[-1]['y']-a[0]['y']),'samples':[record(v)for v in a]}
def measure(r,start,end):
 a=r[start:end];before=r[start-1];assert before['grounded'] and a[-1]['grounded']
 pairs=list(zip([before]+a,a))
 dist=sum(math.dist(t['p'],u['p']) for t,u in pairs)
 horiz=sum(dxz(t['p'],u['p']) for t,u in pairs)
 rise=[(u['y']-t['y'],u['n']) for t,u in pairs]
 drop,n=min(rise);maxup,u=max(rise);peak=before;down=(0,start,start)
 for t in a:
  if t['y']>peak['y']:peak=t
  down=max(down,(peak['y']-t['y'],peak['n'],t['n']))
 falling=groups(rise,lambda q:q[0]<0)
 ramp=max([(sum(-t[0]for t in block),block[0][1],block[-1][1])for block in falling] or [(0,0,0)])
 ag=[airgroup(r,g)for g in groups(a,lambda q:q['air'])]
 use=sum(int(t['air']) for t in a)
 slope=min((t['normalY'],t['n'])for t in a)
 ray=max((t['y']-t['floorY'],t['n'])for t in a)
 side=min((t[k],t['n'],k)for t in a for k in ['east','west','north','south'])
 k=any(t['castDownM'] is not None for t in a)
 maxstep=max((math.dist(t['p'],u['p']),u['n'])for t,u in pairs)
 return {'start':start,'end':end,'from':before['p'],'to':a[-1]['p'],'ticks':len(a),'timeS':fmt(len(a)/60),
   'distanceM':fmt(dist),'horizontalM':fmt(horiz),'averageMps':fmt(dist*60/len(a)),'maxMeasuredMps':fmt(maxstep[0]*60),'maxMeasuredXZ_Mps':fmt(max(dxz(t['p'],u['p'])for t,u in pairs)*60),
   'maxGameXZ_Mps':fmt(max(math.hypot(t['vx'],t['vz'])for t in a)),'minGameVy':min(t['vy']for t in a),
   'maxStepM':[fmt(maxstep[0]),maxstep[1]],'singleDropM':[fmt(-drop),n],'singleRiseM':[fmt(maxup),u],
   'highestY':max(t['y']for t in [before]+a),'lowestY':min(t['y']for t in [before]+a),'totalDescentM':fmt(sum(-v for v,i in rise if v<0)),
   'longestVerticalDropM':[fmt(ramp[0]),*ramp[1:]],'highestToLaterLowM':[fmt(down[0]),*down[1:]],
   'grounded':len(a)-use,'air':use,'groundedS':fmt((len(a)-use)/60),'airS':fmt(use/60),'airIntervals':ag,
   'maxAirFallM':max([v['maxDrawdownToGroundM']for v in ag]+[0]),'allGrounded':not use,
   'maxSlopeDeg':fmt(math.degrees(math.acos(slope[0]))),'minNormalY':slope[0],'slopeAt':slope[1],
   'maxRayGapM':fmt(ray[0]),'maxRayGapAt':record(r[ray[1]-1]),'minRayGapM':fmt(min(t['y']-t['floorY']for t in a)),
   'minSideRayM':side,'minHeadRayM':min(t['headRayM']for t in a),'overlaps':sum(int(t['overlap'])for t in a),
   'maxCastDownM':max(t['castDownM']for t in a) if k else None,'minCastUpM':min(t['castUpM']for t in a) if k else None,
   'upperSweepM':min(t['minUpperM']for t in a) if k else None,'surfaceCounts':dict(collections.Counter(t['surface']for t in a))}
def platform(r,start,stop,tag):
 a=r[start:stop];p=r[start-1]['p'];goal=SAFE if tag=='coachCall' else HIGH
 assert len(a)==48 and all(t[tag] and t['grounded'] and t['dry'] and t['capsule'] and not t['overlap'] and t['normalY']>=.99999 and t['stickX']==t['stickY']==0 for t in a)
 h=max(dxz(p,t['p']) for t in a);v=max(abs(p[1]-t['y']) for t in a)
 assert h<.001 and v<.001 and dxz(p,goal)<.10
 return {'first':start+1,'last':stop,'button':tag,'readyTicks':48,'maxDriftXZ':fmt(h),'maxDriftY':fmt(v),'offsetXZ':fmt(dxz(p,goal)),'lastSample':record(a[-1])}
def rejected(r,m):
 tests=[('x',-83.0),('grounded',0),('n',899),('solves',999),('air',1),('dry',0),('overlap',1),('active',7784),('buffers',0),('oldKeys',7),('capsule',0),('hp',90),('headRayM',1.5),('normalY',.1),('stepM',.6),('vy',-3),('air',.5),('south',.03)]
 if m['run']=='three':tests.extend([('castDownM',.4),('minUpperM',0)])
 for k,v in tests:
  z=copy.copy(r);z[100]=r[100].copy();z[100][k]=v
  if k=='x':z[100]['p']=[v,*z[100]['p'][1:]]
  try:validate(z,m)
  except AssertionError:continue
  raise AssertionError('failed to reject '+k)
 for k,v in [('buttonsPressed',1),('stockMovedM',2)]:
  try:validate(r,m|{k:v})
  except AssertionError:continue
  raise AssertionError('failed to reject '+k)
 z=copy.copy(r);z[-1]=r[-1]|{'tideCall':0}
 try:validate(z,m)
 except AssertionError:return len(tests)+3
 raise AssertionError('failed to reject missing access')
def main():
 out={'survey':survey(BASE/'one')[0],'runs':{},'sections':{},'endpoints':{},'rejected':{}}
 for name in RUNS:
  r,m=readrun(BASE/name);b=validate(r,m)
  out['rejected'][name]=rejected(r,m)
  out['runs'][name]={'total':len(r),'initialAir':[t['n']for t in r[:48]if t['air']],'rawSha256':m['rawSha256']}
  if name=='one':
   pairs=[('reverse','ready','safe'),('forward','safe-held','High')]
   endpoints=[('silver','safe','safe-held','coachCall'),('high','High','high-held','tideCall')]
  else:
   pairs=[('variant','ready','High'),('slowOut','high-held','outCorner'),('slowIn','corner-held','inHigh')]
   endpoints=[('variant','High','high-held','tideCall'),('recheck','inHigh','recheck-held','tideCall')]
   assert b['corner-held']-b['outCorner']==24 and all(t['grounded'] for t in r[b['outCorner']:b['corner-held']])
  for k,fr,to in pairs:
   section=measure(r,b[fr],b[to]);out['sections'][k]=section
   assert section['maxAirFallM']<.006 and section['overlaps']==0
   print(k,section['distanceM'],section['ticks'],section['air'],section['maxAirFallM'])
  for k,fr,to,button in endpoints:out['endpoints'][k]=platform(r,b[fr],b[to],button)
 assert [out['sections'][k]['air'] for k in ('reverse','forward','variant','slowOut','slowIn')]==[0,1,1,0,2]
 assert not load(BASE/'two-hold.json')['completedWalk'] and load(BASE/'two-hold.json')['archivedSteps']==0
 if '--write' in sys.argv:(BASE/'audit.json').write_text(json.dumps(out,indent=2,ensure_ascii=False,allow_nan=False)+'\n')
 assert json.loads(json.dumps(out))==load(BASE/'audit.json')
 print('Verified 6041 + 4418 steps, 18753 samples, four 48-step holds. Rejected',sum(out['rejected'].values()),'in-memory changes.')
if __name__=='__main__':main()

