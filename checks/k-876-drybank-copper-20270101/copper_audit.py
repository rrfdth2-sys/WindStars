"""Audit only the independent CPU evidence of the clue location. No browser and no game writes."""
from pathlib import Path
import sys,hashlib
here=Path(__file__).resolve().parent
orig=here.parent/'k-876-drybank-letter-web-20261231'
assert hashlib.sha256((orig/'lineage.py').read_bytes()).hexdigest()=='bb67fe2aff6ef43e4addacfdd4ada3a5816468715874b038a406a6b3ea470485'
sys.path.insert(0,str(orig))
from lineage import *
here=Path(__file__).resolve().parent
assert digest(orig/'audit.py')=='9813907ca88e2d12f72db8a037174a791e93f500894da16c30198269f7e20780'
from audit import deidentified,gap,only,vals
import lzma,itertools,math,io
def files():
 yield 'identity.json'
 for part in ('earn','restart'):
  for n in ['start.json','end.json','steps.jsonl','orders.jsonl','changes.jsonl','gestures.jsonl','journal.jsonl','stores.jsonl']:
   yield part+'/'+n
def walk(xs,go,stop,gesture):
 a,b=go['n'],stop['n']
 seq=xs[a-1:b]
 sign=1 if go['name'].startswith('north')else -1
 assert go['stage']=='begin' and stop['stage']=='end' and go['name']==stop['name']
 assert len(seq)==b-a+1 and seq[0]['p']==go['from'] and seq[-1]['p']==stop['to']
 assert [v[5]for v in gesture]==['pointerdown','pointermove','pointerup']
 assert gesture[0][0]==gesture[1][0]==a and gesture[-1][0]==b-28
 assert all(v[1]=='earn'and v[2]==go['name'] for v in gesture)
 assert gesture[1][4]==sign*.99 and abs(gesture[1][6])<.01
 assert all(x['stick'][1]*sign>.98 for x in xs[a:b-28])
 assert all(x['stick']==[0,0]for x in xs[b-28:b])
 pairs=list(itertools.pairwise(seq));distances=[gap(x['p'],y['p']) for x,y in pairs]
 assert abs(stop['to'][2]-go['z'])<.7 and (go['from'][2]-stop['to'][2])*sign>20
 assert max(distances)<.12 and max(abs(x['p'][0]+144)for x in seq)<.58
 assert all(math.dist(x['p'],y['p'])<.18 for x,y in pairs)
 air=[x['n']for x in seq if x['air']or not x['ground']]
 under=[x for x in seq if -74<=x['p'][2]<=-38]
 return dict(name=go['name'],start=a,end=b,fromXYZ=go['from'],toXYZ=stop['to'],
  pathXZ=sum(distances),maxStepXZ=max(distances),betweenRails=len(under),
  layers=[layer for layer,_ in itertools.groupby(seq,lambda x:x['layer'])],offGround=air,
  wallSteps=sum(bool(x['wall'])for x in seq),heldSteps=b-28-a)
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
 assert ident['testDriver']==digest(here/'copper.js') and ident['assembler']==digest(here/'copper.py')
 assert vals(ident['runs'],'stage')==['earn','restart']
 assert ident['runs'][0]['startProfile']is None and ident['runs'][0]['endProfile']==ident['runs'][1]['startProfile']
 ids=['windstars.base.strata.'+k for k in ('adit','crystal','shore')]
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
  boot=orders.pop(0)
  assert boot['name']=='registered' and boot['n']==boot['steps']==0 and boot['total']==7784
  assert boot['buffers']==[True,True] and not boot['fallback']
  balance=boot['active']-boot['wake']+boot['retire']
  assert balance==boot['startBalance']
  assert (balance==106 if fresh else 106<=balance<7784)
  assert gap(boot['p'],start['spawn']['p'])<.05
  assert all(x['wake']<=y['wake'] and x['retire']<=y['retire'] for x,y in itertools.pairwise([boot]+steps))
  assert start['fresh']==fresh and start['source']==src['source']==end['source']
  assert start['prefixHash']==key(prefix) and start['menuLayers']==['L-2','L-1','L0','L+1','L+2']
  assert meta['verified'] and meta['code']==0 and end['live'] and not end['dialog'] and not end['buttons']
  assert meta['through']==len(steps)==end['through']==end['solves'] and end['count']==int(fresh)
  assert meta['steps']==end['hash']==key(raw('steps.jsonl'))
  assert vals(steps,'n')==list(range(1,len(steps)+1))
  for x in steps:
   peer=peer or x['peer']
   assert x['solve']==x['restore']==x['n'] and x['bypass']==0 and 106<=x['active']==balance+x['wake']-x['retire']<7784
   assert x['peer']==peer and x['identity'] and x['guard']==[5,2] and x['buffers']==[1,1] and x['receiver']==[True]*5
   assert not any(x[k]for k in ['busy','mounted','calling','donor','flight','glide','support','guideActive','keys','board','call','swim','wet'])
   assert x['hp']==100 and x['cap'] and x['layer'] in ('L0','L-1','L-2') and x['noPublic'] and x['v']==0
  for log in (journal,orders,changes,stores):assert vals(log,'n')==sorted(vals(log,'n'))
  def values(n):
   v=dict(stars=[],items=[],quests=[],enabled=[],unlocked=['windstars.base.site.meadow'],visits=ids[:n])
   return {k:sorted(key(i)[:16] for i in a) for k,a in v.items()}
  assert vals(changes,'values')==([values(i)for i in range(4)] if fresh else [values(3)])
  assert all(x['p']==at(x['n'])['p']for x in changes)
  def event(name):return [x for x in orders if x['name']==name]
  observed=only(event('observed'))
  assert observed['scanned']==len(steps)-28 and observed['vehicleActions']==observed['localUses']==0
  views=event('view')
  assert all(x['layer']==at(x['n'])['layer'] and x['p']==at(x['n'])['p'] and not x['prompt']for x in views)
  by={j['name']:j for j in journal}
  assert len(by)==len(journal)
  def dry(name):
   q=by[name]['live']
   assert q['ground'] and not q['wet'] and not q['air'] and not q['swim'] and q['v']<.1
   return q['p']
  for j in journal:
   s=j['live'];a=j['save'];n=sum(e['n']<=j['n']for e in changes[1:])if fresh else 3
   assert j['stored']==j['visits']==[int(n>i) for i in range(3)]
   assert a['slot']==a['data']==values(n)
   assert a['quality']==2 and not a['adaptive'] and a['writable']and a['protected']and a['compatible']
   assert a['legacy']==mirror['sha256']and a['oldBytes']==mirror['bytes']
   assert s['p']==at(j['n'])['p'] and s['cap'] and not s['busy'] and not j['local']
   assert s['l']==at(j['n'])['layer'] and s['swim']==at(j['n'])['swim']
  assert only(event('save-map'))['title'].startswith('自由传送 · L0')
  assert end['p']==journal[-1]['live']and journal[-1]['name']=='final'
  gs=rows('gestures')
  if fresh:
   assert math.dist(dry('meadow'),[0,18.298,115])<.1
   choose,accepted,rails,lake=event('map')
   assert vals(event('map'),'stage')==['choose','accepted','read','read']
   assert choose['n']==28 and accepted['n']==29 and choose['item']['id']==ids[0] and choose['item']['enabled']
   assert choose['level']=='L0' and '月脉矿口' in choose['item']['title'] and '向北行至矿口' in choose['lines']
   assert accepted['closed'] and accepted['notice']=='月脉矿口 · L0'
   assert rails['level']=='L-1'and rails['lines']=='沿铜轨北行穿过晶厅和石柱遗迹，顺斜坡下到夜镜地湖。向南回地表。'
   assert lake['level']=='L-2'and lake['lines']=='到石幕前按住潜水或 Shift，穿过石幕后按住上浮。向南原路返回。'
   for i,panel in enumerate([choose,rails,lake]):
    assert panel['title'].startswith('自由传送 · '+panel['level']) and len(panel['tabs'])==5
    assert any(t['id']==ids[i]and t['enabled']for t in panel['available'])
    assert at(panel['n'])['layer']==panel['level']
   assert math.dist(dry('adit'),[-144,8.3,-37])<.25 and math.dist(dry('north-bank'),[-144,-26,-145])<.5
   assert math.dist(dry('north-gallery'),[-144,-9.7,-90])<.5
   assert by['north-rails']['place']=='月脉矿道' and by['north-gallery']['place']=='辉晶洞窟'
   assert by['north-bank']['place']==by['next-hint']['place']=='夜镜地湖'
   assert rails['n']==by['north-rails']['n'] and lake['n']==by['north-bank']['n']==by['next-hint']['n']
   down,up=event('interact')
   assert down['n']==rails['n']==up['n']-1 and down['p']==by['north-rails']['live']['p']
   # The CPU adapter resolves the control by lookup key. Its UI fallback has no id attribute.
   assert down['captured'] and not up['captured'] and down.get('target')==up.get('target') is None
   driver=(here/'copper.js').read_text()
   assert driver.count("const b=el('F'),pointerId=41")==1 and driver.count('b.onpointerdown(evt)')==1
   assert all(x['phase']=='copper-F'for x in steps[down['n']:down['n']+4])
   assert up['notes']==['靠近木箱、风车或银月森林的月门']
   assert by['north-rails']['stored']==by['after-F']['stored']==[1,0,0]
   assert len(gs)==12
   for i,name in enumerate(['north-rails','north-gallery','north-bank','south-adit']):
    go,stop=event(name)
    assert stop['n']==by[name]['n']and stop['to']==by[name]['live']['p']
    crossings.append(walk(steps,go,stop,gs[3*i:3*i+3]))
   for x,place,layer,dest in zip(changes[1:],['月脉矿口','辉晶洞窟','夜镜地湖'],['L0','L-1','L-2'],[[-144,8.3,-37],[-144,-9.7,-90],[-144,-26,-145]]):
    assert x['recent'][-1]=='已点亮 · '+place+'  '+layer
    assert at(x['n'])['ground']and at(x['n'])['layer']==layer and math.dist(x['p'],dest)**2<10
   assert [v['lab']for v in views]==['','月脉矿道','辉晶洞窟','沉钟遗迹','夜镜地湖','沉钟遗迹','辉晶洞窟','月脉矿道','']
   assert [tag for tag,_ in itertools.groupby(steps,lambda x:x['layer'])]==['L0','L-1','L-2','L-1','L0']
   route=steps[by['adit']['n']-1:by['south-adit']['n']]
   grade=[r for r in route if -74<=r['p'][2]<=-38]
   assert len(grade)>800 and all(abs(r['p'][0]+144)<.61 and abs(r['p'][1]-(8.3+.5*(38+r['p'][2])))<.16 for r in grade)
   assert all(x['ground'] and not x['air'] and not x['wall']for x in route)
   horizontal=lambda records: sum(gap(x['p'],y['p'])for x,y in itertools.pairwise(records))
   northXZ=horizontal(steps[route[0]['n']-1:lake['n']])
   southXZ=horizontal(steps[lake['n']-1:route[-1]['n']])
   assert 107<northXZ<110 and 107<southXZ<110 and abs(horizontal(route)-northXZ-southXZ)<1e-6
   assert all(x['p'][2]>-146 and abs(x['p'][0]+144)<.5 for x in route)
   assert all(x['prompt']=='' for x in views)
   finish=dry('final')
   assert gap(finish,dry('adit'))<.45 and dry('south-adit')
   assert all(math.dist(x['p'],y['p'])<.18 for x,y in itertools.pairwise(steps[28:]))
   trace=dict(start=choose['item'],adit=accepted,menus=[x['lines'] for x in (choose,rails,lake)],
     views=views,interaction=[down,up],gradeSamples=len(grade),
     gradeMaxLateral=max(abs(r['p'][0]+144) for r in grade),gradeMaxDeviationY=max(abs(r['p'][1]-(8.3+.5*(38+r['p'][2]))) for r in grade),
     pathStart=route[0]['n'],pathEnd=route[-1]['n'],grounded=len(route),observed=observed,markers=changes[1:],returnXZ=gap(finish,dry('adit')))
  else:
   assert not event('interact')and not event('map')and all(s['layer']=='L0'for s in steps)
   reopen=dry('reopened'); again=dry('walk')
   assert math.dist(finish,reopen)<.12
   assert [p[5]for p in gs]==['pointerdown','pointermove','pointerup']and gs[1][6]>.6
   assert .35<again[0]-reopen[0]<2
   assert not any('已点亮' in t for j in journal for t in j['recent'])
   trace.update(reopenedAt=reopen,restartGap=math.dist(finish,reopen),walkAfterRestart=gap(reopen,again))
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
   state=e['slot'];n=sum(g['n']<=e['n']for g in changes[1:])if fresh else 3
   assert state['counts']==dict(visits=n,stars=0,enabled=0,unlocked=1,quests=0,items=0)
   assert state['fields']['visits']==sha(compact(ids[:n]))and state['schema']==2
   if fresh and e is stores[1]:assert e['n']==0 and state['high']==-1 and state['adaptive']
   else:assert state['high']==2 and not state['adaptive']
   updated.append(dict(process=stage,n=e['n'],visits=n,slot=e['after'],quality=state['high'],adaptive=state['adaptive']))
  assert {k:v for k,kh,v in stores[-1]['keys']if kh==expected[k]}==current
  assert len(stores[-1]['keys'])==3 and current['compatibility']==mirror and current['navigation']==nav
  assert stores[-1]['file']['sha256']==meta['endProfile'] and current['v2']['sha256']==end['save']['main']
  beforeExit=stores[-1]
  assert beforeExit['slot']['at']['layer']=='L0'
  summary.append(dict(stage=stage,steps=len(steps),solves=end['solves'],stepsSHA256=meta['steps'],
     preStep=boot,observed=observed,activeRange=[min(vals(steps,'active')),max(vals(steps,'active'))],
     profileAtStart=meta['startProfile'],profileAtEnd=meta['endProfile'],finalSlot=current['v2']))
 arrival=next(x for x in updated if x['visits']==3)
 assert arrival['n']==trace['markers'][-1]['n'] and arrival['process']=='earn'
 assert all(v['visits']==3 for v in updated[updated.index(arrival):])
 assert sum(vals(summary,'steps'))==ident['total']
 return dict(status='PASS',scope='Production CPU callback test of the copper slope on foot. One map arrival and two map readings before return. No rendered or device input.',
    source=src['source'],web=src['web'],zip=src['archive'],route=trace,renderer=False,visits=ids,quests=0,items=0,stars=0,
    stages=summary,legs=crossings,firstShoreRecord=arrival,slotHistory=updated,compatibility=mirror,
    totalSteps=ident['total'],routeXZ=northXZ+southXZ,northXZ=northXZ,southXZ=southXZ,
    railSamples=trace['gradeSamples'],externalDriver=ident['testDriver'],script=ident['assembler'],host=ident['host'],
    files={k:key(v)for k,v in f.items()})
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
  a=code['src/main.ts'].decode().splitlines()
  bindings=kit.read('template/bindings.ts')
  assert sha(bindings)==src['bindings']
  tied={}
  for role,lo,hi in [('mapButtons',646,672),('tip',705,714),('stick',1058,1105),('interactButton',890,918),('simulationToVisit',1124,1180)]:
   raw='\n'.join(a[lo-1:hi]).encode()
   assert bindings.count(raw)==1
   tied[role]=dict(mainLines=[lo,hi],bindingLine=1+bindings[:bindings.index(raw)].count(b'\n'),sha256=sha(raw))
  chinese={k:data.decode().count('铜轨') for k,data in code.items() if k.startswith('src/')and k.endswith(('.ts','.json')) and '铜轨'.encode() in data}
  assert chinese=={'src/main.ts':1,'src/world/world.ts':1}
  cavern=code['src/world/caverns.ts'].decode().splitlines()
  rail='\n'.join(cavern[214:230])
  assert 'twin copper rails conform to the walking grade' in rail and 'Math.hypot(36, 18)' in rail
  assert '0.61 * s'in rail and '0xcc9066,' in rail and 'true' not in '\n'.join(cavern[217:230])
  layout=code['src/cartography/world.json']
  lines=[dict(id=b['id'],kind=b['kind'],stops=len(b['points'])) for b in json.loads(layout)['features'] if b['kind']in ('lift','cable','boat')]
  assert len(lines)==4
  return dict(identicalCallbacks=tied,source=src['source'],zip=src['archive'],web=src['web'],
    sourceFiles=len(code),bindings=sha(bindings),layout=sha(layout),public=src['publicManifest'],copperStringHits=chinese,
    railLines=[215,230],railSHA256=key(rail),railCenterX=-144,endsZ=[-38,-74],halfGauge=.61,verticalDrop=18,
    baseCarrierFamilies=lines,
    roles=check('cartography/layout',['export const routes = layout.features.filter','["cable", "boat", "lift"].includes']),
    traffic=check('cartography/traffic',['interact(p: T.Vector3) {','for (const f of routes)']),
    entry=check('main',['game.localUse =','if(rail?.board())return true','const use = world.interact(game.p)','沿铜轨北行','到石幕前按住潜水']),
    cave=check('world/caverns',['phys.shell(pos, idx, mineX)','solid = false','if (solid) phys.box','twin copper rails','0.61 * s','Math.hypot(36, 18)','0xcc9066','arch(81,','arch(99,','arch(146,','phys.disc(mineX + x']),
    floors=check('world/strata',['mineX = -144','[38, 8.3','[74, -9.7','[108, -9.7','[142, -26','return d >= 126']),
    locations=check('world/world',['["adit", "月脉矿口"','["crystal", "辉晶洞窟"','["shore", "夜镜地湖"','沿铜轨而下','沉钟遗迹','interact(p: T.Vector3)','marker.at.distanceToSquared(p) < 10','record(this.save.visits, marker.id)','已点亮 · ']),
    game=check('game',['if (this.localUse?.()) return','靠近木箱、风车或银月森林的月门','this.interact();']),
    persist=check('core/save',['function record']))
def loadrun(base):
 return {n:(base/n).read_bytes().decode()for n in files()}
if __name__=='__main__':
 if len(sys.argv)==2:
  sys.stdout.buffer.write(pretty(inspect_zip(Path(sys.argv[1]))));sys.exit()
 if len(sys.argv)==3 and sys.argv[1]=='--route':
  result=check(loadrun(Path(sys.argv[2])))
 elif len(sys.argv)==3:
  base,out=map(Path,sys.argv[1:])
  raw=compact(loadrun(base))
  result=check(json.loads(raw))
  out.mkdir()
  (out/'receipt.json.xz').write_bytes(lzma.compress(raw,preset=6))
  (out/'result.json').write_bytes(pretty(result))
 else:
  assert len(sys.argv)==1
  out=here/'cpu'
  raw=lzma.decompress((out/'receipt.json.xz').read_bytes())
  result=check(json.loads(raw))
  assert pretty(result)==(out/'result.json').read_bytes()
 print(result['status'],result['totalSteps'],result['routeXZ'],result['route']['restartGap'])
 print('Copper slope and adit',[(x['name'],round(x['pathXZ'],3)) for x in result['legs']])
