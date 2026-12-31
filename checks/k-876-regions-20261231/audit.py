"""Offline, standard-library audit of ledger, controller inputs, landings and scoped progress."""
from pathlib import Path
import sys,math,hashlib,json,re,lzma,collections
assert __debug__
root=Path(__file__).resolve().parent
read=lambda p:json.loads(p.read_bytes())
sha=lambda b:hashlib.sha256(b).hexdigest()
id16=lambda s:sha(s.encode())[:16]
xz=lambda a,b:math.hypot(a[0]-b[0],a[2]-b[2])
rnd=lambda x:round(x,4)
def trace(path,item):
 f=item['file'];assert Path(f).name==f
 b=(path/f).read_bytes()
 assert len(b)==item['bytes']<=72000 and sha(b)==item['sha256']
 return lzma.decompress(b)
def streams(d,prefix=False):
 deep=prefix=='deep'
 raw=read(d/('deep.json' if deep else 'prefix.json' if prefix else 'streams.json'))
 if prefix:
  assert raw['preflightVerified'] and raw['postCheckPending'] and raw['through']==(2518 if deep else 1968)
 elif d.name=='tail':
  assert raw['counted'] is False
 elif d.name=='surface':
  assert raw['newProfile'] and raw['prePostVerified']
 elif d.name=='candidate':
  assert raw['prePostVerified'] and raw['separateCandidate']
 else:
  if not raw.get('prePostVerified'):
   assert raw['scored']==2906 and raw['last']==2915 and raw['exit']==130 and raw['completed'] is False
  assert raw['prefixSha']==sha((d/'prefix.json').read_bytes()) and raw['deepSha']==sha((d/'deep.json').read_bytes())
 if deep or (not prefix and d.name=='cpu'):
  base=read(d/('prefix.json' if deep else 'deep.json'))['streams']
  for name,part in base.items():
   assert raw['streams'][name]['parts'][:len(part['parts'])]==part['parts']
 records={}
 for name,k in raw['streams'].items():
  rows=[]
  for item in k['parts']:
   lines=trace(d,item).splitlines(keepends=True)
   assert len(lines)==item['rows'] and all(i.endswith(b'\n') for i in lines)
   rows.extend(lines)
  assert len(rows)==k['rows'] and sum(map(len,rows))==k['bytes'] and sha(b''.join(rows))==k['sha256']
  records[name]=rows
 return records
def eco(v):
 return bool(v['ground'] and v['cap'] and not (v['air'] or v['wet'] or v['swim'] or v['busy']) and v['hp']==100)
