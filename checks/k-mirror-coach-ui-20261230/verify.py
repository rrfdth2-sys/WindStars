"""Offline verification. Run without -O. Requires no game, profile or browser."""
from pathlib import Path
import sys,hashlib,math,collections,itertools,lzma,json
assert __debug__
root=Path(__file__).resolve().parent
j=json.loads
h=lambda b:hashlib.sha256(b).hexdigest()
def read(k):return (root/k).read_bytes()
doc=lambda d:(json.dumps(d,indent=2,ensure_ascii=False)+'\n').encode()
old='dae9a1a4217d626758676f0fdbaa089a42fc6f24338bc62cd63bdfc9b588742e'
manifest='534901f6afc0e6538972a02b05fb947496c3819838c35da4fef7bb969942d10c'
d=j(read('delta.json'));records=j(read('records.json'))
assert d['base']=='e9b65919f037bf467573583370b9298df2e876c4'
assert d['rollback']==old!=d['source'] and d['baseline']==manifest!=d['manifest']
assert d['sourceFiles']==870 and d['unmodifiedSource']==868 and d['pins']==96 and d['flags']==57 and not d['flagsAdded']
assert d['storage']==30 and d['rejected']==6 and d['tsc'] and d['files']==101 and d['assetsLinked']==70
assert d['verify']=='OK 101 '+d['manifest'] and d['patch']==h(read('seat.patch'))
assert d['delta']==sorted(d['modifiedFiles'])==['src/cartography/m02-coach-service.local.ts','tools/m04-69.mjs']
assert d['modifiedFiles'][d['delta'][0]]['original']=='50ce9216aafc33624c726af785ca808b9bda8c1e195c1568fbc77f68ce1ad1cb'
assert d['observed']=='93ffd64a18bb4acece1d0fad05c87780ea06636131bd0db242c9667d2330bcb2'
assert d['main']=='6cbad8862393df5c01761ebdd5f434461f92e182f3dad54e60fbc6ea8b7602f2'
assert d['android']=='NOT RUN' and not d['release']
assert d['source']=='3a2fafd34ad403a461a095772144d1142f2a98225306765c323f5598e2dbc024'
assert d['manifest']=='029368e6c0c4ef63d3b366165e71f172850523d2460c030b5e493103d23f4917'
assert d['patch']=='19097e39f8717def96e567d018fc7e09a54a7e1b0e4f4f1d3eeda23a6a3583f9'
patch=read('seat.patch').decode().splitlines()
assert [x for x in patch if x.startswith('--- a/')]==['--- a/'+k for k in d['delta']]
changes=[x for x in patch if x[:1]in ['+','-'] and not x.startswith(('+++','---'))]
assert len(changes)==4 and changes[0].strip()=='+  "body:has(> #m02-unified-yard-controls.m02-coach-occupied) :is(#touch,#skills){display:none!important}",'
assert changes[1]=='+   ui.classList.toggle("m02-coach-occupied",rider.busy());'
assert changes[2].startswith('-') and changes[3].startswith('+') and changes[2][1:].replace(d['modifiedFiles'][d['delta'][0]]['original'],d['modifiedFiles'][d['delta'][0]]['candidate'])==changes[3][1:]
assert d['check']==h(doc({k:v for k,v in d.items()if k not in ['check','rollback','unmodifiedSource','modifiedFiles']}))
if 'priorBusy' in records:
 busy=records['priorBusy']
 assert not busy['started'] and not busy['attempts'] and busy['exit']==73 and h(doc(busy))==records['priorBusyHash']
assert set(records['runs'])=={'base','fixed'}
def one(xs):
 assert len(xs)==1,xs[:2]
 return xs[0]
def phase(seq):return [a for a,_ in itertools.groupby(seq)]
def enabled(row,key):
 return any(k==key and on for k,on,*_ in row['yard'])
