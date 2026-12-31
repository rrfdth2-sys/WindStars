"""Offline checks on genuine high-quality openWorld touch logs. No game code needed."""
import json,hashlib,math,itertools,collections,lzma,sys,os,re
from pathlib import Path
if not __debug__:raise RuntimeError()
os.umask(0o077)
sha=lambda b:hashlib.sha256(b).hexdigest()
here=Path(__file__).resolve().parent
def one(xs):
 assert len(xs)==1,xs[:2]
 return xs[0]
def phase(seq):return [a for a,_ in itertools.groupby(seq)]
def enabled(row,key):
 return any(k==key and on for k,on,*_ in row['yard'])
def station(p,allrows):
 assert p['stationComplete'] and p['fresh'] and p['documents']==1
 stop=one([x for x in p['events'] if x['name']=='station-complete'])
 cut=p['events'].index(stop)
 rows=allrows[:stop['frames']]
 assert p['viewport']==[800,400] and p['browser']=='158.0.8127.0'
 ev=p['events'][:cut];touch=p['touch'][:stop['touches']];clicks=[x for x in touch if x['kind']=='click']
 assert all(x['trusted'] and x['pointer']=='touch' for x in touch)
 assert all(not e['off'] and e['under']==e['key']for e in clicks if e['key'].startswith('yard/'))
 by={x['n']:x for x in rows};assert len(by)==len(rows)
 def event(key):return one([x for x in ev if x['name']==key])
 def click(key):return one([x for x in clicks if x['key']==key])
 def snap(label):return by[one([x for x in ev if x['name']=='snapshot' and x['label']==label])['n']]
 def between(start,end):return [r for r in rows if start<=r['n']<=end]
 assert event('document')['production'] and stop['frames']==len(rows)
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
  assert all(absent(t['props'][k]) for k in controls),key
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
  assert t['key']==t['under']==e['under']=='world'
  assert t['busy'] and not t['cap'] and not t['axis'] and not e['axis'] and not e['queued'] and not e['charge']
  paired=[u['kind']for u in touch if u['id']==t['id']]
  assert 'pointerup'in paired and 'lostpointercapture' in paired and 'pointercancel' not in paired
  assert e['act']=='idle'
 active=[r for r in stock if r['seat']!='walk']
 seated=[r for r in active if r['seat']=='seated']
 assert all(r['coach']['pass']['revision']==1 for r in seated)
 assert all(r['p']==seated[0]['p'] and not r['axis'] and not r['coach']['queued'] and not r['coach']['charge'] and r['act']=='idle'for r in seated)
 expect=['-','-','-','hit']
 assert all(r['stick']==False and r['ui']==expect for r in active)
 assert all(r['cap'] and r['ground'] and not r['busy'] and r['stick'] for r in between(L['standing']['n'],L['safe-platform']['n']))
 return dict(steps=[rows[0]['n'],rows[-1]['n']],frames=len(rows),interactionSteps=steps,high=True,
     entry=snap('meadow')['p'],yard=yard['p'],carId=stock[0]['coach']['id'],sameVehicleAndHandles=True,
     emptyCallM=snap('arrived')['coach']['total'],arrivalSpeed=snap('arrived')['coach']['v'],arrivalBrake=snap('arrived')['coach']['brake'],
     settingsDrift=drift,bridgeFraction=[min(fractions),max(fractions)],seatedPhaseFrames=dict(collections.Counter(r['seat'] for r in active)),
     seatedHidden=controls,touchResults={e['key']:e['under'] for e in probes},standingRestored=live(L['standing']),
     stickExitM=math.dist(L['standing']['p'],L['off-board']['p']),afterRetraction=stock[-1]['p'],
     inputs=len(touch),clicks=len(clicks),samePage=True)

