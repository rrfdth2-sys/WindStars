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
def noAirExceptWet(xs,fresh):
 for x in xs:
  if x['n']<=4 or fresh and 29<=x['n']<=33:continue
  if x['air']:assert x['wet']and not x['swim']
  if not x['wet']:assert x['ground']and not x['air']
 return True
def crossing(name,sign,seg,buttons):
 pairs=list(itertools.pairwise(seg))
 lengths=[gap(x['p'],y['p'])for x,y in pairs]
 assert max(lengths)<.1 and all(abs(x['p'][0]+144)<.2 for x in seg)
 swim=[x for x in seg if x['swim']]
 assert all(x['wet'] for x in swim)
 assert vals(swim,'n')==list(range(swim[0]['n'],swim[-1]['n']+1))
 before,after=only((x,y)for x,y in pairs if (x['p'][2]+168)*sign>0 and (y['p'][2]+168)*sign<=0)
 assert buttons[1]['n']<before['n']<after['n']<buttons[2]['n']
 span=[x for x in seg if abs(x['p'][2]+168)<=1.2]
 # The original capsule's medial segment runs from feet+0.30 to feet+1.42.
 # Distance to the unmodified curtain box includes its rounded approach at either end.
 def clearance(p):
  x,y,z=p
  return math.hypot(max(0,abs(x+144)-10),max(0,-29.5-y-1.42,y+.3+14.8),max(0,abs(z+168)-1.2))-.30
 assert all(x['swim'] and x['p'][1]+1.72< -29.5 and x['p'][1]>=-33 for x in span)
 assert len(span)>20 and vals(span,'n')==list(range(span[0]['n'],span[-1]['n']+1))
 measured=min(clearance(x['p'])for x in seg)
 assert measured>=0
 transit=[x['n'] for x in seg if x['air']]
 assert 0<len(transit)<=15 and transit==list(range(swim[-1]['n']+1,transit[-1]+1))
 landed=only(x for x in seg if x['n']==transit[-1]+1)
 assert landed['ground'] and not landed['air'] and all(x['ground']for x in seg if x['n']>=landed['n'])
 return dict(direction=name,fromStep=seg[0]['n'],toStep=seg[-1]['n'],fromXYZ=seg[0]['p'],toXYZ=seg[-1]['p'],
  pathXZ=sum(lengths),swimXZ=sum(d for d,(x,y) in zip(lengths,pairs) if y['swim']),maxStepXZ=max(lengths),
  swimSteps=[swim[0]['n'],swim[-1]['n']],swimCount=len(swim),inputSteps=vals(buttons,'n'),sampledGap=measured,
  crossSteps=[before['n'],after['n']],crossY=[before['p'][1],after['p'][1]],deepestFoot=min(x['p'][1]for x in swim),
  underCurtain=[span[0]['n'],span[-1]['n']],headroomUnderBox=min(-29.5-1.72-x['p'][1]for x in span),
  exitTransition=transit,recovered=landed['n'],recoveredXYZ=landed['p'])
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
 assert ident['testDriver']==digest(here/'water.js') and ident['assembler']==digest(here/'water.py')
 assert vals(ident['runs'],'stage')==['earn','restart']
 assert ident['runs'][0]['startProfile']is None and ident['runs'][0]['endProfile']==ident['runs'][1]['startProfile']
 ids=['windstars.base.strata.'+k for k in ('shore','vault')]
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
  assert (balance==106 if fresh else 106<balance<7784)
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
   assert not any(x[k]for k in ['busy','mounted','calling','donor','flight','glide','support','guideActive','keys'])
   assert x['hp']==100 and x['cap'] and x['layer']==('L0' if fresh and x['n']<=28 else 'L-2') and x['noPublic'] and x['v']==0
  for log in (journal,orders,changes,stores):assert vals(log,'n')==sorted(vals(log,'n'))
  def values(n):
   v=dict(stars=[],items=[],quests=[],enabled=[],unlocked=['windstars.base.site.meadow'],visits=ids[:n])
   return {k:sorted(key(i)[:16] for i in a) for k,a in v.items()}
  assert vals(changes,'values')==([values(i)for i in range(3)]if fresh else [values(2)])
  assert all(e['p']==at(e['n'])['p'] for e in changes)
  by={j['name']:j for j in journal}
  assert len(by)==len(journal)
  def dry(j):
   q=j['live']
   assert q['ground'] and not q['wet'] and not q['air'] and not q['swim'] and q['v']<.1
   return q['p']
  for j in journal:
   s=j['live'];a=j['save'];visitCount=sum(e['n']<=j['n']for e in changes[1:])if fresh else 2
   assert j['visits']==j['stored']==[int(visitCount>=1),int(visitCount==2)]
   assert a['slot']==a['data']==values(visitCount)
   assert a['quality']==2 and not a['adaptive']and a['writable']and a['protected']and a['compatible']
   assert a['legacy']==mirror['sha256']and a['oldBytes']==mirror['bytes']
   assert s['p']==at(j['n'])['p']and s['cap']and not s['busy']
   assert s['l']==at(j['n'])['layer'] and s['swim']==at(j['n'])['swim']
  assert orders[-1]['name']=='save-map'and orders[-1]['title'].startswith('自由传送 · L-2')
  assert end['p']==journal[-1]['live']and journal[-1]['name']=='final'
  assert noAirExceptWet(steps, fresh)
  gs=rows('gestures')
  if fresh:
   assert math.dist(dry(by['spawn']),[0,18.298,115])<.1
   assert len(orders)==11 and len(gs)==6
   choose,accepted=orders[:2]
   assert choose['name']==accepted['name']=='map'and choose['n']==28 and accepted['n']==29
   assert len(choose['tabs'])==5 and choose['tabs'][0]=='L-2 地湖'
   assert choose['item']['id']==ids[0]and choose['item']['enabled'] and '夜镜地湖'in choose['item']['title']
   assert choose['prompt']=='到石幕前按住潜水或 Shift，穿过石幕后按住上浮。向南原路返回。'
   assert accepted['closed'] and accepted['notice']=='夜镜地湖 · L-2'
   assert all(x['layer']=='L-2' for x in steps[28:])
   assert all(math.dist(x['p'],y['p'])<.2 for x,y in itertools.pairwise(steps[28:]))
   for v,label,z in zip(changes[1:],['夜镜地湖','星泉密殿'],[-145,-198]):
    assert v['recent'][-1]=='已点亮 · '+label+'  L-2'
    assert at(v['n'])['ground']and math.dist(v['p'],[-144,-26,z])**2<10
   shoreActivation=at(accepted['n'])['active']
   assert changes[2]['phase']=='north-walk'and by['north-land']['n']<changes[2]['n']<by['north-rest']['n']
   startShore=dry(by['shore']);finish=dry(by['final']);atTemple=dry(by['north-rest'])
   assert math.dist(startShore,[-144,-26,-145])<.1 and math.dist(atTemple,[-144,-26,-198])<.5
   assert by['shore']['place']==by['south-rest']['place']=='夜镜地湖' and by['north-rest']['place']=='星泉密殿'
   assert gap(startShore,finish)<.35
   assert by['north-start']['n']==by['shore']['n']and by['south-start']['n']==by['north-rest']['n']
   assert [e['id']for e in orders[2:-1:2]]==[31,32,33,34]
   for i,(side,sign) in enumerate([('north',1),('south',-1)]):
    g=gs[i*3:i*3+3]
    a,b=by[side+'-start']['n'],by[side+'-rest']['n']
    assert [p[5] for p in g]==['pointerdown','pointermove','pointerup'] and all(p[1]=='earn'for p in g)
    assert g[0][0]==g[1][0]==a and g[2][0]==by[side+'-walk']['n']==b-34 and g[1][4]==sign*.99
    assert all(x['stick'][1]*sign>.98 for x in steps[a:g[-1][0]])
    assert all(x['stick']==[0,0]for x in steps[g[-1][0]:b])
    buttons=orders[2+i*4:6+i*4]
    for target,action,(down,up)in zip(['run','jump'],['dive','rise'],(buttons[:2],buttons[2:])):
     assert down['name']==up['name']==side+'-'+action and down['id']==up['id']
     assert down['target']==up['target']==target and down['stage']=='down' and up['stage']=='up'
     assert down['captured'] and not up['captured']and down['ascend']
     assert down['n']<up['n'] and all(at(x['n'])['p']==x['p']and x['swim'] for x in [down,up])
     assert all(x['swim'] and x['phase']==side+'-'+action for x in steps[down['n']:up['n']])
    d,r,u,top=buttons
    assert a<d['n']<r['n']<u['n']<top['n']<b
    assert d['p'][1]-r['p'][1]>3.7 and top['p'][1]-u['p'][1]>3
    assert (d['p'][2]+168)*sign>1.5 and (u['p'][2]+168)*sign< -1.5
    crosses=crossing(side,sign,steps[a-1:b],buttons)
    assert crosses['swimSteps'][0]==by[side+'-enter']['n'] and crosses['recovered']==by[side+'-land']['n']
    crossings.append(crosses)
   edge=by['north-surface']['n']
   pressed=steps[edge-20:edge]
   assert all(x['p'][2]>-166.8 and x['p'][1]>-29 and x['swim'] and x['wall'] and x['stick'][1]>.98 for x in pressed)
   assert max(x['p'][2] for x in pressed)-min(x['p'][2] for x in pressed)<.05
   trace=dict(selection=choose,arrival=accepted,surfaceBlocked=[pressed[0]['n'],edge],surfaceZ=pressed[-1]['p'][2],
      visits=changes[1:],turn=atTemple,returned=finish,returnXZ=gap(startShore,finish))
  else:
   assert balance==shoreActivation and boot['wake']==boot['retire']==0
   assert list(by)==['reopen','dry-walk','final']and len(orders)==1
   reopen=dry(by['reopen']); again=dry(by['dry-walk'])
   assert by['reopen']['place']=='夜镜地湖'and math.dist(finish,reopen)<.12
   assert all(x['layer']=='L-2'and not x['wet']and not x['swim']for x in steps)
   assert [p[5]for p in gs]==['pointerdown','pointermove','pointerup']and gs[1][7]<-.7
   assert .54<again[2]-reopen[2]<2 and dry(by['final'])
   assert not any('已点亮' in t for j in journal for t in j['recent'])
   trace.update(shoreActivation=shoreActivation,restartAt=reopen,restartGap=math.dist(finish,reopen),walkAfterRestart=gap(reopen,again))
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
  currentPos=beforeExit['slot']['at']
  assert currentPos['layer']=='L-2' and math.dist(currentPos['offset'],[v-base for v,base in zip(dry(by['final']),[-144,-26,-145])])<.07
  summary.append(dict(stage=stage,steps=len(steps),solves=end['solves'],stepsSHA256=meta['steps'],
     preStep=boot,activeRange=[min(vals(steps,'active')),max(vals(steps,'active'))],final=beforeExit['slot']['at'],
     profileAtStart=meta['startProfile'],profileAtEnd=meta['endProfile'],finalSlot=current['v2']))
 win=next(e for e in updated if e['visits']==2)
 assert win['n']==trace['visits'][1]['n'] and win['process']=='earn' and all(x['visits']==2 for x in updated[updated.index(win):])
 assert sum(vals(summary,'steps'))==ident['total']
 return dict(status='PASS',scope='Single continuous CPU return, then a normal independent process restart in the same isolated profile. No browser input or browser storage.',
     source=src['source'],web=src['web'],zip=src['archive'],route=trace,renderer=False,visits=ids,quests=0,items=0,stars=0,
     stages=summary,crossings=crossings,firstVaultRecord=win,slotHistory=updated,compatibility=mirror,
     totalSteps=ident['total'],routeXZ=sum(vals(crossings,'pathXZ')),swimXZ=sum(vals(crossings,'swimXZ')),
     externalDriver=ident['testDriver'],script=ident['assembler'],host=ident['host'])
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
  for role,lo,hi in [('mapButtons',646,672),('tip',705,714),('stick',1058,1105),('diveAndRise',1106,1123),('simulationToVisit',1124,1180)]:
   raw='\n'.join(a[lo-1:hi]).encode()
   assert bindings.count(raw)==1
   tied[role]=dict(mainLines=[lo,hi],bindingLine=1+bindings[:bindings.index(raw)].count(b'\n'),sha256=sha(raw))
  water=code['src/cartography/water/network.json']
  lake=only(b for b in json.loads(water)['bodies'] if b['id']=='night-pool')
  assert lake['layer']=='L-2'and lake['depth']==6 and all(pt[1]==-27 for pt in lake['points'])
  return dict(identicalCallbacks=tied,source=src['source'],zip=src['archive'],web=src['web'],
    sourceFiles=len(code),bindings=sha(bindings),network=sha(water),public=src['publicManifest'],
    registration=check('world/sealed-cells',['if (!armed) return','if(!state.fallback)beforeStep()','for (const cell of cells) if (!cell.live) {','      state.active-=cell.handles.length;','armed=true;']),
    physics=check('physics',['step = 1 / 60','C.capsule(0.56, 0.3)','p.y -= 0.86']),
    input=check('main',['到石幕前按住潜水','按住潜水穿过石幕','? "潜水"','? "升"']),
    cavern=check('world/caverns',['block(0, -22.15, -168, 20, 14.7, 2.4, slate, true)']),
    elevations=check('world/strata',['[161, -33','[175, -33','[189, -26']),
    notices=check('world/world',['["shore", "夜镜地湖"','["vault", "星泉密殿"','通往星泉的水道',
        'marker.at.distanceToSquared(p) < 10','record(this.save.visits, marker.id)','已点亮 · ']),
    traversal=check('game',['get ascendInWater()','this.swim = water','const controls = traversalInput(dir, yaw, v, up, run, mode)']),
    save=check('core/save',['function record']))
