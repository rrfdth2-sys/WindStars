"""Read the single preserved touch session. Uses only Python's standard library."""
from pathlib import Path
import json,sys,hashlib,lzma,math,itertools
assert __debug__
d=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
def j(b):return json.loads(b)
def local(k):return (d/k).read_bytes()
assert len(sys.argv)==1
index=j(local('records.json'))
def archived(name):
 f=index['files'][name];b=local(name)
 assert len(b)==f['packed'] and sha(b)==f['packedSHA256']
 data=lzma.decompress(b) if name.endswith('.xz')else b
 assert len(data)==f['bytes'] and sha(data)==f['sha256']
 return data
p=j(archived('receipt.json.xz'))
once=j(archived('once.json'))
assert once['exclusive'] and once['attempts']==1 and once['exit']==0
assert once['browser']=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
for name,k in [('window.mjs','driver'),('walk.mjs','walk'),('straight.mjs','straight')]:
 assert sha(local(name))==once[k]
parts=[]
for i in range(1,len(index['files'])-1):
 name='frames-%02d.jsonl.xz'%i
 rec=index['files'][name];raw=archived(name);lines=raw.splitlines()
 assert len(lines)==rec['rows'] and j(lines[0])['n']==rec['first'] and j(lines[-1])['n']==rec['last']
 parts.append(raw)
stream=b''.join(parts)
assert sha(stream)==index['sequenceSHA256'] and len(stream)==index['bytes']
rows=[j(line)for line in stream.splitlines()]
assert len(rows)==index['rows']
assert p['manifest']==once['input']=='534901f6afc0e6538972a02b05fb947496c3819838c35da4fef7bb969942d10c'
assert p['source']=='dae9a1a4217d626758676f0fdbaa089a42fc6f24338bc62cd63bdfc9b588742e'
up=d.parent/'k-mirror-three-front-20261230'
if (up/'build.json').is_file():
 meta=(up/'build.json').read_bytes()
 assert sha(meta)=='b492f86a342057fe74322161f7562b42c873fb1e97d8bb07e7a66b65d0857f5d'
 b=j(meta)
 assert b['manifest']==p['manifest'] and b['launcher']==p['launcher'] and b['source']==p['source']
 assert b['tsc'] and b['pins']==96 and b['flags']==57 and b['files']==101 and b['assetsLinked']==70
 names=j(lzma.decompress((up/'manifest.json.xz').read_bytes()))
 assert len(names)==101 and sha(json.dumps(names,separators=(',',':'),ensure_ascii=False).encode())==p['manifest']
 assert set(p['asked'])<={r['sha256'] for r in names}
assert p['complete'] and p['documents']==1 and p['fresh'] and not p['errors'] and not p['missing']
assert all(e['trusted'] and e['pointer']=='touch' for e in p['touch'])
ev=p['events'];touch=p['touch'];clicks=[e for e in touch if e['kind']=='click']
def only(events):
 assert len(events)==1,events[:2]
 return events[0]
def entry(name):return only([e for e in ev if e['name']==name])
def click(key):return only([e for e in clicks if e['key']==key])
def has(r,key,group='yard'):
 return any(k==key and enabled for k,enabled,*_ in r[group])
def span(a,b):return [r for r in rows if a<=r['n']<=b]
def dist(a,b):
 seq=span(a,b)
 return sum(math.dist(r['p'],q['p']) for r,q in zip(seq,seq[1:]))
def at(label):return by[only([e for e in ev if e['name']=='snapshot' and e['label']==label])['n']]
by={r['n']:r for r in rows}
assert len(rows)==len(by)
assert entry('document')['production'] and entry('complete')['entry']
assert entry('empty')['slot'] and not entry('empty')['visits'] and not entry('empty')['quests']
ready=entry('ready')
assert ready['coarse'] and ready['multi'] and ready['q']==2 and not ready['adaptive'] and ready['res']==[800,400,800,400]
jump=click('ws-land')['n']
assert click('atlas')['n']==jump==click('L0')['n'] and '传送至 L0' in entry('pick')['preview']
assert math.dist(at('meadow')['p'],[0,18.30,115])<.05
assert math.dist(at('stairs-base')['p'],[-55.496,29.01,-201.128])<.1
assert not has(at('stairs-base'),'passenger') and has(at('at-yard'),'passenger')
for r in rows:
 n=r['n']
 assert r['high'] and r['screen']==[800,400] and r['hp']==100 and not r['unsafe'] and not r['block']
 assert r['sealed'] and all(r['closed']) and r['closed'] and r['buffers']==[True,True] and r['guard']==[7784,5,2]
 assert r['solver']==[n,n,0] and not r['call']
