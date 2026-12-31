"""Independent CPU audit and union by button ID. No state or time series is joined.
The per-step and per-visit tests are carried forward from the 1e9443c audit.
Session B ends at its final new button, without revisiting the meadow tested in A.
"""
import json,hashlib,collections,re,math,sys,subprocess
from pathlib import Path
assert __debug__
root=Path(__file__).resolve().parent
prev=root.parent/'k-876-regions-20261231'
sha=lambda b:hashlib.sha256(b).hexdigest()
filehash=lambda p:sha(p.read_bytes())
read=lambda p:json.loads(p.read_bytes())
assert filehash(prev/'SHA256SUMS')=='de1be8005e01cfc6ff1ffb8ef5333328ff7067e80d363db0ff10ac0a5333441e'
for row in (prev/'SHA256SUMS').read_text().splitlines():
 hv,k=row.split('  ',1);assert filehash(prev/k)==hv,k
sys.path.insert(0,str(prev))
import audit as old
from audit import eco,xz,id16,title,rnd,counts,trace
def streams(d):
 raw=read(d/'streams.json')
 assert raw['newProfile'] and raw['prePostVerified'] and not raw['realWeb']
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
def verify(d,raw):
 frames,events,touch,changes=[[json.loads(x) for x in raw[k]]for k in ('frames','events','touch','changes')]
 identity,start,menu=[read(d/(k+'.json')) for k in ['identity','start','catalog']]
 hist=read(prev/'historical.json')
 oldPin=read(prev/'candidate/identity.json')
 build=read(prev/'candidate/build.json')
 runID=identity['source']
 assert start['source']==runID==build['source']==oldPin['source']=='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
 assert identity['web']==build['manifest']=='574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee'
 assert identity['oldHost']==oldPin['host'] and identity['bindings']==oldPin['bindings']
 assert identity['host']=='e6bfe934bddd5f1848ba1244fa433341bc6e1b5bedf5928e594bf34f6ce96a21'
 assert identity['launcher']==build['isolatedLauncher'] and identity['newProfile'] and identity['webPreflight'] and identity['high']
 assert identity['prep']==filehash(root/'extra39.py') and identity['patch']==filehash(prev/'dive.patch') and identity['priorCheck']==filehash(prev/'SHA256SUMS')
 assert menu==read(prev/'candidate/catalog.json') and start['prefixHash']==read(prev/'candidate/start.json')['prefixHash']
 assert len(events)==41 and len(events)==len(set(v['id']for v in events))
 assert all(x['kind']=='marker' for x in events[1:-1])
 assert [(e['kind'],e['layer'],e['x'],e['z'])for e in [events[0],events[-1]]]==[('danger','L+2',0,115),('danger','L-2',-65.8,-120.8)]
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
 final=read(d/'end.json')
 assert final['source']==runID and final['count']==len(events) and final['through']==final['solves']==len(frames)
 assert final['hash']==chain.hexdigest() and final['live'] and not final['dialog'] and not final['buttons'] and valid(final['save'])==progress
 assert match(final['p']) and final['p']['l']=='L0' and final['p']['p']==events[-1]['from']['p']==events[-2]['stopped']['p']
 assert all(e['outcome']=='REJECTED_SAFELY' and not e['accepted'] and e['from']['p']==frames[e['through']-1]['p'] for e in [events[0],events[-1]])
 byLayer={}
 for l in menu:
  part=[x for x in result if x['layer']==l and x['kind']=='marker']
  catalog=len(menu[l]['buttons']);passed=sum(x['status']=='PASS' for x in part)
  byLayer[l]=dict(listed=catalog,PASS=passed,HOLD=len(part)-passed,NOT_RUN=catalog-len(part),landed=sum(x.get('landed',0)for x in part),walked=sum(x.get('walked',0)for x in part),returned=sum(x.get('returned',0)for x in part))
 assert state['items']==state['enabled']==state['quests']==[]
 return dict(scope='CPU, menu callbacks and stick handlers, no rendering, no trusted events',source=runID,webManifestOnly=identity['web'],through=len(frames),solveAndRestore=len(frames),bypass=0,sha256=chain.hexdigest(),gestures=len(touch),fresh=True,byLayer=byLayer,markers=len(seen),refused=sum(x['status']=='REJECTED_SAFELY'for x in result),blankPass=sum(x['status']=='PASS'and x['kind']=='blank' for x in result),start=counts(initial),end=counts(state),accounts=deltas,airOnWalk=sum(len(x.get('airOnWalk',[]))for x in result),wetOrLayerOrHP=sum(len(x.get('waterLayerOrDamage',[]))for x in result),unknownChanges=[x for x in deltas if not x['localCheck']],pathXZ=sum(x.get('walkPathXZ',0)for x in result),byPoint=result)
