"""Verify the published measurements without any private files or dependencies."""
import csv,hashlib,math,statistics as st,json,sys
from pathlib import Path
assert __debug__
D=Path(__file__).resolve().parent
read=lambda n:json.loads((D/n).read_bytes())
rows=lambda n:list(csv.DictReader((D/n).read_text().splitlines()))
def quant(x):return st.median(x),sorted(x)[math.ceil(.95*len(x))-1]
def eq(x,y):assert abs(x-y)<1e-5,(x,y)
if (D/'checksums.json').is_file():
 for name,h in read('checksums.json').items():
  assert Path(name).name==name and hashlib.sha256((D/name).read_bytes()).hexdigest()==h,name
build=read('build.json')
assert build['flagsAdded']==['VITE_WS_PRIVATE_P0_STATIC_128'] and build['typecheck']
assert build['entries']==101 and build['identicalAssets']==70
route=read('route.json');steps=rows('steps.csv')
assert len(steps)==route['common']['n']==route['common']['solves']==478
assert [int(s['step']) for s in steps]==list(range(1,479))
names=list(route['times'])[1:]
for i,s in enumerate(steps):
 assert int(s['asleep'])+int(s['swept'])+int(s['asked'])==3910
 assert int(s['asleep'])<=int(s['masked'])
 if i:assert int(steps[i-1]['asleep'])>=int(s['asleep'])
 label=names[int(s['leg'])]
 if label.endswith(('-move','-stop'))or label=='away':assert s['ground']=='1'
 if label=='away':assert s['asleep']=='1248'
 if label.endswith('-move'):
  assert any(label==v['name']+'-move'and v['off']==0 and v['stopped']and v['enabled']for v in route['legs'])
assert sum(int(r['ground'])for r in steps)==478-15
assert sum(x['walk']for x in route['legs'])==238
assert steps[-1]['queries']=='61329'and steps[-1]['builds']=='97'
writes=route['writes']
assert sum(2*int(r['masked'])for r in steps)==writes['A']
assert sum(2*(int(r['masked'])-int(r['asleep']))for r in steps)+int(steps[-1]['retainedWrites'])==writes['B']
eq(round(100*(1-writes['B']/writes['A']),3),writes['savedPct'])
for label,group in route['times'].items():
 for arm in 'AB':
  for field in ['wall','thread']:
   vals=[int(s[field+arm+'_us']) for s in steps if label=='all'or names[int(s['leg'])]==label]
   summary=group[arm][field]
   assert len(vals)==summary['n']
   eq(sum(vals)/1000,summary['sumMs'])
   eq(round(st.mean(vals)/1000,4),summary['meanMs'])
   p,q=quant(vals);eq(p/1000,summary['p50Ms']);eq(q/1000,summary['p95Ms'])
print('Native',route['common']['n'],writes)
web=read('browser.json');pix=read('pixels.json');captures=rows('frames.csv')
for case,session in web['runs'].items():
 assert session['run']['code']==0 and session['run']['nonblocking']and not session['errors']
 assert session['web']==build['verified'][int(case.endswith('B'))].split()[-1]
 assert session['profile']['quality']=='高'and session['savedKeysRetained']==8 and session['profile']['offline']
 assert [x[0]for x in session['mouse']][-2:]==['settings','close']and all(x[-1]for x in session['keys'])
 f=[s for s in captures if s['case']==case];assert len(f)==session['count']
 assert all(s['fixed']==s['solves']=='6'for s in f)
 assert all(int(b['step'])==int(a['step'])+6 and int(b['serial'])==int(a['serial'])+1 for a,b in zip(f,f[1:]))
 assert all((s['asleep']!='')==case.endswith('B')for s in f)
 if case.startswith('walk'):
  assert all(x['ground']==x['capsule']=='1'and x['busy']=='0'for x in f)
  natural=[r for r in f if r['capture']=='natural']
  assert len(natural)==12 and natural[0]['step']=='84'and natural[-1]['step']=='150'
  assert all(float(b['browserRaf_ms'])>float(a['browserRaf_ms'])and a['nextStart_ms']==b['start_ms'] for a,b in zip(natural,natural[1:]))
  assert session['sentinelStamp']>float(natural[-1]['browserRaf_ms'])
  for cut,label in [(0,'allNatural'),(2,'lastTen')]:
   stats=session[label];seq=natural[cut:]
   intervals=[float(s['nextStart_ms'])-float(s['start_ms'])for s in seq]
   assert all(0<float(s['end_ms'])-float(s['start_ms'])<=dt+.0001 for s,dt in zip(seq,intervals))
   wall=sum(intervals)/1000;sim=sum(int(s['fixed'])for s in seq)/60
   eq(sim,stats['simSeconds']);eq(wall,stats['wallSeconds']);eq(sim/wall,stats['simPerWall']);eq(len(seq)/wall,stats['rAFPerSecond'])
   for field,key in [('wallMs',None),('solverMs','solver_ms'),('callbackMs','callback_ms'),('renderMs','render_ms'),('simMs','sim_ms')]:
    nums=intervals if key is None else [float(x[key]) for x in seq]
    p,q=quant(nums);eq(p,stats[field]['p50']);eq(q,stats[field]['p95'])
   print(case,label,stats['wallSeconds'],stats['wallMs'],stats['simPerWall'])
  if case=='walkB':
   assert natural[3]['asleep']=='3413'and natural[4]['asleep']=='3412'
   assert int(natural[4]['entered'])==int(natural[3]['entered'])+1
 else:
  assert [t[2] for t in session['touch'] if t[1]=='click']==['board','exit']
  assert all(t[3]and t[4]=='touch'for t in session['touch'])
  tags={s['capture']:s for s in f}
  assert tags['seat']['capsule']=='0'and tags['seat']['busy']=='1'
  for name in ['landed','walk','back']:assert tags[name]['capsule']==tags[name]['ground']=='1'and tags[name]['busy']=='0'
  assert 0<=session['backM']<session['outwardM']
different=[]
for label,c in web['compare'].items():
 first,other=label.split('_')
 assert not c['differentFields']and web['runs'][first]['stateHash']==web['runs'][other]['stateHash']
 for tag,row in c['pixels'].items():
  for ext in ['rgba','png']:
   matches=pix[first][tag][ext]==pix[other][tag][ext]
   assert matches==(row[ext]==[0,0]),(label,tag,ext)
   if not matches:different.append((label,tag,ext,row[ext]))
print('Recorded differences including full-page overlays',different)
assert different==[('riderA_riderB','platform','png',[28387,187])]
assert web['nonzeroBounds']=={'riderA_riderB_platform.png':[211,70,633,162]}
print('Receipts verified. WebGL matched. Full-page equality FAILED at platform n=48. Private pixels required for source recheck.')
if '--strict-full-page' in sys.argv and different:raise SystemExit(1)
