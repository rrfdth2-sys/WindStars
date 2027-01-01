"""Re-read actual browser touch trace from the isolated panel fixture (no world)."""
import json,lzma,sys,hashlib,re
from pathlib import Path
if not __debug__:raise SystemExit('enable assertions')
root=Path(__file__).resolve().parent
def read(k):return (root/k).read_bytes()
def sha(b):return hashlib.sha256(b).hexdigest()
def get(k):return json.loads(read(k))
if len(sys.argv)==2:
 work=Path(sys.argv[1])
 stamp=(work/'dom-lease.json').read_bytes()
 raw=(work/'dom.jsonl').read_bytes()
 assert raw.endswith(b'\n')and not re.search(rb'(/(?:workspace|home|Users|tmp)/|libfile_|file://|https?://|-----BEGIN|@\w+\.\w+|"payload":|\.save\.2|Profile/)',raw+stamp)
 with(root/'dom.jsonl.xz').open('xb')as f:f.write(lzma.compress(raw))
 with(root/'dom-lease.json').open('xb')as f:f.write(stamp)
buf=lzma.decompress(read('dom.jsonl.xz'))
rows=list(map(json.loads,buf.splitlines()))
assert len(rows)==79 and rows.pop()==dict(test='closed',closed=True,errors=0)
ticket=get('dom-lease.json');base=get('identity.json');built=get('build.json')
assert ticket['driver']==sha(read('dom.mjs'))and ticket['exit']==0 and ticket['attempts']==1
assert built['before']==base['app']['web']and built['art']==base['app']['art']and built['jsChanges']==0
assert built['identity']==sha(read('identity.json'))
def events(q,t):return [r for r in q['events']if r['type']==t]
def one(q,t):r,=events(q,t);return r
def clicks(q):return [r['key']for r in events(q,'click')]
def point(r):return [r['x'],r['y']]
def box(p):return point(p)+[p['w'],p['h']]
def fits(b,w,h):
 return b['hit'] and b['x']-b['w']/2>=-.5 and b['x']+b['w']/2<=w+.5 and b['y']-b['h']/2>=-.5 and b['y']+b['h']/2<=h+.5
def apart(a,b):return abs(a['x']-b['x'])+.5>=(a['w']+b['w'])/2 or abs(a['y']-b['y'])+.5>=(a['h']+b['h'])/2
def panel(state,w,h):
 keys=state['keys']
 for k,b in keys.items():
  assert fits(b,w,h),(k,w,h,b)
  if k not in ('settings','m02.tide-ledge.b'):assert b['h']>=44
  for j,c in keys.items():
   if k!=j:assert apart(b,c),(k,j,w,h)
 assert 'settings'in keys
 assert not state['active']and not state['dialog']
res=[];templates=set()
for size in [[800,400],[640,360],[844,390]]:
 for version in ('before','after'):
  w,h=size;cases={r['test']:r for r in rows if [r['width'],r['height']]==size and r['version']==version}
  assert len(cases)==13
  meta=cases.pop('layout');templates.add(meta['originalTemplate'])
  assert meta['resolution']==size and meta['asset']==built[version] and meta['css']==built['originalCSS'if version=='before'else'candidateCSS']
  assert meta['fixtureOnly']and not meta['scriptCount']and meta['noWorldBoot']and meta['touch']and meta['has']
  assert 'Chromium '+meta['browser']==base['browser']
  allEvents=[]
  for k,q in cases.items():
   assert all(e['trusted']and e['pointer']=='touch'for e in q['events'])
   assert not events(q,'pointermove')
   assert not q['finish']['active']and not q['finish']['dialog']
   if version=='after':panel(q['finish'],w,h)
   allEvents+=q['events']
  gates=[]
  for k in ('forward-appear','back-appear','forward-hide','back-hide','forward-cancel'):
   q=cases[k];name=k.split('-')[0]
   start=one(q,'pointerdown');up=one(q,'pointercancel' if k.endswith('cancel')else'pointerup')
   assert start['key']==start['under']==up['key']==name and start['id']==up['id']
   assert q['during']['active']==q['changed']['active']==[name] and not q['finish']['active']
   a=q['before']['keys'][name];b=q['changed']['keys'][name]
   assert point(start)==point(up)==point(a)
   assert a['hit']and b['hit'] and not a['off']and not b['off']
   if k.endswith('cancel'):assert not clicks(q)
   else:
    assert up['captured']and one(q,'click')['id']==start['id']
    if version=='before':
     key={'forward-appear':'auto','back-appear':'main','forward-hide':'world','back-hide':'world'}[k]
     assert clicks(q)==[key] and up['under']==key and abs(a['x']-b['x'])==120
     assert q['finish']['menu']==(key=='auto')
    else:
     assert clicks(q)==[name]and up['under']==name and not q['finish']['menu']
   if version=='after':
    for target in ('forward','back','auto','exit','settings'):
     assert box(q['before']['keys'][target])==box(q['during']['keys'][target])==box(q['changed']['keys'][target])
    if k.endswith('appear'):
     for target in ('west','main'):
      assert q['during']['keys'][target]['off']and not q['changed']['keys'][target]['off']
      assert q['changed']['keys'][target]['y']<b['y']
   gates.append(dict(test=k,start=point(a),end=point(b),received=up['under'],clicks=clicks(q),picker=q['finish']['menu']))
  dis=cases['disabled-branch']
  assert dis['off']['keys']['west']['off']and not clicks(dis) and one(dis,'pointerdown')['disabled']
  for k in ('gear-hidden','gear-visible'):
   q=cases[k]
   assert clicks(q)==['settings','close']and q['opened']['dialog']and q['opened']['keys']['close']['hit']
   assert q['base']['keys']['settings']['hit']
  q=cases['manual-cancel']
  assert clicks(q)==['auto','auto']and q['picker']['menu']and not q['finish']['menu']
  q=cases['manual-pick'];assert clicks(q)==['auto','m02.tide-ledge.b']and not q['finish']['menu']
  q=cases['branch-controls']
  assert clicks(q)==['west','main']and q['toWest']['keys']['west']['pressed']=='true'and q['finish']['keys']['main']['pressed']=='true'
  q=cases['two-and-fresh'];downs=events(q,'pointerdown')
  assert len(downs)==4 and [x['key']for x in downs]==['forward','back','auto','auto']
  assert len({r['id']for r in downs})==4 and not downs[1]['primary'] and q['two']['active']==['forward','back']
  assert not q['cleared']['active']and q['fresh']['menu']and not q['finish']['menu']and clicks(q)==['auto','auto']
  res.append(dict(version=version,viewport=size,events=len(allEvents),holds=gates,gearAtBothLayouts=True,disabledNoClick=True,pickerCancelAndPick=True,shaftKeys=True,twoContactsThenFreshTap=True))
assert len(templates)==1
print(json.dumps(dict(scope='Offline DOM with P1 template and controller-like capture only; fixture state, no game',rawSHA256=sha(buf),rows=79,airgapped=True,templateSHA256=templates.pop(),trustedEvents=sum(x['events']for x in res),reports=res),indent=1))