for a,b in zip(rows,rows[1:]):
 assert a['at']<b['at'] and 0<b['n']-a['n']<=6
 if a['n']==jump:assert math.dist(a['p'],b['p'])>300
 else:assert math.dist(a['p'],b['p'])<1.5
print('Web',p['browser'],len(rows),'samples',len(touch),'trusted events',len(clicks),'clicks')
print('Step range',rows[0]['n'],rows[-1]['n'],'jump',jump,'walk to call %.3f m'%dist(at('stairs-base')['n'],click('yard/passenger')['n']))
# Original passenger identity, brakes, seat, closed eastern stop and exit.
stops=['passenger','deploy','sit','depart','return','stand','retract']
t={k:click('yard/'+k)['n'] for k in stops}
assert list(t.values())==sorted(set(t.values()))
for k,n in t.items():
 v=by[n]
 assert has(v,k) and not click('yard/'+k)['off']
 assert v['ground']
stock=[r for r in rows if r['coach']]
assert stock and stock[0]['n']>t['passenger'] and stock[-1]['n']==rows[-1]['n']
assert [r['n']for r in stock]==[r['n']for r in rows if r['n']>t['passenger']]
first=stock[0]['coach']
assert first['id']=='m02.ridge-tide.exchange.car.passenger' and len(first['handles'])==5
assert len(set(first['handles']))==5
for r in stock:
 c=r['coach']
 assert c['id']==first['id'] and c['same'] and c['handles']==first['handles']
 assert not c['hold'] and not c['blocked'] and c['receiver'] and not c['donor'] and not c['shaft']
 assert math.dist(list(c['mine'].values()),list(first['mine'].values()))<.01
 if r['stage'] in ('outbound','east','inbound'):
  assert r['seat']=='seated' and c['pass']['revision']==1 and c['lock'] and not c['door'] and not c['fixed']
  assert not r['cap'] and r['busy'] and not c['pass']['capsule']
  assert not any(has(r,k)for k in ('stand','retract','deploy','sit','depart'))
 if r['stage'] in ('outbound','inbound'):
  assert has(r,'stop') and not has(r,'return')
 if r['stage']=='east':assert has(r,'return') and c['brake']=='brake' and c['v']==0
assert [x for x,_ in itertools.groupby(r['stage']for r in stock)]==['calling','docked','outbound','east','inbound','docked']
assert [x for x,_ in itertools.groupby(r['seat']for r in stock)]==['walk','sit','seated','stand','walk']
assert all(r['coach']['total']>=q['coach']['total'] for q,r in zip(stock,stock[1:]))
for name in ('arrived','seated','east-stop','west-stop','standing','off-board','safe-platform','rail-ready'):
 q=at(name);c=q['coach']
 assert c['brake']=='brake' and c['v']==0
assert at('seat-offer')['coach']['floor'] and has(at('seat-offer'),'sit')
assert at('west-stop')['coach']['door'] and at('west-stop')['coach']['fixed'] and not at('west-stop')['coach']['lock']
assert '仅可原车返回' in at('east-stop')['hint']
for name in ('off-board','safe-platform'):
 q=at(name)
 assert q['ground'] and q['cap'] and q['stick'] and not q['busy'] and q['coach']['deck'] and not q['coach']['floor']
