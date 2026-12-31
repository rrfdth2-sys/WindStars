"""Audit only the independent CPU evidence of the clue location. No browser and no game writes."""
from audit import deidentified,gap,only,vals
from lineage import *
import lzma,itertools,math,io
def files():
 yield 'identity.json'
 for part in ('earn','restart'):
  for n in ['start.json','end.json','steps.jsonl','orders.jsonl','changes.jsonl','gestures.jsonl','journal.jsonl','stores.jsonl']:
   yield part+'/'+n
def check(f):
 assert sorted(f)==sorted(files())
 deidentified(compact(f))
 src=check_source()
 ident=json.loads(f['identity.json'])
 for k in ('archive','source','web','bindings','template','restore','confirm'):assert ident[k]==src[k]
 assert ident['unchanged']and not ident['browser']and ident['differentProcesses']and ident['productionMode']and ident['deps']==3234
 assert ident['publicFiles']==src['public']==70 and ident['playerFiles']==src['players']==120 and ident['webFiles']==src['entries']==101
 assert sorted(ident['files'])==['letter.js','native.py','storage.js']
 for n,v in ident['files'].items():assert digest(ref/n)==v
 assert ident['testDriver']==digest(here/'gate.js') and ident['assembler']==digest(here/'moon.py')
 assert vals(ident['runs'],'stage')==['earn','restart']
 assert ident['runs'][0]['startProfile']is None and ident['runs'][0]['endProfile']==ident['runs'][1]['startProfile']
 gate='windstars.base.moon.open'
 prefix='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
 expected=dict(v2=key(prefix+'windstars.save.2'),compatibility=key(prefix+'wind-stars-v1'),navigation=key('windstars.u01-g-copy-v2.wayfinding.1'))
 mirror=dict(bytes=23,sha256=key('{"open":[0],"found":[]}'))
 nav=dict(bytes=28,sha256=key('{"target":null,"signs":true}'))
 current={};beforeExit=None;peer=None;summary=[];crossings=[];updated=[]
 for part,meta in enumerate(ident['runs']):
  stage=meta['stage'];fresh=not part
  def raw(n):return f[stage+'/'+n]
  def rows(name):return [json.loads(l) for l in raw(name+'.jsonl').splitlines()]
  start=json.loads(raw('start.json'));end=json.loads(raw('end.json'))
  steps=rows('steps');orders=rows('orders');changes=rows('changes');journal=rows('journal');stores=rows('stores')
  at=lambda n:steps[n-1]
  assert start['fresh']==fresh and start['source']==src['source']==end['source']
  assert start['prefixHash']==key(prefix) and start['menuLayers']==['L-2','L-1','L0','L+1','L+2']
  assert meta['verified'] and meta['code']==0 and end['live'] and not end['dialog'] and not end['buttons']
  assert meta['through']==len(steps)==end['through']==end['solves'] and end['count']==int(fresh)
  assert meta['steps']==end['hash']==key(raw('steps.jsonl'))
  assert vals(steps,'n')==list(range(1,len(steps)+1))
  for x in steps:
   peer=peer or x['peer']
   assert x['solve']==x['restore']==x['n'] and x['bypass']==0 and x['active']==106+x['wake']-x['retire']
   assert x['peer']==peer and x['identity'] and x['guard']==[5,2] and x['buffers']==[1,1] and x['receiver']==[True]*5
   assert not any(x[k]for k in ['busy','mounted','calling','donor','wet','swim','flight','glide','support','guideActive','keys'])
   assert x['hp']==100 and x['cap'] and x['layer']=='L0' and x['noPublic'] and x['v']==0
  for log in (journal,orders,changes,stores):assert vals(log,'n')==sorted(vals(log,'n'))
  ids=['windstars.base.trail.moon',gate]
  def values(n):
   v=dict(stars=[],items=[],quests=[],enabled=[],unlocked=['windstars.base.site.meadow'],visits=ids[:n])
   return {k:sorted(key(i)[:16] for i in a) for k,a in v.items()}
  assert vals(journal,'name')==(['spawn','near','opened','clear','north','final']if fresh else ['reopen','south','final'])
  assert vals(changes,'values')==([values(i)for i in range(3)]if fresh else [values(2)])
  assert all(e['p']==at(e['n'])['p']for e in changes)
  if fresh:
   assert '银月门'in changes[1]['recent'][-1] and '1 / 7'in changes[1]['recent'][-1]
   assert vals(orders,'name')==['choose','confirm','open-gate','open-gate','north','north','save-map']
   m,c,down,up=orders[:4]
   assert m['layer']=='L0'and m['choice']==[-144,-18]and m['enabled']and m['preview'].startswith('传送至 L0')
   assert len(m['tabs'])==5 and c['closed']and c['message']=='地图选点 · L0'
   assert down['n']==journal[1]['n']and up['n']==down['n']+1==changes[2]['n']==journal[2]['n']
   assert down['enabled'] and down['target']==up['target']=='F' and not up['captured']
   assert up['notices']==['星光共鸣 · 月门开启']==journal[2]['notices']
   entry,near,op,cleared,north,finish=journal
   assert near['range']<8 and near['live']['p'][2]>-24 and not near['localPrompt']
   assert near['gate']==[-144,8.3,-24] and near['colliders']==op['colliders']+1
   assert abs(near['gate'][1]-cleared['gate'][1]-7)<.01
   assert math.dist(entry['live']['p'],[0,18.298,115])<.1
   assert gap(near['live']['p'],[-144,8,-18])<.1
   assert c['n']<changes[1]['n']<down['n']
   savedEnd=finish['live']['p']
   trace=dict(map=m,confirm=c,arrival=changes[1],interaction=up,colliders=[near['colliders'],op['colliders']],
       gateY=[near['gate'][1],cleared['gate'][1]],rangeAtPress=near['range'])
  else:
   assert vals(orders,'name')==['south','south','save-map']
   assert math.dist(savedEnd,journal[0]['live']['p'])<.07 and journal[0]['opened']
   trace.update(restartAt=journal[0]['live']['p'],restartGap=math.dist(savedEnd,journal[0]['live']['p']))
  for j in journal:
   s=j['live'];a=j['save']
   n=(0 if j['name']=='spawn'else 1 if j['name']=='near'else 2)
   assert j['visits']==j['stored']==int(j['opened'])==int(n==2)
   assert a['slot']==a['data']==values(n)
   assert a['quality']==2 and not a['adaptive']and a['writable']and a['protected']and a['compatible']
   assert a['legacy']==mirror['sha256']and a['oldBytes']==mirror['bytes']
   assert s['p']==at(j['n'])['p']and s['ground']and s['cap']and s['v']<.1 and not s['air']and not s['busy']
  assert start['save']==journal[0]['save']and end['save']==journal[-1]['save']
  assert stores[0]['type']=='open'and stores[-1]['type']=='close'
  if fresh:assert stores[0]['file']is None and not stores[0]['keys'] and stores[0]['slot'] is None
  else:assert all(stores[0][k]==beforeExit[k]for k in ('file','keys','slot'))
  for e in stores[1:-1]:
   assert e['type']=='setItem' and e['key']==expected[e['role']] and e['prior']==current.get(e['role'])
   current[e['role']]=e['after']
   if e['role']!='v2':
    assert fresh and e['prior']is None and e['after']==({'compatibility':mirror,'navigation':nav}[e['role']])
    continue
   state=e['slot'];n=sum(g['n']<=e['n']for g in changes[1:])if fresh else 2
   assert state['counts']==dict(visits=n,stars=0,enabled=0,unlocked=1,quests=0,items=0)
   assert state['fields']['visits']==sha(compact(ids[:n]))and state['schema']==2
   if fresh and e is stores[1]:assert e['n']==0 and state['high']==-1 and state['adaptive']
   else:assert state['high']==2 and not state['adaptive']
   updated.append(dict(process=stage,n=e['n'],visits=n,slot=e['after'],quality=state['high'],adaptive=state['adaptive']))
  assert {k:v for k,kh,v in stores[-1]['keys']if kh==expected[k]}==current
  assert len(stores[-1]['keys'])==3 and current['compatibility']==mirror and current['navigation']==nav
  assert stores[-1]['file']['sha256']==meta['endProfile'] and current['v2']['sha256']==end['save']['main']
  beforeExit=stores[-1]
  sign=1 if fresh else -1
  a,b=orders[-3:-1];leg=steps[a['n']-1:b['n']];g=rows('gestures')
  assert len(leg)==b['n']-a['n']+1 and leg[0]['p']==a['p']and leg[-1]['p']==b['p']
  assert [x[5]for x in g]==['pointerdown','pointermove','pointerup']and g[1][0]==a['n'] and g[2][0]<b['n']
  assert g[1][4]==.84*sign and g[1][7]*sign>.7 and all(x['ground']and not x['air']and not x['wall'] for x in leg)
  assert all(abs(x['p'][0]+144)<.2 for x in leg)
  pairs=list(itertools.pairwise(leg))
  before,after=only((x,y)for x,y in pairs if (x['p'][2]+24)*sign>0 and (y['p'][2]+24)*sign<=0)
  lengths=[gap(x['p'],y['p'])for x,y in pairs]
  assert max(lengths)<.09 and abs(leg[-1]['p'][2]+24)>2
  above=[x['n']for x in steps if not x['ground']]
  assert all(n<=4 for n in above)
  crossings.append(dict(stage=stage,fromStep=a['n'],toStep=b['n'],walkXZ=sum(lengths),fromXYZ=a['p'],toXYZ=b['p'],
     crossSteps=[before['n'],after['n']],crossZ=[before['p'][2],after['p'][2]],maxXZ=max(lengths),allGrounded=True))
  summary.append(dict(stage=stage,steps=len(steps),solves=end['solves'],offGround=above,stepsSHA256=meta['steps'],
     profileAtStart=meta['startProfile'],profileAtEnd=meta['endProfile'],finalSlot=current['v2']))
 win=next(e for e in updated if e['visits']==2)
 assert win['n']==trace['interaction']['n'] and win['process']=='earn'and all(x['visits']==2 for x in updated[updated.index(win):])
 return dict(status='PASS',scope='One separate CPU test. No letter prerequisite, no Web input and no browser storage check.',
     source=src['source'],web=src['web'],zip=src['archive'],trigger=trace,renderer=False,visits=ids,quests=0,items=0,
     stages=summary,crossings=crossings,firstOpenRecord=win,slotHistory=updated,compatibility=mirror,
     totalSteps=sum(vals(summary,'steps')),externalDriver=ident['testDriver'],script=ident['assembler'],host=ident['host'])