def counts(a):return {k:len(v)for k,v in a.items()}
def title(x):return re.sub(r'^(?:✧|◇|\d+|传送至)\s*|\s*L\+2$','',x).strip()
def audit(d,raw,prefix=False):
 frames,events,touch,changes=[[json.loads(x) for x in raw[k]] for k in ('frames','events','touch','changes')]
 identity,start,menu=[read(d/(k+'.json')) for k in ['identity','start','catalog']]
 prod=read(root/'inputs.json')
 hist=read(root/'historical.json')
 assert sha((root/'historical.json').read_bytes())=='52396098d3f7847ab26cfea61863f187bf063c6099faeabb239ae1f2bb1b6d8a'
 runID=identity['source']
 variant=d.name=='candidate'
 assert start['source']==runID
 if variant:
  actual=identity
  identity=read(root/'cpu/identity.json')
  assert actual['base']==identity['source'] and runID!=identity['source']
  assert actual['input']==sha((root/'candidate.py').read_bytes()) and actual['patch']==sha((root/'dive.patch').read_bytes())
  assert actual['sourceCount']==876 and actual['change']=='src/perf-travel.ts' and actual['preFile']==prod['files'][actual['change']]
  assert actual['bindings']==identity['bindings'] and all(actual[k]for k in ('typecheck','reversedExactly','reappliedExactly'))
  assert menu==read(root/'cpu/catalog.json')
 assert identity['source']==prod['source']=='9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3'
 assert identity['web']==prod['web']=='df1be56ee50f45b8656c6f781482c472be0a85fb7af144b202ec68acb158e72e'
 assert identity['high'] and identity['sameInstrumentBeforeAdaptation'] and identity['launcher']==prod['launcher']
 assert [identity[k] for k in ('sourceCount','pins','flags','originalAssets','fileCount')]==[876,102,57,70,101]
 assert all(sha((root/f).read_bytes())==h for f,h in identity['inputs'].items())
 assert start['fresh'] and start['spawn']['l']=='L0' and xz(start['spawn']['p'],[0,0,115])<.1 and eco(start['spawn'])
 assert start['menuLayers']==list(menu)==['L-2','L-1','L0','L+1','L+2']
 keys={b['id']:(l,title(b['title']))for l,v in menu.items()for b in v['buttons']}
 assert len(keys)==sum(len(v['buttons'])for v in menu.values())
 names={(x[0],x[1]):x[2:]for x in hist['rows']}
 assert set(names)==set(keys.values())
 assert all([x.split()[0] for x in v['tabs']]==list(menu) for v in menu.values())
 assert all(b['enabled'] for v in menu.values() for b in v['buttons'])
 ref={k:names[v]for k,v in keys.items()}
 chain=hashlib.sha256()
 hashAt={}
 for n,(row,x) in enumerate(zip(raw['frames'],frames),1):
  chain.update(row);hashAt[n]=chain.hexdigest()
  assert x['n']==x['solve']==x['restore']==n and x['bypass']==0
  assert x['identity'] and x['noPublic'] and x['guard']==[5,2] and x['buffers']==[1,1] and x['receiver']==[True]*5
  assert x['peer']==frames[0]['peer'] and not x['donor'] and x['load']=='m02.ridge-tide' and x['v']==0 and abs(x['s']-1.8)<.001
  assert x['active']==106+x['wake']-x['retire'] and x['cap'] and not any(x[k]for k in ['flight','glide','mounted','calling','busy'])
  assert all(math.isfinite(v)for v in x['p']) and x['hp']>0
 def match(s):
  x=frames[s['n']-1]
  assert x['p']==s['p'] and x['stick']==s['stick'] and all(s[k]==x[k] for k in ['air','cap','ground','wet','swim','busy','wall','hp'])
  assert x['layer']==s['l'] and x['vFoot']==s['v']
  return eco(x) and x['vFoot']<.1 and x['stick']==[0,0]
 assert match(start['spawn'])
 def valid(s):
  assert s['data']==s['slot'] and s['protected'] and s['writable'] and s['compatible'] and s['quality']==2 and not s['adaptive']
  assert s['samePrefs']==start['save']['samePrefs'] and s['primaryBytes']>s['oldBytes']>0
  assert all(re.fullmatch('[0-9a-f]{64}',s[k])for k in ('main','legacy'))
  assert all(v==sorted(set(v))for v in s['slot'].values())
  return s['slot']
 initial=valid(start['save'])
 assert counts(initial)==dict(stars=0,visits=0,unlocked=1,quests=0,items=0,enabled=0)
 assert initial['unlocked']==[id16('windstars.base.site.meadow')]
 assert changes[0]['values']==initial
 byId={v['id']:v for v in events}
 gesture=collections.defaultdict(list)
 last=0
 for g in touch:
  n,k,stage,a,b,kind,x,y=g
  assert last<n and kind in ('pointerdown','pointermove','pointerup')
  assert byId[k]['from']['n']<n<byId[k]['through'] and frames[n]['stick']==[x,y]
  assert (kind=='pointerup')==([x,y]==[0,0])
  assert frames[n]['phase']==('settle/'+stage.split('/')[1] if kind=='pointerup' else stage)
  gesture[k].append(g);last=n
 assert sum(x['phase'].startswith('short/') for x in frames)==sum(g[5]!='pointerup'for g in touch)
 vw={id16(k):k for k in keys if k.startswith('windstars.base.')}
 for k in ['windstars.base.hearth.entry','windstars.base.hearth.loft','windstars.base.moon.open']:vw[id16(k)]=k
 for s in ['quay','moon','grove','wind','summit','pier','orrery']:
  k='windstars.base.trail.'+s;vw[id16(k)]=k
 for k in ['meadow','mirror','ruins','starfall','silver','quay','jade']:
  k='windstars.base.site.'+k;vw[id16(k)]=k
 for i in range(1,31):
  k='windstars.base.star.%03d'%i;vw[id16(k)]=k
 progress=initial;deltas=[]
 for change in changes[1:]:
  n=change['n'];x=frames[n-1];v=change['values']
  assert x['p']==change['p'] and x['phase']==change['phase'] and not x['phase'].startswith('travel/')
  assert byId[change['id']]['first']['n']<n<=byId[change['id']]['through']
  for k in initial:
   assert set(v[k])>=set(progress[k]) and len(v[k])==len(set(v[k]))
   for h in sorted(set(v[k])-set(progress[k])):
    key=vw.get(h,'unknown-'+h)
    verified=None
    if key in ref:
     point=ref[key]
     verified=bool(x['ground'] and x['layer']==keys[key][0] and math.dist(x['p'],point[:3])<math.sqrt(10)+.001 and not key.startswith('windstars.base.water.'))
    if key.startswith('windstars.base.trail.'):verified=any('龙翼已充能' in t for t in change['recent'])
    if key.startswith('windstars.base.site.'):verified=any('观景点解锁' in t for t in change['recent'])
    if key.startswith('windstars.base.star.'):verified=any('星光' in t for t in change['recent'])
    if key.endswith(('.entry','.loft')):verified=key.startswith('windstars.base.hearth.') and x['layer']=='L0' and xz(x['p'],[61,0,107])<10
    deltas.append(dict(n=n,selected=change['id'],field=k,record=key,localCheck=verified,ground=x['ground']))
  progress=v
 result=[]; seen=set();cursor=start['spawn']['n'];state=initial
 for seq,m in enumerate(events,1):
  layer,key,kind=m['layer'],m['key'],m['kind']
  assert seq==m['seq'] and m['tabs']==menu[layer]['tabs'] and m['title'].startswith('自由传送 · '+m['from']['l'])
  assert m['from']['n']==cursor and valid(m['start'])==state
  match(m['from'])
  end=m['through']; assert m['chain']==hashAt[end]
  unit=dict(seq=seq,layer=layer,kind=kind,id=key,name=keys[key][1] if kind=='marker' else m['preview'],firstTick=cursor+1 if m['accepted'] else cursor,lastTick=end,status=m['outcome'],notification=m['message'])
  if kind=='marker':
   assert key not in seen and m['item']['enabled'] and m['item']['id']==key and keys[key][0]==layer
   seen.add(key)
  if not m['accepted']:
   assert m['denied']==m['start'] and m['delta']==0 and end==cursor and not gesture[m['id']]
   assert '没有本层可站立的干地' in m['message']
   unit.update(noMove=True,slotAndMirrorUnchanged=True)
  else:
   assert valid(m['immediate'])==state and m['immediate']['legacy']==m['start']['legacy']
   assert m['delta']==1 and m['first']['n']==cursor+1 and frames[cursor]['phase']=='travel/'+m['id']
   first,a,b,stop=m['first'],m['settle']['p'],m['settle']['q'],m['stopped']
   assert stop['n']==end and b['n']-a['n']==8 and a['n']>=cursor+25
   match(first)
   stable=match(a) and match(b) and abs(a['p'][1]-b['p'][1])<.05 and xz(a['p'],b['p'])<.1
   landed=stable and b['l']==first['l']==layer and abs(first['p'][1]-b['p'][1])<.5
   assert landed==m['landing']
   opts=m.get('walk',[])
   dists=[xz(b['p'],o['out']['end']['p'])for o in opts]
   assert all(abs(d-o['d'])<1e-6 for d,o in zip(dists,opts))
   walked=any(d>.30 and match(o['out']['end']) and o['out']['end']['l']==layer for d,o in zip(dists,opts))
   returned=bool(opts and opts[-1]['back'] and match(stop) and stop['l']==layer and xz(b['p'],stop['p'])<.25)
   assert walked==m['walked'] and returned==m['returned']
   if m['outcome']=='PASS':
    assert landed and walked and returned and m['end']['layer']==layer
    for k in ('short/out','short/back'):
     g=[x[5]for x in gesture[m['id']] if x[2]==k]
     assert g[0]=='pointerdown' and g[-1]=='pointerup' and g.count('pointerdown')==g.count('pointerup')
   foot=frames[b['n']:end]
   airborne=[v['n']for v in foot if v['air'] or not v['ground']]
   foreign=[v['n']for v in foot if v['layer']!=layer or v['wet'] or v['swim'] or v['hp']!=100]
   path=sum(xz(frames[j-1]['p'],frames[j]['p']) for j in range(b['n'],end))
   unit.update(landed=landed,walked=walked,returned=returned,settledXYZ=list(map(rnd,b['p'])),region=b['region'],settleStep=b['n'],walkButtons=len(gesture[m['id']]),initialFall=rnd(first['p'][1]-b['p'][1]),outXZ=rnd(max(dists,default=0)),returnGap=rnd(xz(b['p'],stop['p'])),walkPathXZ=rnd(path),airOnWalk=airborne,waterLayerOrDamage=foreign,settleAirCount=sum(v['air']for v in frames[cursor:b['n']]),storedLevel=m['end']['layer'])
   if kind=='marker':
    hx,hy,hz,ox,oy,oz,offset=ref[key]
    unit.update(offsetXZ=rnd(xz([hx,hy,hz],first['p'])),historicalDelta=rnd(math.dist(first['p'],[ox,oy+.058,oz])))
  prior=state;state=valid(m['end'])
  assert all(set(state[k])>=set(prior[k])for k in state)
  expected=[z for z in changes if cursor<z['n']<=end]
  assert state==(expected[-1]['values'] if expected else prior)
  if not m['accepted']:assert state==prior
  unit['added']={k:len(state[k])-len(prior[k])for k in state if state[k]!=prior[k]}
  result.append(unit);cursor=end
 assert cursor==len(frames) and progress==state
 assert sum(e['accepted'] for e in events)==sum(x['phase'].startswith('travel/')for x in frames)
 if not prefix and (d/'end.json').exists():
  final=read(d/'end.json')
  assert final['source']==runID and final['count']==len(events) and final['through']==final['solves']==len(frames)
  assert final['hash']==chain.hexdigest() and final['live'] and not final['dialog'] and not final['buttons'] and valid(final['save'])==progress
  assert match(final['p']) and final['p']['l']=='L0' and xz(final['p']['p'],start['spawn']['p'])<.25
 byLayer={}
 for l in menu:
  part=[x for x in result if x['layer']==l and x['kind']=='marker']
  catalog=len(menu[l]['buttons']);passed=sum(x['status']=='PASS' for x in part)
  byLayer[l]=dict(listed=catalog,PASS=passed,HOLD=len(part)-passed,NOT_RUN=catalog-len(part),landed=sum(x.get('landed',0)for x in part),walked=sum(x.get('walked',0)for x in part),returned=sum(x.get('returned',0)for x in part))
 assert state['items']==state['enabled']==state['quests']==[]
 return dict(scope='CPU, menu callbacks and stick handlers, no rendering, no trusted events',source=runID,web=None if variant else identity['web'],through=len(frames),solveAndRestore=len(frames),bypass=0,sha256=chain.hexdigest(),gestures=len(touch),fresh=True,byLayer=byLayer,markers=len(seen),refused=sum(x['status']=='REJECTED_SAFELY'for x in result),blankPass=sum(x['status']=='PASS'and x['kind']=='blank' for x in result),start=counts(initial),end=counts(state),accounts=deltas,airOnWalk=sum(len(x.get('airOnWalk',[]))for x in result),wetOrLayerOrHP=sum(len(x.get('waterLayerOrDamage',[]))for x in result),unknownChanges=[x for x in deltas if not x['localCheck']],pathXZ=sum(x.get('walkPathXZ',0)for x in result),byPoint=result)