def existing(name,x):
 p=root/name
 b=(json.dumps(x,indent=2,ensure_ascii=False)+'\n').encode()
 if p.exists():assert b==p.read_bytes(),name
 elif '--write' in sys.argv:p.write_bytes(b)
 else:raise RuntimeError('missing archived result '+name)
def main():
 a=old.audit(prev/'candidate',old.streams(prev/'candidate'))
 assert a==read(prev/'candidate.json')
 assert a['through']==610 and a['markers']==5
 # Re-evaluate the sealed browser capture without launching Chromium.
 subprocess.run([sys.executable,'-B',prev/'dive_audit.py'],check=True,stdout=subprocess.DEVNULL)
 c=read(prev/'dive-web.json')
 raw=streams(root/'run')
 b=verify(root/'run',raw)
 existing('extra.json',b)
 assert a['source']==b['source']==c['source']
 assert a['fresh'] and b['fresh'] and a['start']==b['start'] and a['sha256']!=b['sha256']
 assert b['markers']==39 and b['refused']==2
 catalog=read(root/'run/catalog.json')
 mark=lambda x:{q['id']:q for q in x['byPoint'] if q['kind']=='marker'}
 earlier,extra=mark(a),mark(b)
 assert list(earlier)==read(root/'run/identity.json')['skipped']
 hits={u['id']for u in c['spots']}
 assert len(hits)==2 and hits==set(read(prev/'scope.json')['undergroundWaterButtons'])<set(earlier)
 assert not set(earlier)&set(extra)
 allIDs=[v['id']for layer in catalog.values() for v in layer['buttons']]
 assert len(allIDs)==len(set(allIDs))==44 and set(allIDs)==set(earlier)|set(extra)
 samples=[];byLayer={}
 for layer,menu in catalog.items():
  subset=[]
  for v in menu['buttons']:
   key=v['id'];session='A' if key in earlier else 'B'
   q=(earlier if session=='A' else extra)[key]
   assert q['layer']==layer and q['name']==title(v['title'])
   if q['status']=='PASS':assert all(q[k]for k in ['walked','landed','returned'])
   row=dict(session=session,web='PASS touch landing and short walk' if key in hits else 'NOT RUN',**q)
   subset.append(row);samples.append(row)
  byLayer[layer]=scores(subset)
 water=read(prev/'scope.json')['waterButtons']
 assert len(water)==7 and sum(v=='L0'for v in water.values())==5
 dive=[x for x in samples if x['id'] in water]
 assert len(dive)==7 and all(x['layer']==water[x['id']] for x in dive)
 assert len([v for v in dive if v['session']=='B'])==4
 summary=dict(source=b['source'],web=c['manifest'],scope='Only patched tree. CPU A and B are separate new games. Browser C is separately reported. Counts by unique ID only.',
     cpuA=stats(a),cpuB=stats(b),browserC=dict(sha256=read(prev/'dive-touch/streams.json')['sha256'],spots=c['spots'],high=c['high'],status=c['status']),
     totals=scores(samples),byLayer=byLayer,dryOffsets={v['name']:v.get('offsetXZ')for v in dive},markers=samples,
     notRun=['44 in one attempt','42 other browser touch landings on patched build','swimming objectives','train service in these sessions','restart after bank arrivals','Windows','Android','device frame times'])
 existing('all44.json',summary)
 print(json.dumps({k:v for k,v in summary.items() if k in ('totals','byLayer','dryOffsets','cpuA','cpuB')},ensure_ascii=False,indent=1))
def scores(xs):
 return dict(listed=len(xs),fromA=sum(x['session']=='A' for x in xs),fromB=sum(x['session']=='B'for x in xs),
             PASS=sum(x['status']=='PASS'for x in xs),HOLD=sum(x['status'].startswith('HOLD')for x in xs),NOT_RUN=sum(x['status'].startswith('NOT_RUN')for x in xs),
             webTouched=sum(x['web'].startswith('PASS') for x in xs),webNotRun=sum(x['web']=='NOT RUN' for x in xs))
def stats(x):
 pts=[v for v in x['byPoint'] if v['kind']=='marker' and v['status']=='PASS']
 return dict(**{k:x[k]for k in ['through','solveAndRestore','bypass','sha256','gestures','fresh','markers','refused','blankPass','start','end','airOnWalk','wetOrLayerOrHP','unknownChanges']},
             minWalk=min(v['outXZ']for v in pts),maxGap=max(v['returnGap']for v in pts),maxLandingAir=max(v['settleAirCount']for v in pts),
             maxHeightDelta=max(abs(v['initialFall'])for v in pts),sumNamedPaths=round(sum(v['walkPathXZ']for v in pts),4))
if __name__=='__main__':main()