def firstfiles():
 return ['identity.json','restart/stores.jsonl']+[name for name in files() if name.startswith('earn/')]
def check_first(first,f):
 deidentified(compact(first))
 assert sorted(first)==sorted(firstfiles()+['assertion.log','first.py'])
 assert key(first['first.py'])=='c5f1cf6f2ea889425b9e7c54da61d635d923b1f3602021fda75fc7f9d2646764'
 assert 'a.active===106+a.wokenHandles-a.retiredHandles' in first['assertion.log'] and 'AssertionError: restart' in first['assertion.log']
 prev=json.loads(first['identity.json']);last=json.loads(f['identity.json'])
 for k in ('archive','bindings','bound','confirm','files','restore','source','web','template'):
  assert prev[k]==last[k]
 assert prev['runs'][0]==last['runs'][0] and prev['runs'][1]['code']==1 and not prev['runs'][1]['verified']
 identical=[n for n in first if n.startswith('earn/') and first[n]==f[n]]
 assert sorted(identical)==sorted(n for n in first if n.startswith('earn/') and n not in ('earn/end.json','earn/orders.jsonl'))
 assert first['earn/orders.jsonl']==f['earn/orders.jsonl'].split('\n',1)[1]
 e1=json.loads(first['earn/end.json']);e2=json.loads(f['earn/end.json'])
 for x in [e1,e2]:x.pop('seconds')
 assert e1==e2 and e1['hash']==key(first['earn/steps.jsonl'])
 before,loaded=map(json.loads,first['restart/stores.jsonl'].splitlines())
 assert before['file']['sha256']==prev['runs'][1]['startProfile']==prev['runs'][0]['endProfile']
 assert before['slot']['counts']['visits']==loaded['slot']['counts']['visits']==2
 assert before['slot']['at']['layer']==loaded['slot']['at']['layer']=='L-2'
 assert f['restart/stores.jsonl'].startswith(first['restart/stores.jsonl'])
 return dict(status='HOLD at first restart guard',firstProfile=before['file'],completedBeforeHold=prev['runs'][0],
   matchingFiles=sorted(identical),oldHost=prev['host'],oldDriver=key(first['first.py']),sameGameBindings=True)
