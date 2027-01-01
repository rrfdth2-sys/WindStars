"""Check physical touch dispatch in a no-WebGL DOM fixture. The game is not running."""
import json,lzma,hashlib,sys,re
from itertools import combinations
from pathlib import Path
if not __debug__:raise SystemExit('enable assertions')
root=Path(__file__).resolve().parent
def read(n):return (root/n).read_bytes()
def get(n):return json.loads(read(n))
def sha(b):return hashlib.sha256(b).hexdigest()
def save(n,b):
 p=root/n
 if p.exists():assert p.read_bytes()==b
 else:
  with p.open('xb')as f:f.write(b)
if len(sys.argv)==2:
 work=Path(sys.argv[1])
 raw=(work/'dom.jsonl').read_bytes()
 stamp=(work/'dom-lease.json').read_bytes()
 assert not re.search(rb'(/(?:workspace|home|Users|tmp)/|libfile_|file://|https?://|-----BEGIN|"payload":|\.save\.2|Profile/)',raw+stamp)
 assert raw.endswith(b'\n')
 save('dom.jsonl.xz',lzma.compress(raw))
 save('dom-lease.json',stamp)
 assert lzma.decompress(read('dom.jsonl.xz'))==raw
raw=lzma.decompress(read('dom.jsonl.xz'))
rows=list(map(json.loads,raw.splitlines()))
assert len(rows)==129 and rows.pop()==dict(test='closed',closed=True,errors=0)
ticket=get('dom-lease.json');ident=get('identity.json');build=get('build.json')
assert ticket['attempts']==1 and ticket['exit']==0 and ticket['driver']==sha(read('dom.mjs'))
assert build['row']=='c602650d1d2f82a6e2385d0592217864ad2283d9c77285227f16d09b7dd0a48e'
assert build['before']==ident['app']['web'] and build['identity']==sha(read('identity.json'))
assert build['art']==ident['app']['art'] and build['artCount']==70 and build['jsChanges']==0
assert build['candidateSource']==get('source.json')['after']and get('source.json')['label']==sha(read('berth-label.css'))
def ev(q,kind):return [r for r in q['events'] if r['type']==kind]
def one(q,kind):r,=ev(q,kind);return r
def clicks(q):return [r['key']for r in ev(q,'click')]
def xy(q):return q['x'],q['y']
def rect(q):return q['left'],q['top'],q['w'],q['h']
def fits(K,w,h):
 for name,k in K.items():
  assert k['hit']and all(k['edges']) and k['left']>=0 and k['top']>=0
  assert k['left']+k['w']<=w and k['top']+k['h']<=h
  if name!='settings':assert k['h']>=44 and k['w']>=46
 for a,b in combinations(K.values(),2):
  assert any(a[x]+a[size]<=b[x] or b[x]+b[size]<=a[x] for x,size in [('left','w'),('top','h')])
 a=K['auto']; x,y,r,t=a['text']
 assert a['label'] in ['手动停靠','取消手动停靠']
 assert a['lines']==1 and a['wrap']=='nowrap' and a['scroll']==a['client']and a['visibility']=='visible'and a['display']!='none'
 assert 0<x and 0<y and r>0 and t>0 and x+r<a['w'] and y+t<a['h']
 if not a['off']:assert a['opacity']=='1'
 if 'west'in K:
  assert 'main'in K and max(K[n]['top']+K[n]['h']for n in ['main','west'])<min(K[n]['top']for n in ['forward','back','auto','exit'])