def show(a):
 for k in ['byLayer','through','sha256','start','end','airOnWalk','wetOrLayerOrHP','unknownChanges']:print(k,a[k])
 print('held',[(v['name'],v['status'])for v in a['byPoint'] if v['status'].startswith('HOLD')])
def existing(name,x):
 p=root/name
 b=(json.dumps(x,indent=2,ensure_ascii=False)+'\n').encode()
 if p.exists():assert b==p.read_bytes(),name
 elif '--write' in sys.argv:p.write_bytes(b)
 else:raise RuntimeError('missing archived result '+name)
if __name__=='__main__':
 d=root/'cpu'
 p=audit(d,streams(d,True),True)
 assert p['through']==1968 and p['markers']==18
 existing('prefix.json',p)
 if '--prefix' in sys.argv:show(p)
 else:
  deep=audit(d,streams(d,'deep'),True)
  assert deep['through']==2518 and deep['markers']==24 and deep['byPoint'][:len(p['byPoint'])]==p['byPoint']
  existing('deep.json',deep)
  if '--deep' in sys.argv:show(deep)
  elif '--candidate' in sys.argv:
   w=root/'candidate'
   assert (w/'end.json').is_file()
   a=audit(w,streams(w));show(a);existing('candidate.json',a)
  else:
   raw=streams(d);a=audit(d,raw)
   assert a['byPoint'][:len(deep['byPoint'])]==deep['byPoint']
   if not (d/'end.json').exists():
    assert a['through']==2906 and a['markers']==28
    tail=streams(root/'tail')
    assert len(tail['frames'])==9 and len(tail['changes'])==1
    for key,digest in read(root/'tail/streams.json')['hashFull'].items():
     assert sha(b''.join(raw[key]+tail.get(key,[])))==digest
    for n,x in enumerate(map(json.loads,tail['frames']),2907):
     assert x['solve']==x['restore']==x['n']==n and x['bypass']==0
     assert x['phase']==('travel/marker:L0:site-4' if n==2907 else 'settle/landing')
    assert json.loads(tail['changes'][0])['id']=='marker:L0:site-4'
    a.update(boundedStop=True,unscored=9,incomplete='site-4',lastScoredMarker='site-1',newProfileForRemaining=True)
   show(a);existing('cpu.json',a)
   if '--first' not in sys.argv:
    w=root/'surface'
    assert (w/'end.json').is_file()
    info=read(w/'identity.json')
    assert info['newProfile'] and info['observerOnly'] and info['bindings']==read(d/'identity.json')['bindings']
    s=audit(w,streams(w))
    assert s['source']==a['source'] and s['web']==a['web'] and s['markers']==16
    assert all(v['layer']=='L0' and v['kind']=='marker'for v in s['byPoint'])
    assert set(info['omitted'])==set(v['id']for v in a['byPoint']if v['kind']=='marker' and v['layer']=='L0')
    left={v['id']for v in a['byPoint']if v['kind']=='marker'}
    right={v['id']for v in s['byPoint']}
    assert not left&right and len(left|right)==44
    show(s);existing('surface.json',s)