arrivals={}
def check(tag):
 fix=tag=='fixed'
 a=records['runs'][tag];lease=a['lease']
 assert lease['exit']==0 and lease['attempts']==1 and lease['exclusive'] and lease['started'] and lease['original']==(not fix)
 assert h(doc(lease))==a['leaseSHA256']
 assert lease['driver']==h(read('desk.mjs')) and lease['walk']==h(read('walk.mjs'))
 assert lease['browser']=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
 def load(key):
  name=tag+'-'+key+'.xz';raw=read(name);info=a['streams'][name]
  assert len(raw)==info['packed'] and h(raw)==info['packedSHA256']
  data=lzma.decompress(raw)
  assert len(data)==info['size'] and h(data)==info['sha256']
  return data
 p=j(load('receipt.json'));rows=list(map(j,load('frames.jsonl').splitlines()))
 assert p['complete'] and p['fresh'] and p['documents']==1 and not p['missing'] and not p['errors']
 assert p['source']==(d['source']if fix else old) and p['manifest']==lease['input']==(d['manifest']if fix else manifest)
 assert p['launcher']==(d['launcher']if fix else '4b13f2d684d789766e0de7d0e0a6b0c625d836700147bf1e1912fe1df178457b')
 assert p['viewport']==[800,400] and p['browser']=='158.0.8127.0'
 ev=p['events'];touch=p['touch'];clicks=[x for x in touch if x['kind']=='click']
 assert all(x['trusted'] and x['pointer']=='touch' for x in touch)
 assert all(not e['off'] and e['under']==e['key']for e in clicks if e['key'].startswith('yard/'))
 by={x['n']:x for x in rows};assert len(by)==len(rows)
 def event(key):return one([x for x in ev if x['name']==key])
 def click(key):return one([x for x in clicks if x['key']==key])
 def snap(label):return by[one([x for x in ev if x['name']=='snapshot' and x['label']==label])['n']]
 def between(start,end):return [r for r in rows if start<=r['n']<=end]
 assert event('document')['production'] and event('complete')['frames']<=len(rows)
 assert event('empty')['slot'] and not event('empty')['visits'] and not event('empty')['quests']
 ready=event('ready')
 assert ready['coarse'] and ready['multi'] and ready['q']==2 and not ready['adaptive'] and ready['res']==[800,400,800,400]
 assert math.dist(snap('meadow')['p'],[0,18.30,115])<.05
 jump=click('ws-land')['n']
 assert click('atlas')['n']==jump==click('L+1')['n'] and '传送至 L+1' in event('pick')['preview']
 assert len([x for x in clicks if x['key']=='map'])==1
 yard=snap('at-yard')
 assert enabled(yard,'passenger') and math.dist(yard['p'],[-61.76425,31.247,-202.82183])<.4 and yard['ground']
 for x in rows:
  n=x['n']
  assert x['high'] and x['screen']==[800,400] and x['hp']==100 and not x['unsafe'] and not x['block']
  assert x['sealed'] and all(x['closed']) and x['closed'] and x['buffers']==[True,True] and x['guard']==[7784,5,2]
  assert x['solver']==[n,n,0] and not x['call'] and not x['rideCSS']
 for prev,x in zip(rows,rows[1:]):
  assert prev['at']<x['at'] and 0<x['n']-prev['n']<=6
  distance=math.dist(x['p'],prev['p'])
  assert distance>300 if prev['n']==jump else distance<1.5
 steps={key:click('yard/'+key)['n']for key in ['passenger','deploy','sit','stand','retract']}
 assert list(steps.values())==sorted(set(steps.values()))
 for key,n in steps.items():
  assert enabled(by[n],key) and not click('yard/'+key)['off']
 stock=[r for r in rows if r['coach']]
 assert stock and stock==[r for r in rows if r['n']>steps['passenger']]
 first=stock[0]['coach']
 assert first['id']=='m02.ridge-tide.exchange.car.passenger' and len(first['handles'])==len(set(first['handles']))==5
 assert phase(x['stage']for x in stock)==['calling','docked']
 assert phase(x['seat']for x in stock)==['walk','sit','seated','stand','walk']
 for x in stock:
  c=x['coach']
  assert c['id']==first['id'] and c['same'] and c['handles']==first['handles']
  assert not c['hold'] and not c['blocked'] and c['receiver'] and not c['donor'] and not c['shaft']
  assert math.dist(list(c['mine'].values()),list(first['mine'].values()))<.01
  if x['stage']=='docked':assert c['v']==0 and c['brake']=='brake'
  if x['stage']=='calling':assert enabled(x,'stop') and not any(enabled(x,k)for k in ('stand','sit','deploy','retract'))
  if x['seat']!='walk':assert x['busy'] and not x['cap'] and not c['pass']['capsule'] and c['door'] and c['fixed']
 # Align only the original empty approach, never the player paths or wall clock.
 keys='id same total v brake s permitted legs receiver point lock door fixed handles berth mine'.split()
 arrivals[tag]={x['n']-steps['passenger']:[x['coach'][k] for k in keys]for x in stock if x['n']<=snap('arrived')['n']}
 assert 18.7<snap('arrived')['coach']['total']<18.8 and snap('arrived')['coach']['total']==stock[-1]['coach']['total']
 assert not enabled(snap('bridge-out'),'sit') and snap('seat-offer')['coach']['floor'] and enabled(snap('seat-offer'),'sit')
 assert stock[-1]['coach']['deck'] and not stock[-1]['coach']['door'] and not stock[-1]['coach']['floor'] and stock[-1]['cap'] and stock[-1]['ground'] and not stock[-1]['busy']
 layouts=p['layouts']
 L={x['label']:x for x in layouts}
 assert len(L)==len(layouts)
 assert list(L)==['platform','plate','plate-open','plate-closed','aisle','aisle-open','aisle-closed','seated','after-probes','settings-open','settings-closed','vista','inside','standing','off-board','safe-platform']
 assert all(not t['mine']for t in layouts)
 def hit(b):
  return b['visible'] and b['alpha']>0 and b['hit'] and b['samples']>0 and b['events']!='none' and not b['disabled']
 def absent(b):
  return not b['visible'] and not b['hit'] and not b['samples'] and b['box'][2:]==[0,0]
 controls=['stick','run','jump','attack','dodge','Q','E','R','F']
 positions=['stick','attack','Q','dodge']
 def live(sample):return [k for k in controls if hit(sample['props'][k])]
 for key in ['platform','plate','plate-closed','aisle','aisle-closed','standing','off-board','safe-platform']:
  t=L[key]
  assert not t['busy'] and t['cap'] and not t['open'] and by[t['n']]['ground']
  assert live(t)==controls and hit(t['props']['settings']),key
 assert by[L['aisle']['n']]['coach']['floor'] and by[L['standing']['n']]['coach']['floor']
 assert by[L['off-board']['n']]['coach']['deck'] and by[L['off-board']['n']]['coach']['door']
 assert by[L['standing']['n']]['coach']['pass']['revision']==2
 assert by[L['standing']['n']]['axis']=='' and by[L['standing']['n']]['coach']['queued']==0
 assert any(t['key']=='stick' and t['kind']=='pointerdown' and t['n']>=L['standing']['n']for t in touch)
 assert math.dist(L['standing']['p'],L['off-board']['p'])>1.8
 # Project the real foot position onto the line between platform edge and sill.
 def fraction(x):
  k=by[L['plate']['n']]['coach'];e=k['edge'];s=k['sill']
  dx,dz=s[0]-e[0],s[2]-e[2]
  a=((x[0]-e[0])*dx+(x[2]-e[2])*dz)/(dx*dx+dz*dz)
  cross=math.hypot(x[0]-e[0]-a*dx,x[2]-e[2]-a*dz)
  assert .02<a<.98 and cross<.20 and abs(x[1]-e[1])<.1
  return a
 gears=[e for e in clicks if e['key']in ['settings','close']]
 assert [e['key']for e in gears]==['settings','close']*3
 drift={}
 for i,(key,pre)in enumerate([('plate','plate'),('aisle','aisle'),('settings','after-probes')]):
  first,open_,last=L[pre],L[key+'-open'],L[key+'-closed']
  a,b=gears[2*i:2*i+2]
  for control in [first['props']['settings'],open_['props']['close'],last['props']['settings']]:
   assert hit(control) and control['samples']==9
  assert not first['open'] and open_['open'] and open_['title']=='世界设置' and not last['open']
  assert first['n']<=a['n']<=open_['n']<=b['n']<last['n']
  points=[first,a,open_,b,last]
  assert all(e['seat']==('seated' if i==2 else 'walk') and e['busy']==(i==2) and e['cap']==(i!=2) for e in points)
  assert a['under']=='settings' and b['under']=='close' and not a['off'] and not b['off']
  if i==0:
   fractions=[fraction(t['p']) for t in points]
  if i==1:assert all(by[t['n']]['coach']['floor'] for t in points)
  if i==2:assert all(by[t['n']]['coach']['pass']['revision']==1 for t in points)
  peak=max(math.dist(t['p'],first['p'])for t in points)
  assert peak<.05
  drift[pre]=dict(openStep=a['n'],closeStep=b['n'],lastStep=last['n'],modalM=math.dist(open_['p'],a['p']),afterM=math.dist(last['p'],a['p']),peakM=peak)
 selected=['seated','after-probes','settings-closed','vista','inside']
 for key in selected:
  t=L[key];assert t['busy'] and t['seat']=='seated' and not t['cap'] and not t['open'] and hit(t['props']['settings'])
  assert not t['axis'] and not t['props']['context']['hit']
  assert hit(t['buttons']['stand']) and hit(t['buttons']['depart']) and hit(t['buttons']['vista'])
  if fix:assert all(absent(t['props'][k]) for k in controls),key
  else:assert live(t)==controls and all(t['props'][k]['samples']==9 and t['props'][k]['alpha']==1 for k in controls),key
 assert by[L['vista']['n']]['vista']=='true' and by[L['inside']['n']]['vista']=='false'
 assert [t['key']for t in clicks if t['key'].startswith('yard/')]==['yard/passenger','yard/deploy','yard/sit','yard/vista','yard/vista','yard/stand','yard/retract']
 bad=[t for t in ev if t['name'] in ['covered','covered-aisle','gear-covered']]
 assert not bad,bad
 probes=[t for t in ev if t['name']=='test-position']
 assert [t['key'] for t in probes]==positions
 direct=[t for t in touch if t['kind']=='pointerdown' and t.get('seat')=='seated' and L['seated']['n']<=t['n']<=L['after-probes']['n'] and t['key']!='settings']
 assert len(direct)==4
 for e,t in zip(probes,direct):
  k=e['key'];was=L['aisle']['props'][k]
  assert hit(was) and (was['x'],was['y'])==(e['x'],e['y'])==(t['x'],t['y'])
  assert t['key']==t['under']==e['under']==('world' if fix else k)
  assert t['busy'] and not t['cap'] and not t['axis'] and not e['axis'] and not e['queued'] and not e['charge']
  paired=[u['kind']for u in touch if u['id']==t['id']]
  assert 'pointerup'in paired and 'lostpointercapture' in paired and 'pointercancel' not in paired
  assert e['act']=='idle'
 active=[r for r in stock if r['seat']!='walk']
 seated=[r for r in active if r['seat']=='seated']
 assert all(r['coach']['pass']['revision']==1 for r in seated)
 assert all(r['p']==seated[0]['p'] and not r['axis'] and not r['coach']['queued'] and not r['coach']['charge'] and r['act']=='idle'for r in seated)
 expect=['-','-','-','hit'] if fix else ['hit']*4
 assert all(r['stick']==(not fix) and r['ui']==expect for r in active)
 assert all(r['cap'] and r['ground'] and not r['busy'] and r['stick'] for r in between(L['standing']['n'],L['safe-platform']['n']))
 print(tag, len(rows),'frames',rows[0]['n'],rows[-1]['n'],'steps',len(touch),'trusted events',len(clicks),'clicks')
 print('Seat samples',dict(collections.Counter(r['seat']for r in active)),'plate range',min(fractions),max(fractions))
 print('Drift',drift,'live seated controls',live(L['seated']),'touch targets',[t['key']for t in direct])
 print('First / final foot',tuple(round(w,3)for w in yard['p']),tuple(round(w,3)for w in stock[-1]['p']))
 return stock[0]['coach']['id'],[t['key']for t in clicks if t['key'] in ('settings','close') or t['key'].startswith('yard/')],p['browser'],p['viewport'],stock[-1]['coach']['total']
assert check('base')==check('fixed')
common=sorted(arrivals['base'].keys() & arrivals['fixed'].keys())
different=[n for n in common if arrivals['base'][n]!=arrivals['fixed'][n]]
print('Empty arrival matched relative step samples',len(common),'different',different)
assert common==list(range(6,697,6)) and not different
print('PASS / independent Web touch, docked coach only. No train departure, Android or hardware FPS claim.')