assert not at('safe-platform')['coach']['door']
a,e,b=[at(k)['coach']for k in ('arrived','east-stop','west-stop')]
assert [q['legs']for q in [a,e,b]]==[1,2,3]
# The passenger service advances along a composed round trip. Both s and
# totalM increase on the return. Verify the berth and physical body, not s equality.
assert a['berth']==b['berth']=='platform' and e['berth']=='surface'
assert all(abs(q['s']-q['total'])<.001 for q in (a,e,b))
assert 18.7<e['s']-a['s']<18.8 and 18.7<b['s']-e['s']<18.8
assert math.dist(list(a['body'].values()),list(e['body'].values()))>18.
assert at('seated')['p']==at('west-stop')['p']
assert math.dist(list(a['body'].values()),list(b['body'].values()))<.025
assert math.dist(at('seated')['p'],at('west-stop')['p'])<.08
assert 37.4<b['total']-a['total']<37.6 and all(r['coach']['total']==b['total'] for r in span(t['stand'],rows[-1]['n']))
print('Station controls',t)
print('Coach %.3f m empty + %.3f m outbound + %.3f m inbound, onboard total %.3f m'%(a['total'],e['total']-a['total'],b['total']-e['total'],b['total']-a['total']))
print('East lock',at('east-stop')['n'],at('east-stop')['hint'],'west release',at('west-stop')['n'])
# During the transfer the mobile stick remains in the document, while the
# actual riding gate is enforced by busy/capsule and the phase-specific panel.
assert all(has(r,'stop') and not any(has(r,u)for u in ('stand','deploy','sit','retract'))for r in stock if r['stage']=='calling')
assert not has(at('bridge-out'),'sit') and has(at('seat-offer'),'sit')
inside=span(at('seated')['n'],t['depart'])
assert all(r['seat']=='seated' and r['coach']['pass']['revision']==1 and r['p']==inside[0]['p'] for r in inside)
assert all(r['busy'] and not r['cap'] for r in stock if r['seat'] in ('sit','seated','stand'))
assert all(r['ground'] and r['cap'] and not r['busy'] for r in span(at('standing')['n'],at('safe-platform')['n']))
assert at('standing')['coach']['pass']['revision']==2 and at('standing')['coach']['floor']
assert not at('standing')['coach']['deck'] and at('off-board')['coach']['deck']
assert not at('off-board')['coach']['floor'] and at('off-board')['coach']['door']
assert '已回站台' in at('off-board')['hint'] and has(at('safe-platform'),'deploy')
assert all(not has(r,'vista') for r in stock if r['seat']=='walk')
for i,j in ((jump,t['passenger']),(t['deploy'],t['sit']),(t['stand'],t['retract'])):
 assert any(v['kind']=='pointerdown' and v['key']=='stick' and i<v['n']<j and v['cap'] and not v['busy']for v in touch)
assert all(not (q['kind']=='pointerdown' and q['key']=='stick') for q in touch if t['sit']<q['n']<=t['stand'])
print('Walk onto train %.3f m, walk off %.3f m'%(dist(t['deploy'],t['sit']),dist(at('standing')['n'],t['retract'])))
# Runtime.queryObjects was acquired just once. The returned WebGLProgram array
# keeps the same index for a program. A dormant shader can retain its last view
# indefinitely. Use every program whose matrix actually changed at each of the
# six transitions. This selection does not inspect signs, angles or position.
samples=[v['sample'] for v in p['views']]
assert len(samples)==7 and len(set(r['count'] for r in samples))==1
catalog=[{i:a['m'] for a in s['readings'] for i in a['programs']}for s in samples]
def different(a,b):
 return max(abs(x-y)for x,y in zip(a,b))>1e-4
