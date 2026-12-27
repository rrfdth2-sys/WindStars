"""Cross-check the published route, old failure and geometric witnesses offline."""
from verify66 import BASE,sha,fmt,xz,dxz,load,readrun,SAFE,HIGH
from pathlib import Path
import hashlib,csv,sys,json,math,xml.etree.ElementTree as ET
if not __debug__:raise RuntimeError("assertions required")
old=load(BASE/'baseline62.json')
a=load(BASE/'audit.json')
c=load(BASE/'clearance.json')
w=load(BASE/'protected.json')
st=load(BASE/'stage1-readback.json')
assert old['commit']=='7137dd797cf1818c2bdb02b0e7a22c3ffc806d60'
f=old['steps']['forward'];assert tuple(f['start'])==SAFE and f['air']==145 and not f['allGrounded']
assert f['intervals']==[[6587,6729],[6734,6735]] and f['example']['n']==6642
g=old['steps']['reverse'];assert g['air']==1 and not g['allGrounded'] and g['intervals']==[[10922,10922]]
assert tuple(c['reference']['station'])==HIGH and len(w['reference'])==10
assert st['head']=='ae2bd5ba8ea8a680afbe7edbd5b28e459fbde9d2' and len(st['read'])==len(st['files'])==31
for name in st['read']:
 h=st['files'][name];b=(BASE/name).read_bytes()
 if name=='DEVELOPMENT_PROGRESS.md':b=b[:h['bytes']]
 assert sha(b)==h['sha256'] and hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==h['sha']
tree=ET.parse(BASE/'route.svg')
assert all(t.tag.split('}')[-1] in {'svg','title','desc','style','path','text','circle','rect','defs','g','clipPath'} for t in tree.iter())
assert '107.937' in ''.join(tree.getroot().itertext())
turns=list(csv.DictReader((BASE/'waypoints.csv').open()))
assert len(turns)==54
corner=max(c['overview']['apr'],key=lambda p:p[0])
target=f['example']['p']
out={'oldStep':6642,'oldXYZ':target,'cornerXYZ':corner,'sections':{}}
if '--from-old' in sys.argv:
 from scipy.spatial import cKDTree
 p=Path(sys.argv[sys.argv.index('--from-old')+1])
 b=b''.join(z.read_bytes()for z in sorted((p/'private/two').glob('steps-*local.jsonl')))
 assert sha(b)==f['oldRawSha256']
 oldpath=[json.loads(t) for t in b.splitlines()[f['from']-1:f['to']]]
 assert oldpath[0]['p']==f['start'] and oldpath[-1]['p']==f['end']
 K=cKDTree([xz(t['p'])for t in oldpath])
else:cached=load(BASE/'detour.json')
for tag,names in [('one',['reverse','forward']),('three',['variant','slowOut','slowIn'])]:
 r,m=readrun(BASE/tag)
 assert m['legacyKeys']==8 and m['candidateWrites']==1
 assert load(BASE/tag/'pins.json')['parent65']==st['parent']
 for k in names:
  q=a['sections'][k];start,end=q['start'],q['end'];rows=r[start-1:end]
  marks={t['n']:t['id'] for t in m['tape'] if t['id']!='finish' and start<=t['n']<=end}
  way=[t for t in turns if t['section']==k]
  assert [int(t['tick']) for t in way]==[u['n'] for u in rows if u['n'] in marks or u['air']]
  for v in way:
   n=int(v['tick']);t=r[n-1]
   assert v['session']==tag and v['mark']==marks.get(n,'seam-air')
   assert [float(v[h]) for h in 'xyz']==t['p']
   for h,u in [('groundY','floorY'),('normalY','normalY'),('grounded','grounded'),('castDownM','castDownM'),('coachCall','coachCall'),('tideCall','tideCall')]:
    assert (float(v[h]) if v[h] else None)==t[u]
   for field,metric in [('cumulative3D_M',math.dist),('cumulativeXZ_M',dxz)]:
    assert float(v[field])==round(sum(metric(t['p'],u['p'])for t,u in zip(rows[:n-start],rows[1:])),6)
  route=c['runs'][k];half=route['halfMaxXZStepM']
  assert abs(half-q['maxMeasuredXZ_Mps']/120)<1e-9
  for ident,z in route['clearance'].items():
   assert start<=z['step']<=end and z['footXYZ']==r[z['step']-1]['p']
   p=z['referenceXYZ'];d=dxz(z['footXYZ'],p)
   assert abs(d-z['minXZ'])<1e-8 and abs(min(dxz(t['p'],p) for t in rows)-d)<1e-8
   assert abs(z['sampledBoundXZ']-(d-half-(.011 if z['referenceS'] is not None else 0)))<1e-8
   if ident=='closed':assert 0<=z['referenceS']<=5.8 and z['sampledBoundXZ']>12.89
   if ident=='receiverCrossbar':assert p==c['reference']['bar'] and d>13.15
   if ident=='externalPort':assert p==c['reference']['port'] and d>54.99
  water={}
  for ident,z in w['reference'].items():
   t=[v['y']-z['maxY'] for v in rows if z['minX']-.34<=v['x']<=z['maxX']+.34 and z['minZ']-.34<=v['z']<=z['maxZ']+.34]
   if t:water[ident]={'steps':len(t),'minAboveReferenceY':fmt(min(t))}
  assert water==w['hits'][k] and min(u['minAboveReferenceY']for u in water.values())>25.82
  section=out['sections'][k]={}
  for label,p in [('toOldPoint',target),('toEastCorner',corner)]:
   dist,n,at=min((dxz(t['p'],p),t['n'],t['p']) for t in rows)
   section[label]={'horizontalM':fmt(dist),'tick':n,'xyz':at}
  assert section['toOldPoint']['horizontalM']>.45 and section['toEastCorner']['horizontalM']<.016
  if k in ('forward','variant'):
   section['distanceChangeM']=fmt(q['distanceM']-f['distanceM'])
   if '--from-old' in sys.argv:
    d,j=K.query([xz(t['p']) for t in rows]);i=int(d.argmax());u=oldpath[int(j[i])]
    z={'maxXZToNearestOldSample':fmt(float(d[i])),'tick':rows[i]['n'],'xyz':rows[i]['p'],'oldTick':u['n'],'oldXYZ':u['p']}
   else:z=cached['sections'][k]['deviation']
   assert z['xyz']==r[z['tick']-1]['p'] and z['maxXZToNearestOldSample']==fmt(dxz(z['xyz'],z['oldXYZ']))
   assert z['maxXZToNearestOldSample']<1.16
   section['deviation']=z
if '--from-old' in sys.argv:(BASE/'detour.json').write_text(json.dumps(out,indent=2)+'\n')
assert out==load(BASE/'detour.json')
print('Rechecked 54 waypoints, 50 clearance witnesses, 10 water envelopes, old failure, 31 first-stage hashes and SVG.')