def prefix_hash(p,rows):
    ev=p['events']
    x=one([e for e in ev if e['name']=='station-complete'])
    prefix=dict(events=ev[:ev.index(x)+1],touch=p['touch'][:x['touches']],layouts=p['layouts'],rows=rows[:x['frames']])
    return sha(json.dumps(prefix,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode())

def journey(p,rows):
    ev=p['events']; snaps={e['label']:e for e in ev if e['name']=='snapshot'}
    clicks=[x for x in p['touch'] if x['kind']=='click']
    points={r['n']:r for r in rows}
    def snap(k):return points[snaps[k]['n']]
    def at(t):return [e for e in clicks if e['key']==t]
    summary=dict(mode='one fresh profile, one production page; no hardware timings',browser=p['browser'],
        gameplaySteps=[rows[0]['n'],rows[-1]['n']],samples=len(rows),touchEvents=len(p['touch']),trustedClicks=len(clicks),
        seenUnique=len(set(p['asked'])),android='NOT RUN',windows='NOT RUN',passengerTrainDeparted=False)
    assert p['source']=='3a2fafd34ad403a461a095772144d1142f2a98225306765c323f5598e2dbc024'
    assert p['manifest']=='029368e6c0c4ef63d3b366165e71f172850523d2460c030b5e493103d23f4917'
    assert p['launcher']=='a368ee16b4a75e511a948d7084efe49a5e6072cd146342893955da7eb598241f'
    assert p['fresh'] and p['documents']==1 and not p['errors'] and not p['missing']
    opened=one([x for x in ev if x['name']=='document'])
    assert opened['production'] and opened['openWorld'] and opened['high'] and opened['fresh']
    assert len(points)==len(rows) and all(x['trusted'] and x['pointer']=='touch' for x in p['touch'])
    assert all(r['high'] and r['screen']==[800,400] and r['hp']==100 and not r['unsafe'] and not r['block'] for r in rows)
    assert all(r['sealed'] and r['closed'] and all(r['closed']) and r['buffers']==[True,True] and
        r['guard']==[7784,5,2] and r['solver']==[r['n'],r['n'],0] and not r['call'] and not r['rideCSS'] for r in rows)
    assert all(a['at']<b['at'] and 0<b['n']-a['n']<=6 for a,b in zip(rows,rows[1:]))
    summary.update(dualBuffers=True,lowStep=rows[0]['n'],railVehicles=5,lifts=2,solverBypasses=0,normalInputOnly=True)
    assert p['stationComplete'] and not p['complete'] and not p.get('exploration') and p['stopLine']=='walk.mjs:30'
    assert p['hold'].startswith('stalled young ')
    summary.update(station=station(p,rows))
    checkpoint=json.loads((here/'station-close.json').read_bytes())
    assert checkpoint['station']==summary['station']
    assert checkpoint['receiptThroughStation']==prefix_hash(p,rows)
    assert len(at('ws-land'))==len(at('atlas'))==2 and len(at('L-2'))==len(at('dew'))==1
    assert len(at('wayNavigate'))==1 and at('ws-land')[1]['n']>=one([r for r in p['layouts'] if r['label']=='off-board'])['n']
    assert at('ws-land')[1]['n']==at('atlas')[1]['n']==at('L-2')[0]['n']
    assert at('ws-land')[1]['n']>at('yard/retract')[0]['n'] and not at('ws-land')[1]['busy']
    jumpSteps=[e['n'] for e in at('ws-land')]
    assert [r['n'] for r,s in zip(rows,rows[1:]) if math.dist(r['p'],s['p'])>1.5]==jumpSteps
    flights=[r for r in rows if not r['ground']]
    assert len(flights)==2 and [e['n'] for e in flights]==[n+2 for n in jumpSteps]
    recovered=[points[e['n']+6] for e in flights]
    assert all(y['ground'] and math.dist(x['p'],y['p'])<.12 for x,y in zip(flights,recovered))
    summary.update(travelButtonSteps=jumpSteps,transientNoGround=[e['n'] for e in flights],nextGround=[e['n'] for e in recovered])
    origin=snap('dew-fork');end=snap('break')
    assert math.dist(origin['p'],[-106,-26,-160])<.8 and origin['ground']
    assert '沿干路找幼菌' in snap('dew-guide')['guide'] and '小扇菌' in end['guide']
    assert end['ground'] and end['p'][0]-origin['p'][0]>5
    assert any(e['key']=='stick' and e['n']>=origin['n'] and e['kind']=='pointerdown' for e in p['touch'])
    assert all(not r['busy'] and r['cap'] and r['stick'] and r['coach']['same'] and not r['coach']['door'] and r['coach']['v']==0 for r in rows if r['n']>=jumpSteps[1])
    section=[r for r in rows if r['n']>=origin['n']]
    assert all(r['ground'] and abs(r['p'][1]+26)<.2 for r in section)
    return summary|dict(exploration='HOLD first profile, no collection',hold=p['hold'],lastStep=end['n'],
        undergroundEntry=origin['p'],guideStart=snap('dew-guide')['n'],lastPoint=end['p'],lastHint=end['guide'],
        lastLayerXRange=[min(r['p'][0] for r in section),max(r['p'][0] for r in section)],undergroundSamples=len(section))
def check(raw):
    p=json.loads(raw['receipt.json']);rows=list(map(json.loads,raw['frames.jsonl'].splitlines()));status=json.loads(raw['once.json'])
    assert status['exclusive'] and status['attempts']==1 and status['started'] and status['launcher']==p['launcher'] and status['input']==p['manifest']
    assert status['walk']==sha((here/'walk.mjs').read_bytes()) and status['driver']==sha((here/'desk.mjs').read_bytes())
    assert status['browser']=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
    assert status['exit']==1 and p['hold'] and not p['complete']
    result=journey(p,rows)
    return result
def bundle(source):
    raw={k:(source/('touch/'+k if k!='once.json' else k)).read_bytes() for k in ['receipt.json','frames.jsonl','once.json']}
    assert not any(re.search(rb'/(?:workspace|home)/|libfile_|[A-Za-z]:\\\\Users|storageState|windstars\.save\.2|BEGIN [A-Z ]*PRIVATE KEY',data) for data in raw.values())
    result=check(raw);index={}
    for k,data in raw.items():
        packed=lzma.compress(data,preset=6);dest=here/(k+'.xz')
        if dest.exists():assert dest.read_bytes()==packed
        else:dest.write_bytes(packed)
        index[k]=dict(bytes=len(data),sha256=sha(data),compressed=len(packed),compressedSHA256=sha(packed))
    for name,record in [('streams.json',index),('journey.json',result)]:
        (here/name).write_text(json.dumps(record,ensure_ascii=False,indent=2)+'\n')
def audit():
    raw={}
    for k,m in json.loads((here/'streams.json').read_bytes()).items():
        assert k in ('receipt.json','frames.jsonl','once.json')
        packed=(here/(k+'.xz')).read_bytes()
        assert len(packed)==m['compressed'] and sha(packed)==m['compressedSHA256']
        data=lzma.decompress(packed)
        assert len(data)==m['bytes'] and sha(data)==m['sha256'];raw[k]=data
    result=check(raw)
    assert result==json.loads((here/'journey.json').read_bytes())
    print('Touch logs verified',result['gameplaySteps'],result['samples'],result['trustedClicks'])
if __name__=='__main__':
    if len(sys.argv)==2:bundle(Path(sys.argv[1]))
    audit()