def get_attempts(base):
 f={n:(base/'result'/n).read_bytes().decode() for n in files()}
 first={n:(base/'initial/result'/n).read_bytes().decode() for n in firstfiles()}
 first['first.py']=(base/'first.py').read_text()
 first['assertion.log']=''.join(s for s in (base/'initial/cpu.log').read_text().splitlines(keepends=True)
  if s.startswith(('START restart','AssertionError','  assert(a.active','  code: ')))
 return f,first
def packed(f):return lzma.compress(compact(f),preset=6)
def review(f,first):
 r=check(f)
 r['initial']=check_first(first,f)
 r['proof']={label:dict(decodedBytes=len(compact(d)),decodedSHA256=sha(compact(d)),members={n:key(raw)for n,raw in d.items()})for label,d in [('initial',first),('complete',f)]}
 return r
if __name__=='__main__':
 if len(sys.argv)==2:
  sys.stdout.buffer.write(pretty(inspect_zip(Path(sys.argv[1]))));sys.exit()
 if len(sys.argv)==3 and sys.argv[1]=='--route':
  root=Path(sys.argv[2])
  r=check({n:(root/n).read_bytes().decode()for n in files()})
  print(r['status'],r['totalSteps'],r['routeXZ'],r['route']['restartGap']);sys.exit()
 if len(sys.argv)==3:
  base,out=map(Path,sys.argv[1:])
  f,first=get_attempts(base)
  result=review(f,first)
  out.mkdir()
  (out/'receipt.json.xz').write_bytes(packed(f))
  (out/'initial.json.xz').write_bytes(packed(first))
  (out/'result.json').write_bytes(pretty(result))
 else:
  assert len(sys.argv)==1
  out=here/'cpu'
  f,first=[json.loads(lzma.decompress((out/(n+'.json.xz')).read_bytes()))for n in ('receipt','initial')]
  result=review(f,first)
  assert pretty(result)==(out/'result.json').read_bytes()
 print(result['status'],result['totalSteps'],result['routeXZ'],result['route']['restartGap'])
 print('Through curtain, north and south',[(x['crossSteps'],round(x['pathXZ'],3))for x in result['crossings']])
