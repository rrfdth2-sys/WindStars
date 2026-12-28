"""Offline replay of the public numerical evidence, Python 3.9+. Does not start a game."""
from pathlib import Path
import csv,hashlib,math,json,gzip
assert __debug__
root=Path(__file__).resolve().parent
def read(name):return json.loads((root/name).read_bytes())
def csvrows(name):
 fn=root/name
 with (gzip.open(fn,'rt') if name.endswith('.gz') else fn.open()) as f:return list(csv.DictReader(f))
def xyz(r):return [float(r[k]) for k in 'xyz']
def same(a,b,tol=1e-8):assert math.isclose(a,b,rel_tol=0,abs_tol=tol),(a,b)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def check(tag,a,info,geo,station,controls):
 assert [int(r['n']) for r in a]==list(range(1,len(a)+1))
 assert len(a)==info['steps']==info['solves']==info['restored']
 assert info['sampleCount']==len(a)-23 and info['state']=='AT_STATION'
 assert info['receiver']==[True]*3 and info['sealed']==7784 and info['buffers']==[True]*2
 assert info['keys']==8 and info['fleet']==[5,2] and not info['saves'] and not info['visited']
 assert info['mounted']['bones']==65 and info['mounted']['clips']==28
 assert all(t[2]==0 for t in info['stationary'])
 assert [int(r['n']) for r in a if r['ground']=='0']==[1,2,3]+info['ungroundedRoute']
 assert not info['ungroundedRoute'] or (tag=='hud' and len(info['ungroundedRoute'])==1 and -86<float(a[info['ungroundedRoute'][0]-1]['x'])<-85)
 for r in a:
  assert r['ground'] in ('1','0') and r['n']==r['steps']==r['restored']
  assert r['bypass']==r['water']==r['overlap']==r['wall']=='0'
  assert r['cap']=='1' and r['hp']=='100' and 0<float(r['ray'])<.25 and .7<float(r['ny'])<=1.000001
  assert r['layer'] in ('L0','L+1')
  assert int(r['active'])==info['startActive']+int(r['wake'])-int(r['retire'])
 assert int(a[-1]['wake'])==int(a[-1]['retire'])==info['wake']==info['retire']
 assert int(a[-1]['active'])==info['endActive']==info['startActive']
 assert a[-1]['layer']=='L0' and all(r['call']=='1' for r in a[-24:])
 assert info['firstCall']==next(int(r['n']) for r in a if r['call']=='1')
 assert info['button']=='召唤潮汐矿车'
 feet=list(map(xyz,a[23:]))
 assert feet[0]==info['start']==[-86.00006866455078,9.29403938293457,-87.43472290039062] and feet[-1]==info['arrival']
 same(math.dist(feet[-1],station),info['stationGap'])
 assert info['stationGap']<.35
 distances=[math.dist(x,y) for x,y in zip(feet,feet[1:])]
 flat=[math.dist(x[::2],y[::2]) for x,y in zip(feet,feet[1:])]
 same(sum(distances),info['xyz']);same(sum(flat),info['xz'])
 same(max(distances),info['maxXYZ']);same(max(flat),info['maxXZ']);same(max(flat),geo['maxFootChordXZ'])
 same(sum(distances)-141.674,info['extraVs75'])
 assert max(distances)<.2
 assert set(geo['nearest'])==set('lead common surface store mineStore closed high silver bar port'.split())
 for key,b in geo['nearest'].items():
  d=math.dist(feet[b['footStep']-24][::2],b['ref'][::2])
  same(d,b['sampleMinXZ'])
  same(d-(max(flat)+b['maxReferenceChordXZ'])/2,b['lowerBoundXZ'])
  assert b['lowerBoundXZ']>0 and b['maxReferenceChordXZ']<.021
 assert geo['nearest']['closed']['count']==291 and geo['minWestSeparation']>20
 marks=[r for r in csvrows('waypoints.csv') if r['run']==tag]
 for r in marks:
  n=int(r['n'])
  assert math.dist(feet[n-24],xyz(r))<1e-6
  same(sum(distances[:n-24]),float(r['cumulativeXYZ']),1e-6)
 if tag=='hud':
  assert {int(r['i']) for r in a}==set(range(23)) and not int(a[-1]['i'])
  assert len(marks)==24 and len(controls)==info['choices']
  assert [int(r['n']) for r in controls]==list(range(25,len(a)-40,6))
  assert '已到松岭南站' in info['messages'][-1][-1] and len(info['menu'])==1
  for e in controls:
   assert e['i']==a[int(e['n'])-1]['i']
   cue=e['cue'];assert cue[0] in '↑↗→↘↓↙←↖' and cue[2:].split(' · ')[0]==marks[int(e['i'])]['landmark']
   meters=int(cue.split()[-2])
   slow=any(w in cue for w in ('缓行','中线','小转弯','站台','放慢'))
   assert int(e['shift'])==int(not slow and meters>4) and float(e['amplitude'])==(.52 if meters<=1 else 1)
 else:assert not info['menu'] and all(r['i']=='0' for r in a)