live=set.intersection(*(set(m)for m in catalog))
moving={i for i in live if all(different(a[i],b[i])for a,b in zip(catalog,catalog[1:]))}
static={i for i in live if not any(different(a[i],b[i])for a,b in zip(catalog,catalog[1:]))}
assert len(moving)>=3
print('WebGL changing programs',sorted(moving),'unchanged',len(static),'of',len(live))
def angle(a):return math.atan2(math.sin(a),math.cos(a))
def camera(view):
 s=view['sample']
 assert view['stage'] in ('docked','east') and view['seat']=='seated'
 assert not s['lost'] and s['count']>0
 matches=s['readings']
 assert len(matches)>0
 active=[i for v in matches for i in v['programs']]
 assert len(set(active))==len(active) and max(active)<s['count']
 a=only([a for a in matches if moving.issubset(a['programs'])])
 m=a['m']
 assert len(m)==16 and all(math.isfinite(x) for x in m)
 assert abs(m[15]-1)<1e-5 and max(abs(m[k])for k in [3,7,11])<1e-5
 for i in [0,4,8]:
  for j in [0,4,8]:
   assert abs(sum(m[i+k]*m[j+k]for k in range(3))-int(i==j))<1e-4
 eye=[-sum(m[4*i+k]*m[12+k] for k in range(3))for i in range(3)]
 yaw=math.atan2(-m[2],m[10])
 pos=by[s['n']]['p']
 assert math.dist(pos,view['p'])<.01 and math.dist(eye,a['eye'])<1e-4
 gap=math.dist(pos,eye)
 assert abs(gap-a['distance'])<1e-4 and abs(angle(yaw-a['yaw']))<1e-6
 assert by[s['n']]['seat']=='seated' and by[s['n']]['vista']==view['vista']
 assert (gap>5 if view['vista']=='true' else .8<gap<1.6)
 return dict(n=s['n'],mode=view['vista'],eye=eye,gap=gap,yaw=yaw,programs=len(a['programs']),active=len(active))
def gesture(start,end):
 window=[e for e in touch if e['key']=='world' and start<=e['n']<=end]
 down=only([e for e in window if e['kind']=='pointerdown'])
 up=only([e for e in window if e['kind']=='pointerup'])
 moves=[e for e in window if e['kind']=='pointermove']
 assert moves and down['id']==up['id'] and all(m['captured'] and m['id']==down['id'] for m in moves)
 assert all(e['seat']=='seated' and not e['cap'] and e['trusted'] and e['pointer']=='touch'for e in window)
 assert abs(moves[-1]['y']-down['y'])<.1
 return moves[-1]['x']-down['x']
views={v['label']:camera(v)for v in p['views']}
def turns(label,outside):
 a,b,c=(views[label+'-'+part] for part in ('start','right','left'))
 expected='true' if outside else 'false'
 assert all(v['mode']==expected for v in (a,b,c))
 dx=gesture(a['n'],b['n']);reverse=gesture(b['n'],c['n'])
 assert abs(dx-82)<.3 and abs(reverse+82)<.3
 dr=angle(b['yaw']-a['yaw']);dl=angle(c['yaw']-b['yaw'])
 assert dr>0 and dl<0 and abs(dr-dx*.005)<.015 and abs(dl-reverse*.005)<.015
 assert math.dist(a['eye'],c['eye'])<.05
 assert (math.dist(a['eye'],b['eye'])>1 if outside else math.dist(a['eye'],b['eye'])<.01)
 print(label,[(u['n'],u['programs'],u['active'],round(u['gap'],3))for u in (a,b,c)],
       'right %.3f deg left %.3f deg'%(math.degrees(dr),math.degrees(dl)))
 return dr,dl
