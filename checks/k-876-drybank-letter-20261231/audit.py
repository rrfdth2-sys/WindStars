"""Validate two independent CPU processes, one disk-backed test profile and every game-authored write.
python3 -B audit.py                           # check the archived receipt, no game or private files
python3 -B audit.py NEW_CPU_LOG NEW_REPORT     # check another native.py output and preserve separately
"""
import sys,os,json,lzma,hashlib,math,re
from pathlib import Path
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def tag(t):return sha(t.encode())
def read(p):return json.loads(p.read_bytes())
def pack(v):return json.dumps(v,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()
def human(v):return (json.dumps(v,sort_keys=True,ensure_ascii=False,indent=1)+'\n').encode()
def distance(p,q):return math.hypot(p[0]-q[0],p[2]-q[2])
def single(rows):
 rows=list(rows);assert len(rows)==1,len(rows)
 return rows[0]
def one(a,**attrs):return single(x for x in a if all(k in x and x[k]==v for k,v in attrs.items()))
def names():
 yield 'identity.json'
 for which in ['earn','restart']:
  for file in ['start.json','end.json','steps.jsonl','orders.jsonl','changes.jsonl','journal.jsonl','stores.jsonl']+(['gestures.jsonl']if which=='earn'else[]):
   yield which+'/'+file
def streams(base):
 # Do not include the isolated slot file, private logs, directory listings or workspace paths.
 return {n:(base/n).read_bytes().decode('utf-8') for n in names()}
def check(f):
 assert sorted(f)==sorted(names())
 assert not re.search(rb'/(?:workspace|home|Users|tmp)/|libfile_[\w-]+|https?://|file://|-----BEGIN|[\w.-]+@[\w.-]+\.\w+',pack(f))
 src=read(here/'source.json')
 ticket=read(here/'web/lease.json')
 assert ticket['archive']==src['archive'] and ticket['web']==src['web'] and ticket['source']==src['source']
 assert ticket['attempts']==1 and not ticket['started'] and not ticket['exclusive'] and ticket['exit']==73
 assert ticket['driver']==sha((here/'visit.mjs').read_bytes()) and ticket['launcher']==src['launcher']
 ident=json.loads(f['identity.json'])
 for k in ('archive','source','web','bindings','template','restore','confirm'):assert ident[k]==src[k]
 assert ident['host']==src['canonicalHost'] and ident['unchanged'] and not ident['browser']
 assert ident['differentProcesses'] and ident['productionMode'] and ident['deps']==3234
 assert ident['publicFiles']==src['public']==70 and ident['playerFiles']==src['players']==120 and ident['webFiles']==src['entries']==101
 assert sorted(ident['files'])==['letter.js','native.py','storage.js']
 for n,v in ident['files'].items():assert sha((here/n).read_bytes())==v
 assert [r['stage']for r in ident['runs']]==['earn','restart']
 assert ident['runs'][0]['startProfile'] is None and ident['runs'][0]['endProfile']==ident['runs'][1]['startProfile']
 assert src['quest']=='windstars.base.hearth.beacon' and src['item']==src['quest']+'.reward'
 bld=src['building'];marks=[bld+'.entry',src['marker'],bld+'.loft']
 assert bld=='windstars.base.hearth' and src['marker']=='windstars.base.strata.hearth'
 assert src['desk']==[58.6,10.1,104.04] and src['radiusXZ']==2.35 and src['verticalTolerance']==1.2
 def ids(received,count):
  return dict(stars=[],unlocked=['windstars.base.site.meadow'],visits=marks[:count],enabled=[],
       quests=[src['quest']] if received else [],items=[src['item']] if received else [])
 def values(received,count):
  return {k:sorted(tag(i)[:16]for i in vals)for k,vals in ids(received,count).items()}
 def projection(p,received,visits):
  assert p['schema']==2
  for field,arr in ids(received,visits).items():
   assert p['fields'][field]==sha(pack(arr)),field
   assert p['counts'][field]==len(arr),field
  if received:
   assert p['at']['region']==tag(bld) and p['at']['layer']=='L0'
   assert p['high']==2 and p['adaptive']==False
   rel=p['at']['offset']
   assert math.hypot(rel[0]+2.4,rel[2]+2.96)<2.35 and abs(rel[1]-3.6)<1.2
 prefix='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
 expected={'v2':tag(prefix+'windstars.save.2'),'compatibility':tag(prefix+'wind-stars-v1'),'navigation':tag('windstars.u01-g-copy-v2.wayfinding.1')}
 def summary(b):return {'bytes':len(b),'sha256':sha(b)}
 old=summary(b'{"open":[0],"found":[]}')
 nav=summary(b'{"target":null,"signs":true}')
 report={}
 current={}
 grantSteps=[]
 snapshots=[]
 updates=[]
 peer=None
 readAction=[]
 walks=[]
 beforeExit=None
 for part,meta in enumerate(ident['runs']):
  stage=meta['stage'];fresh=not part
  def raw(n):return f[stage+'/'+n]
  def rows(name):return [json.loads(l) for l in raw(name+'.jsonl').splitlines()]
  start=json.loads(raw('start.json'));end=json.loads(raw('end.json'))
  steps=rows('steps');orders=rows('orders');changes=rows('changes');journal=rows('journal');stores=rows('stores')
  at=lambda n: steps[n-1]
  assert start['fresh']==fresh and start['source']==src['source']==end['source']
  assert start['prefixHash']==tag(prefix) and start['menuLayers']==['L-2','L-1','L0','L+1','L+2']
  assert meta['verified'] and meta['code']==0 and end['live'] and not end['dialog'] and not end['buttons']
  assert meta['through']==len(steps)==end['through']==end['solves'] and end['count']==int(fresh)
  assert meta['steps']==end['hash']==tag(raw('steps.jsonl'))
  assert [i['n']for i in steps]==list(range(1,len(steps)+1))
  for x in steps:
   peer=peer or x['peer']
   assert x['solve']==x['restore']==x['n'] and x['bypass']==0 and x['active']==106+x['wake']-x['retire']
   assert x['peer']==peer and x['identity'] and x['guard']==[5,2] and x['buffers']==[1,1] and x['receiver']==[True]*5
   assert not any(x[k]for k in ['busy','mounted','calling','donor','wet','swim','flight','glide','wall','support','guideActive','keys'])
   assert x['hp']==100 and x['cap'] and x['layer']=='L0' and x['noPublic'] and x['v']==0
   assert abs(x['s']-1.8)<1e-7 and x['load']=='m02.ridge-tide'
  for log in (journal,orders,changes,stores):
   assert [x['n']for x in log]==sorted(x['n']for x in log)
  seen=[i['name']for i in journal]
  assert seen==(['spawn','porch','opened','upstairs','outside','offered','claimed','distant','returned','read-again','final']if fresh else['reopened','reopened-read','final'])
  checkpoints={x['name']:x for x in journal}
  wire=raw('steps.jsonl').splitlines(True)
  for x in journal:
   n=x['n'];state=x['live'];save=x['save']
   assert x['hash']==tag(''.join(wire[:n]))
   assert not x['dialog'] and x['pass']==stage and state['n']==n and state['p']==at(n)['p']
   assert state['ground'] and not state['air'] and state['v']<.1 and state['anim']=='idle'
   assert state['cap'] and not state['busy'] and state['hp']==100 and state['l']=='L0'
   assert save['protected']and save['compatible']and save['writable']and save['quality']==2 and not save['adaptive']
   assert save['legacy']==old['sha256'] and save['oldBytes']==old['bytes']
   assert save['data']==save['slot'] and save['samePrefs']==x['slot']['fields']['prefs']
   received=(not fresh or seen.index(x['name'])>=seen.index('claimed'))
   count=0 if x['name']=='spawn' else 2 if x['name']in('porch','opened') else 3
   assert save['slot']==values(received,count)
   projection(x['slot'],received,count)
   if count==3:assert state['place']=='听风楼 · 二层' and state['region']==bld
   snapshots.append(dict(stage=stage,name=x['name'],n=n,at=state['p'],place=state['place'],prompt=state['prompt'],
      counts=x['slot']['counts'],main=save['main'],bytes=save['primaryBytes'],compatibility=save['legacy']))
  assert end['save']==journal[-1]['save'] and start['save']==journal[0]['save']
  assert stores[0]['type']=='open' and stores[-1]['type']=='close'
  assert stores[0]['file']==(None if fresh else beforeExit['file'])
  assert stores[-1]['file']['sha256']==meta['endProfile']
  assert all(x['pass']==stage and 0<=x['n']<=len(steps)for x in stores)
  if fresh:
   assert not stores[0]['keys'] and stores[0]['slot'] is None
  else:
   assert all(stores[0][k]==beforeExit[k] for k in ['file','keys','slot'])
   projection(stores[0]['slot'],True,3)
  chain=[]
  got=not fresh
  for e in stores[1:-1]:
   assert e['type']=='setItem' and e['key']==expected[e['role']] and e['prior']==current.get(e['role'])
   current[e['role']]=e['after']
   if e['role']!='v2':
    assert fresh and e['prior'] is None and e['slot'] is None
    assert e['after']==({'compatibility':old,'navigation':nav}[e['role']])
    continue
   state=e['slot'];n=e['n']
   if state['counts']['quests']and not got:
    assert fresh
    grantSteps.append(n);got=True
   projection(state,got,state['counts']['visits'])
   assert state['counts']['visits']<=3
   assert state['at'] is None or state['at']['layer']=='L0'
   chain.append(e)
   updates.append(dict(stage=stage,n=n,counts=state['counts'],before=e['prior'],after=e['after']))
  assert got and chain and chain[-1]['slot']==stores[-1]['slot']
  assert {k:v for k,kh,v in stores[-1]['keys'] if kh==expected[k]}==current
  assert len(stores[-1]['keys'])==3 and current['compatibility']==old and current['navigation']==nav
  assert chain[-1]['file']==stores[-1]['file']
  assert all(e['slot']['fields']['prefs']==journal[0]['slot']['fields']['prefs'] for e in chain[int(fresh):])
  if not fresh:
   assert chain[0]['n']==0
   first=stores[0]['slot']
   diff=[k for k,v in first['fields'].items() if chain[0]['slot']['fields'][k]!=v]
   assert diff==['position'] and distance(chain[0]['slot']['at']['offset'],first['at']['offset'])<.1
   assert abs(chain[0]['slot']['at']['offset'][1]-first['at']['offset'][1])<.1
  beforeExit=stores[-1]
  for j in journal:
   assert any(e['n']<=j['n'] and e['after']['sha256']==j['save']['main'] and e['slot']==j['slot']for e in chain)
  assert all(ch['p']==at(ch['n'])['p']for ch in changes)
  assert all(not e.get('slot') or e['slot']['counts']['visits']==(3 if not fresh else sum(c['n']<=e['n']for c in changes[1:4])) for e in stores)
  assert [ch['values']for ch in changes]==([values(False,i)for i in range(4)]+[values(True,3)]if fresh else [values(True,3)])
  for ev in orders:
   if ev['stage']!='up':continue
   down=one(orders,name=ev['name'],stage='down')
   assert ev['n']==down['n']+1 and ev['pointerId']==down['pointerId'] and not ev['captured']
   assert down['enabled']and down['target']==ev['target']=='F' and at(down['n'])['p']==down['p']
   assert ev['prior']==[e for e in chain if e['n']<ev['n']][-1]['after']['sha256']
   assert ev['after']==[e for e in chain if e['n']<=ev['n']][-1]['after']['sha256']
   if ev['name']=='door':
    assert fresh and down['prompt']=='推开木门'and ev['prompt']=='合上木门'and ev['notices']==['右侧木梯通往阁楼']
    assert ev['prior']==ev['after']
    continue
   claim=ev['name']=='claim'
   assert down['prompt']==('收取旅人的信' if claim else '重读旅人的信')and ev['prompt']=='重读旅人的信'
   assert down['place']=='听风楼 · 二层' and ev['notices']==[src['letter']]
   assert distance(down['p'],src['desk'])<2.35 and abs(down['p'][1]-10.1)<1.2
   assert (ev['prior']!=ev['after'])==claim
   assert sum(x['n']==ev['n']for x in chain)==int(claim)
   readAction.append(dict(stage=stage,name=ev['name'],n=ev['n'],xz=distance(down['p'],src['desk']),prompt=down['prompt'],after=ev['prompt'],written=claim))
  air=[x['n']for x in steps if not x['ground'] or x['air']]
  for c in journal:
   cur=c['live']
   if cur['prompt'] in ['重读旅人的信','收取旅人的信']:
    assert cur['place']=='听风楼 · 二层' and distance(cur['p'],src['desk'])<2.35
    assert cur['prompt']==('重读旅人的信' if c['slot']['counts']['quests'] else '收取旅人的信')
  if fresh:
   transfer=one(orders,stage='map')
   assert transfer['selected']['id']==src['marker']and '听风楼'in transfer['selected']['title'] and transfer['selected']['enabled']
   assert transfer['title'].startswith('自由传送 · L0')and len(transfer['tabs'])==5
   jumps=[v['n']for u,v in zip(steps,steps[1:])if distance(u['p'],v['p'])>1]
   assert jumps==[transfer['n']+1] and at(jumps[0])['phase']=='hearth-marker'
   assert distance(journal[0]['live']['p'],[0,0,115])<.1
   assert distance(checkpoints['porch']['live']['p'],[61,0,114])<.25
   assert checkpoints['porch']['live']['prompt']=='推开木门' and checkpoints['opened']['live']['prompt']=='合上木门'
   assert all(n<checkpoints['porch']['n']for n in air)
   assert all(x['ground'] and not x['air']for x in steps[checkpoints['porch']['n']-1:])
   negative=one(orders,stage='negative')
   assert negative['target']=='F'and negative['notices']==[] and not negative['prompt'] and negative['prior']==negative['after']
   assert distance(negative['p'],src['desk'])>2.35 and negative['p']==checkpoints['outside']['live']['p']
   assert not any(e['n']==negative['n'] for e in chain)
   assert checkpoints['offered']['live']['prompt']=='收取旅人的信'
   out=checkpoints['distant']['live']
   assert distance(out['p'],src['desk'])>=2.35 and out['prompt']==''
   assert checkpoints['returned']['live']['prompt']=='重读旅人的信'
   claimN=one(orders,stage='up',name='claim')['n']
   assert grantSteps==[claimN] and changes[-1]['n']==claimN
   assert one(chain,n=claimN)['after']['sha256']==checkpoints['claimed']['save']['main']
   assert changes[-1]['phase']=='claim' and changes[-1]['recent'][-1]==src['letter']
   assert all(e['n']!=one(orders,stage='up',name='read-again')['n'] for e in chain)
   gestures=rows('gestures')
   segments=['threshold','stair-base','stair-climb','to-desk','away','back']
   assert len(gestures)==3*len(segments)
   assert [e['name']for e in orders if e['stage']=='walk']==segments
   for k,name in enumerate(segments):
    begin=one(orders,name=name,stage='walk');stop=one(orders,name=name,stage='rest')
    i,j=begin['n'],stop['n']
    assert begin['from']==at(i)['p']and stop['to']==at(j)['p']and stop['ground']
    down,move,up=gestures[k*3:k*3+3]
    assert down[:3]==move[:3]==[i,stage,name]and up[1:3]==[stage,name] and i<up[0]<j
    assert [v[5]for v in (down,move,up)]==['pointerdown','pointermove','pointerup']
    assert down[6:]==up[6:]==[0,0]and .65<math.hypot(*move[6:])<.85
    assert all(q['phase']==name and q['ground']and not q['air']and q['stick']==(move[6:] if q['n']<=up[0] else [0,0]) for q in steps[i:j])
    ds=[distance(u['p'],v['p'])for u,v in zip(steps[i-1:j-1],steps[i:j])]
    assert max(ds)<.12 and sum(ds)>1 and abs(stop['to'][begin['axis']]-begin['goal'])<.33
    walks.append(dict(name=name,steps=[i+1,j],start=begin['from'],end=stop['to'],xz=sum(ds),dy=stop['to'][1]-begin['from'][1],maxStepXZ=max(ds),grounded=j-i))
   stairs=walks[2]
   assert abs(stairs['dy']-3.6)<.09
   assert all(x['stick']==[0,0] for x in steps if x['phase']not in segments)
   assert len(steps)>checkpoints['returned']['n']>checkpoints['distant']['n']>claimN
   beforePosition=journal[-1]['live']['p']
   outsideDistance=distance(negative['p'],src['desk'])
   backDistance=distance(out['p'],src['desk'])
  else:
   assert not any(x['stage']in ('map','walk')for x in orders)
   assert all(x['stick']==[0,0]and distance(x['p'],beforePosition)<.15 for x in steps)
   assert not any(n>=journal[0]['n']for n in air)
   homeAt=journal[0]['live']['p']
   assert math.dist(homeAt,beforePosition)<.15 and journal[0]['live']['prompt']=='重读旅人的信'
   assert all(e['slot']['fields']['items']==stores[0]['slot']['fields']['items']and
    e['slot']['fields']['quests']==stores[0]['slot']['fields']['quests']for e in chain)
   assert (stores[0]['keys'][0][2]==stores[-1]['keys'][0][2] and stores[0]['file']==stores[-1]['file'])
  assert one(orders,stage='open')['name']=='close-map'
  report[stage]=dict(steps=len(steps),grounded=sum(s['ground']for s in steps),air=air,
   noBypass=True,stepsHash=meta['steps'],fresh=fresh,startProfile=meta['startProfile'],exitProfile=meta['endProfile'],
   mapTransfers=int(fresh),mainWrites=len(chain),closePrimary=current['v2'],backupsWritten=0)
 assert len(grantSteps)==1 and [e['name'] for e in readAction]==['claim','read-again','reopened-read']
 assert ident['total']==sum(r['steps']for r in report.values())
 return dict(status='PASS for the isolated CPU host, original game callbacks and two-process test storage',
  scope='New save at meadow, map to lodge, door, stairs, out-of-range negative, claim, walk away, return, read, cold CPU restart using the same new storage directory, reread.',
  source=src['source'],web=src['web'],package=src['archive'],validatedFiles={n:tag(v)for n,v in f.items()},
  task=src['quest'],reward=src['item'],rewardTransitions=len(grantSteps),rewardAt=grantSteps[0],visits=marks,
  controls=readAction,issuedOnlyOnce=True,firstNegativeRadius=outsideDistance,afterLeavingRadius=backDistance,
  passByProcess=report,loggedSteps=ident['total'],walk=walks,walkingSteps=sum(e['grounded']for e in walks),
  toDeskXZ=sum(e['xz']for e in walks[:4]),totalWalkXZ=sum(e['xz']for e in walks),heightGain=stairs['dy'],
  restart=dict(before=beforePosition,again=homeAt,xz=distance(beforePosition,homeAt),dy=homeAt[1]-beforePosition[1],
     sameProfileOnColdOpenAndFinalClose=True,stepZeroPositionResaved=any(e['stage']=='restart'and not e['n']and e['before']!=e['after']for e in updates)),
  protection=dict(compatibility=current['compatibility'],unchangedAfterCreation=True,scope='new data only',unscopedSaveWrites=0,separateNavigationWrites=1),
  guard=dict(vehicleCount=5,lifts=2,barriers=2,openAuthority=False,addedTrackMetres=0,groundedDuringAllWalking=True,extraTeleports=0),
  checkpoints=snapshots,slotChanges=updates,webRun={'status':'NOT RUN','cause':ticket['result'],'started':False,'attempts':ticket['attempts']},
  notRun=['rendered Web input, browser storage and cold restart on this quest','Windows','Android','hardware FPS','audio','inventory UI and use of the reward'])
def main():
 if len(sys.argv)==1:
  data=here/'cpu'
  blob=(data/'receipt.json.xz').read_bytes()
  raw=lzma.decompress(blob);files=json.loads(raw)
  assert pack(files)==raw
  verified=check(files)
  assert human(verified)==(data/'result.json').read_bytes()
 elif len(sys.argv)==3:
  log,data=[Path(x).resolve()for x in sys.argv[1:]]
  assert not data.exists()
  files=streams(log)
  verified=check(files)
  raw=pack(files);blob=lzma.compress(raw,preset=6)
  assert json.loads(lzma.decompress(blob))==files
  data.mkdir(mode=0o700)
  (data/'receipt.json.xz').write_bytes(blob)
  (data/'result.json').write_bytes(human(verified))
 else:raise SystemExit(__doc__)
 print(verified['status'],verified['loggedSteps'],verified['totalWalkXZ'],sha(blob),sha(raw))
if __name__=='__main__':main()