def run():
 report=read('report.json');geo=read('clearance.json');stage=read('stage.json')
 assert stage['patch']==sha(root/'return.patch') and stage['base']==stage['rollback']==report['stock']['source']
 assert stage['reapplyIdentical'] and stage['rejectedDuplicate'] and stage['pins']==78
 assert set(stage['changed'])=={'tools/m04-69.mjs','src/preview/m04-tour/guide.ts'}
 assert len(geo['selectable'])==22 and min(x['lowerBoundXZ'] for x in geo['selectable'])>0
 assert geo['geometry66']=='6028ccebc6f9e1dbfc05536427772ccee6387a99187b6725cddc20bd15840cf6'
 control=csvrows('controls.csv')
 for tag in ['stock','hud']:
  rows=csvrows(tag+'.csv.gz')
  check(tag,rows,report[tag],geo[tag],geo['station'],control)
  print(tag,len(rows),round(report[tag]['xyz'],6),'m')
 assert report['stock']['ungroundedRoute']==[] and report['hud']['ungroundedRoute']==[2260]
 trials=read('attempts.json')
 assert trials[-1]['airSteps']==[[2322,2324,'air',3,2325]] and trials[-1]['source']==stage['candidate']
 assert [r['ground'] for r in trials[-1]['samples']]==[1,0,0,0,1,1]
 bad=0
 for field,val in [('ground','0'),('overlap','1'),('water','1'),('wall','1'),('cap','0'),('hp','99'),('steps','0'),('restored','0'),('bypass','1'),('wake','-1'),('n','0'),('ray','1'),('x','50'),('ny','0'),('layer','L-1')]:
  damaged=rows.copy();damaged[2250]={**rows[2250],field:val}
  try:check('hud',damaged,report['hud'],geo['hud'],geo['station'],control)
  except AssertionError:bad+=1
  else:raise AssertionError(field)
 print('Rejected corrupted track copies:',bad)
 web=read('web.json');build=read('build.json')
 assert build['manifest']==web['manifest'] and web['launcher']==build['launcher']
 assert stage['candidate']==build['source']==report['hud']['source']
 assert build['flags']==40 and build['effective']==57 and build['unchangedAssets']==70 and build['entries']==web['entries']==101
 assert web['oldUnchanged'] and web['reselect'] and not web['errors'] and web['quality']==2
 assert web['hud']==control[0]['cue'] and '东坡绕行' in web['controls'][3]
 assert read('menu.json')['stampsAdded']==0
 assert sha(root/'map.jpg')==web['mapSha256'] and sha(root/'hud.jpg')==web['hudSha256']
 old=root.parent/'m02-75-k-walk-20261228'/'surface.csv'
 if old.exists():
  assert sha(old)=='f665b444ae602a8b62ae8896e0e90da14ef3187cb12e91f885314d725efe7bae'
  with old.open() as f:earlier={int(r['n']):r for r in csv.DictReader(f)}
  assert xyz(earlier[2289])==report['stock']['start'] and earlier[3017]['wall']=='1'
  print('M02-75 exit and wall matched')
 else: print('M02-75 optional source comparison NOT RUN')
 print('PASS measured tracks and exported witness arithmetic. Full geometric search requires clearance.py.')
if __name__=='__main__':run()