def act(q):return {n:xy(q['keys'][n])for n in ['auto','forward','back','exit','settings']}
tally=[];count=0
for w,h in [(800,400),(640,360),(844,390),(432,280)]:
 unrelated=[]
 for after in [False,True]:
  label='after' if after else 'before'
  cases={r['test']:r for r in rows if r['version']==label and (r['width'],r['height'])==(w,h)}
  assert len(cases)==16
  meta=cases.pop('layout');events=[]
  assert 'Chromium '+meta['browser']==ident['browser']and meta['fixtureOnly'] and meta['noWorldBoot'] and not meta['scriptCount']and meta['touch']and meta['has']
  assert meta['resolution']==[w,h] and meta['asset']==build['after'if after else'row']
  assert meta['css']==(build['candidateCSS'] if after else 'f16c69f836e0763314cdefa908f9c0f345475d76b0b9549ab1ade86c004239f7')
  assert meta['originalTemplate']=='d1ef60e671a46d3fb35e9768ede1100a3d74ddb5badda750caad6c5e8ccb5275'
  for k,q in cases.items():
   for e in q['events']:assert e['trusted'] and e['pointer']=='touch' and e['type']!='pointermove'
   assert not q['finish']['active'] and not q['finish']['dialog']
   events+=q['events']
   for st in q.values():
    if isinstance(st,dict) and 'keys'in st and not st['dialog']:fits(st['keys'],w,h)
  edges=[];peak=0
  for arrival in [True,False]:
   for key in ['forward','back']:
    for side in ['L','R']:
     name='-'.join(['arrival'if arrival else'longer',key,side]);q=cases[name]
     d,u,c=[one(q,t)for t in ('pointerdown','pointerup','click')]
     assert d['id']==u['id']==c['id'] and xy(d)==xy(u)==xy(c)==xy(q['p'])
     assert d['key']==d['under']==u['key']==key and u['captured']
     start,move,hidden,finish=[q[n]for n in ('before','during','hidden','changed')]
     assert q['p']['x']==start['keys'][key][side] and start['keys'][key]['hit']
     assert move['keys']['west']['off']and move['keys']['main']['off']
     assert 'west' not in hidden['keys']and 'main'not in hidden['keys']
     assert move['active']==hidden['active']==finish['active']==[key]
     assert (hidden['keys']['auto']['label']=='取消手动停靠')==arrival
     assert (finish['keys']['auto']['label']=='手动停靠')==arrival
     assert act(move)==act(hidden)
     if after:
      assert act(start)==act(move)==act(hidden)==act(finish)
      assert all(rect(hidden['keys'][k])==rect(finish['keys'][k])for k in act(finish))
      assert finish['keys']['auto']['w']==(112 if w>450 else 94)
      assert not q['finish']['menu']
      correction=key
     else:
      assert abs(hidden['keys'][key]['x']-finish['keys'][key]['x'])==(15 if w>450 else 12)
      correction={'arrival-forward-L':'world','arrival-back-L':'forward','longer-forward-R':'back','longer-back-R':'auto'}.get(name,key)
     assert u['under']==c['key']==c['under']==correction and clicks(q)==[correction]
     peak=max(peak,max(abs(move['keys'][k]['left']-hidden['keys'][k]['left']) for k in act(move)))
     edges.append([name,d['x'],u['x'],c['key']])
  dis=cases['disabled']
  assert not clicks(dis)and [e['key']for e in ev(dis,'pointerdown')]==['west','main','auto'] and all(e['disabled']for e in dis['events'])
  for on in ['visible','hidden']:
   q=cases['gear-'+on]
   assert clicks(q)==['settings','close']and q['opened']['dialog']and q['opened']['keys']['close']['hit']
   assert q['base']['keys']['settings']['hit'] and (('main'in q['base']['keys'])==(on=='visible'))
  changed=cases['change-points']
  assert clicks(changed)==['west','main']and changed['toWest']['keys']['west']['pressed']=='true'and changed['finish']['keys']['main']['pressed']=='true'
  q=cases['choose-cancel']
  assert clicks(q)==['auto','m02.tide-ledge.b','auto','auto','auto']
  assert [q[n]['menu']for n in ['original','opened','chosen','reset','fresh','finish']]==[False,True,False,False,True,False]
  s,l=q['original']['keys'],q['chosen']['keys']
  assert s['auto']['label']==q['reset']['keys']['auto']['label']=='手动停靠'and l['auto']['label']=='取消手动停靠'
  if after:assert all(act(q[n])==act(q['original'])for n in ['opened','chosen','reset','fresh','finish'])
  q=cases['two-cancel-fresh']
  downs=ev(q,'pointerdown');cancels=ev(q,'pointercancel')
  assert [v['key']for v in downs]==['forward','back','auto','auto'] and not downs[1]['primary']
  assert len(set(v['id']for v in downs))==4 and [v['id']for v in cancels]==[v['id']for v in downs[:2]]
  assert [v['id']for v in ev(q,'click')]==[v['id']for v in downs[2:]] and clicks(q)==['auto','auto']
  assert q['two']['active']==q['resized']['active']==['forward','back']and not q['cleared']['active']and q['reopened']['menu']and not q['finish']['menu']
  unrelated.append(cases['no-shaft']['other']['keys'])
  tally.append(dict(view=[w,h],version=label,events=len(events),trials=len(cases),shortWidth=s['auto']['w'],longWidth=l['auto']['w'],
    font=l['auto']['font'],longText=l['auto']['text'],backShort=xy(s['back']),backLong=xy(l['back']),branchRawLeftDrift=peak,edges=edges,
    gearBoth=True,disabledSuppressed=True,cancelledPointers=len(cancels),freshClicks=len(ev(q,'click'))))
  count+=len(events)
 assert unrelated[0]==unrelated[1]
assert count==1000
print(json.dumps(dict(scope='Chromium touch, offline DOM fixture, real template with fixture callbacks only',sha256=sha(raw),bytes=len(raw),rows=len(rows)+1,
 trials=sum(r['trials']for r in tally),trusted=count,edgeHolds=sum(len(r['edges'])for r in tally),unrelatedRowUnchanged=True,results=tally),indent=1))