assert math.dist(turns('inside-west',False),turns('outside-west',True))<.02
assert len(views)==7 and views['back-inside-west']['mode']=='false'
assert math.dist(views['inside-west-start']['eye'],views['back-inside-west']['eye'])<.05
switch=[e for e in clicks if e['key']=='yard/vista']
assert len(switch)==2 and [q['vista']for q in switch]==['false','true']
assert [e['text'] for e in ev if e['name']=='tap' and 'vista' in e['selector']]==['观景模式','返回车内']
# The optional journal route starts outside the yard, then ends on the railway platform.
route=only([e for e in ev if e['name']=='tap' and 'm04-six-walks' in e['selector']])
assert '松岭南站' in route['text']
assert [v['n'] for v in clicks if v['key']=='map']==[jump,route['n']]
assert click('wayNavigate')['n']==route['n']==click('tour')['n']
assert route['n']>at('safe-platform')['n']
assert len([e for e in clicks if e['key']=='ws-land'])==1
assert any(e['key']=='stick' and e['kind']=='pointerdown' and e['n']>route['n'] for e in touch)
walk=span(at('safe-platform')['n'],at('rail-ready')['n'])
assert all(r['cap'] and not r['busy'] and not r['call'] and r['coach']['v']==0 and not r['coach']['door'] for r in walk)
assert all(not (r['yard'] and r['rail']) for r in walk)
assert all(r['car'][0]=='m02.ridge-tide' and abs(r['car'][1]-1.8)<.001 and r['car'][2]==0 for r in rows)
assert not any(e['key'].startswith('rail/')and e['kind']=='click' for e in touch)
finish=walk[-1]
assert finish['station']=='m02.tide-ledge.b' and finish['service']=='m02.ridge-tide' and has(finish,'call','rail')
assert finish['ground'] and finish['stick'] and not finish['axis'] and not finish['yard']
assert math.dist(finish['p'],[-94.56,29.0568,-194.12])<.4
assert any('已到松岭南站' in (r.get('toast')or '')for r in walk)
notes=['绕到车场北端外','在轨端外向西转','朝北坡双石走','沿双石东侧上坡','向西南上坡脊','过脊线放慢脚步','缓行下坡到站坪东','外沿小转弯','沿站坪入口缓行','沿站坪中线缓行','在站台中部站稳']
guide=[next(r['n']for r in walk if note in r['guide'])for note in notes]
assert guide==sorted(set(guide))
assert all(not has(r,'call','rail')for r in walk if any(note in r['guide']for note in notes))
permitted=[r for r in walk if has(r,'call','rail')]
assert permitted and not any(note in permitted[0]['guide']for note in notes)
end=walk[-1]['n'];start=walk[0]['n']
print('Home',route['n'],guide,'rail enabled',permitted[0]['n'],'waiting',end)
print('Walk %s to %s | %.3f m | longest sampled movement %.3f m'%(start,end,dist(start,end),max(math.dist(a['p'],b['p'])for a,b in zip(walk,walk[1:]))))
print('Observed airborne frames',[q['n']for q in rows if not q['ground']])
print('No Android, hardware performance, further mine service, journal stamp or swept clearance result.')
# stationAt() reports where the active vehicle is parked. The rider's
# rail approach is proven by coordinates, arrival toast and its call offer.
assert finish['rail']==[['call',1,'召唤潮汐矿车']] and '已到松岭南站' in finish['toast']
assert not finish['board'] and finish['anim']=='idle'
assert len(rows)==entry('complete')['frames']==1366 and rows[-1]['n']==entry('complete')['n']==8189
assert len(touch)==380 and len(clicks)==55 and len(p['asked'])==89
assert t=={'passenger':854,'deploy':1562,'sit':2018,'depart':2432,'return':3554,'stand':4676,'retract':5162}
assert (start,route['n'],end)==(5186,5667,8189)
assert guide==[5669,5915,6083,6237,6506,6869,7085,7301,7403,7595,7745]
assert 124.89<dist(start,end)<124.91 and 109.92<dist(route['n'],end)<109.94
waiting=[r for r in walk if r['rail'] and not has(r,'call','rail')]
assert len(waiting)==25 and all(r['rail']==[['call',0,'等候站稳']] for r in waiting)
assert waiting[0]['n']==8009 and [r['n']for r in waiting if '在站台中部站稳' not in r['guide']]==[8141,8147,8153]
assert all(r['axis'] and r['anim']=='walk' for r in waiting[-3:])
assert permitted[0]['n']==8159 and permitted[0]['anim']=='brake' and not permitted[0]['axis']
assert all(r['rail']==[['call',1,'召唤潮汐矿车']] for r in span(8159,end))
assert by[8141]['toast'].startswith('已到松岭南站') and by[8135]['toast'].startswith('步行指引')
print('Call locked | 22 guided + 3 moving, then first available on brake 8159; no vehicle recalled.')
# Explicitly retain the non-ground sample. A rendered interval spans up to six
# solver steps. This cannot establish an exact airborne duration.
air=[r['n']for r in rows if not r['ground']]
assert air==[7559]
prev,mid,after=map(by.__getitem__,[7553,7559,7565])
assert [r['anim']for r in [prev,mid,after]]==['walk','air','walk']
assert prev['axis']==mid['axis']==after['axis'] and prev['axis']
assert not any(q['key']=='jump' for q in touch)
assert all(r['ground'] and r['cap'] for r in rows if r['n']>=after['n'])
print('Ground continuity FAIL |',[(r['n'],r['anim'],round(r['p'][1],4))for r in [prev,mid,after]])