def inspect_zip(path):
 src=check_source()
 assert digest(path)==src['archive']
 with zipfile.ZipFile(path)as z:
  kit=zipfile.ZipFile(io.BytesIO(z.read(read(pkg/'archive.json')['filename'][:-4]+'/Recovery/DryBank-Inputs.zip')))
  code={n[16:]:kit.read(n)for n in kit.namelist()if n.startswith('candidate/coach/')}
  assert len(code)==876 and sha(b''.join(k.encode()+b'\0'+v+b'\0'for k,v in sorted(code.items())))==src['source']
  def check(name,needles):
   data=code['src/'+name+'.ts']
   lines=data.decode().splitlines()
   return dict(sha256=sha(data),lines=[next(i for i,l in enumerate(lines,1) if x in l)for x in needles])
  return dict(game=check('game',['if (this.localUse?.()) return','distanceTo(this.valley.gate.position) < 8','星光共鸣 · 月门开启']),
    valley=check('valley',['gate = group(scene, -144, gy, -24)','physics.world.removeCollider(door, false)','Math.max(gy - 7']),
    main=check('main',['windstars.base.moon.open','visits.includes(gateId)','if (zone.opened && record','星光 · 开启月门']),
    pilgrimage=check('exploration/pilgrimage',['["moon", "银月门"','windstars.base.trail.','record(save.visits, s.id)']))
if __name__=='__main__':
 if len(sys.argv)==2:
  sys.stdout.buffer.write(pretty(inspect_zip(Path(sys.argv[1]))));sys.exit()
 if len(sys.argv)==3:
  base,out=map(Path,sys.argv[1:])
  raw=compact({n:(base/n).read_bytes().decode() for n in files()})
  result=check(json.loads(raw));out.mkdir()
  (out/'receipt.json.xz').write_bytes(lzma.compress(raw,preset=5))
  (out/'result.json').write_bytes(pretty(result))
 else:
  assert len(sys.argv)==1
  out=here/'moon'
  raw=lzma.decompress((out/'receipt.json.xz').read_bytes())
  result=check(json.loads(raw))
  assert pretty(result)==(out/'result.json').read_bytes()
 print(result['status'],len(raw),sha(raw),result['totalSteps'])
 print(result['crossings'])
