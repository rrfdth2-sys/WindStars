"""Read the private stock and trial outputs, publish counters and ID relations only."""
from pathlib import Path
import sys,json,hashlib,base64,gzip,collections,subprocess,os
assert __debug__
os.umask(0o077)
h,src,app,kit,out=[Path(i).resolve() for i in sys.argv[1:]]
sha=lambda b:hashlib.sha256(b).hexdigest()
sig=lambda p:sha(p.read_bytes())
enc=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':')).encode()
load=lambda p:json.loads(p.read_bytes())
exclude=lambda r,fields:{k:v for k,v in r.items()if k not in fields}
def put(name,body):
 p=out/name
 if p.exists():assert p.read_bytes()==body
 else:
  with p.open('xb')as f:f.write(body)
def emit(name,d):
 put(name,(json.dumps(d,indent=1,ensure_ascii=False)+'\n').encode())
def digest(src):
 pairs=sorted((r.relative_to(src).as_posix(),r)for t in src.iterdir()if t.name!='node_modules'for r in ([t]if t.is_file()else t.rglob('*'))if r.is_file())
 d=hashlib.sha256()
 for n,p in pairs:d.update(n.encode()+b'\0'+p.read_bytes()+b'\0')
 assert len(pairs)==876
 return d.hexdigest()
paths=[h/r/'capture.json' for r in ('.','matched','guard')]
wrong,A,B=map(load,paths)
v=load(h/'guard/validation.json')
assert v['before']==A['m']and v['candidate']==B['m']and wrong['m']==A['m']
assert digest(src)==A['m']['source']=='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()=='OK 101 '+A['m']['raw']
assert A['pins']==B['pins']and A['stock']|{'qa':B['stock']['qa']}==B['stock']
assert A['events']==B['events']and A['emptyAfter']==B['emptyAfter']==[0,0]
assert A['arrival']==B['arrival']=='织藻浅滩 · L0 · 附近干地 9.0 m'
assert A['probes']==B['probes']==1 and A['stickBox']==B['stickBox']
assert sig(kit/'bundle.json')=='9f52f0d2337e5ae5964b4e8d75533c1f8a7f1e8c351f82379d77c3d1c1132d9a'
three=src/'node_modules/three/src/renderers'
sources={p:sig(src/'src'/p)for p in 'main.ts nature.ts eco.ts batch.ts render.ts sky.ts character.ts effects.ts world/caverns.ts world/p0-terrain59.ts world/strata.ts world/cliff-tufts.ts'.split()}
vk={**A['pins'],**{f:sig(three/f)for f in ['webgl/WebGLBufferRenderer.js','webgl/WebGLIndexedBufferRenderer.js']}}
pins=dict(build=v,node=subprocess.check_output(['node','-v'],text=True).strip(),three=vk,source=sources,kit=sig(kit/'bundle.json'),lock=sig(src/'package-lock.json'),launcher=sig(app/'play.mjs'),input=A['stock'],events=A['events'],initialProfile='empty memory',
 driver=sig(h/'guard/capture.mjs'),observer=sig(h/'guard/observer.mjs'),rawSha256=dict(zip(('preflight','stock','candidate'),map(sig,paths))),
 preflight=dict(excluded=True,reason='Host pointer Y used width instead of height. Repaired the test adapter, retained original movement handler.',wrongDriver=sig(h/'preflight.mjs'),hostBox=A['stickBox'],webBox=[110,110],
 examples=[[r['state']['step'],r['state']['p'],r['info']['calls'],r['info']['triangles']]for r in wrong['frames']]),
 notices=['Two Three instances (bundled game + source r180 observer)','Deprecated initialization parameters','First identical DOM assertion rejected the changed module URL. validation.py compares exact bytes for every other field.'])
emit('provenance.json',pins)
def family(o,r):
 name=(o['chain']or[''])[0]
 if r['p']=='grade':return 'grade'
 if name=='Liora':return 'hero'
 if o['skinned']:
  assert not name and o['layer']==2 and not o['cast']and o['mt']=='MeshBasicMaterial'and o['side']==1
  return 'hero-outline'
 if name.startswith('cc0/'):
  k=name.split('/')[1]
  if k.startswith('Rock'):return 'rock-cc0'
  if k in ('CommonTree_5','CommonTree_1','Pine_2','Pine_5','TwistedTree_1'):return k
  return 'other-cc0'
 if name.startswith('mine-lanterns/'):return 'mine-lanterns'
 if name.startswith('p0-59/return/'):return 'return-pool'
 if name.startswith('cable-terminal'):return 'cable-terminal'
 if name.startswith('m02.ridge-tide.exchange.points'):return 'exchange-points'
 if name.startswith('m02.ridge-link.saddle.limit'):return 'saddle-limits'
 if name.startswith('m02.'):return name
 if name=='s4/lake-and-river':return 'water-surface'
 if name.startswith('s4/'):return 'other-s4'
 if name.startswith('network/'):return 'network'
 if name.startswith('forge-horizon:'):return 'forge-horizon'
 if name in ('Pavilion','forge-skyline','ambient-petals','ambient-motes','wildflowers'):return name
 if name:return 'other-named'
 if o['name']=='valley-floor':return 'valley-floor'
 if o['name']=='Rocks'and o['inst']and o['rootType']=='Group'and r['pos']==[-144,0,0]and r['n']==477:return 'cavern-outcrop'
 if o['levels']==1 and o['type']=='BufferGeometry'and o['mt']=='MeshLambertMaterial'and o['side']==2 and o['attrs']==['position','normal','color']and o['cast']and o['receiver']:return 'static-palette-like'
 if o['levels']==1 and o['mt']=='ShaderMaterial':
  if o['attrs']==['position','shade','softness']:return 'under'
  if o['attrs']==['position','tint','sway']:return 'meadow'
 if o['inst']and o['type']=='OctahedronGeometry'and r['n']==384:return 'effects-pool'
 return 'other-unnamed'
assert len(A['log'])==len(B['log'])==71
sequence=[]
for x,y in zip(A['log'],B['log']):
 assert exclude(x,['renderer'])==exclude(y,['renderer'])
 assert x['renderer']['triangles']==y['renderer']['triangles'] and x['pins']==[True,True]
 assert x['size']==[844,390] and x['resolution']==1 and x['quality']==2
 sequence.append([x[k]for k in ['step','p','anim','pose','grounded','active','colliders','queries']]+[x['renderer']['calls'],x['renderer']['triangles'],y['renderer']['calls']])
O=A['objects'];N=B['objects']
different=[]
for k,u in N.items():
 assert exclude(u,['material'])==exclude(O[k],['material'])
 if u['material']!=O[k]['material']:different.append(int(k))
families=[];ids={};transforms={};payload=[]
def encode(r,meta):
 o=O[str(r['id'])];fam=family(o,r)
 if fam not in families:families.append(fam)
 assert r['geo']==o['geo']and r['mat']==o['material']and r['visible']and (r['depthWrite']or r['colorWrite'])and r['opacity']>0
 kind=1 if o['kind']=='Points'else 2 if o['kind']=='LineSegments'else 0
 assert r['t']==(0 if kind else r['count']*r['n']/3)
 fl=int(o['inst'])+2*int(o['skinned'])+4*int(r['sourceTransparent'])+8*int(not r['frustum'])+16*kind
 fixed=[families.index(fam),fl,r['geo'],r['mat']]
 assert ids.setdefault(r['id'],fixed)==fixed
 mw=transforms.setdefault(r['mw'],len(transforms))
 mode,nout,far,whole,*rest=r['bounds']
 return [r['id'],mw,r['count'],r['n'],r['side'],r['start'],r['offset'],['unclassified','plain','hook'].index(mode),nout,far,whole,*rest]
def snapshot(f):
 ps={p['name']:exclude(p,['ids','tiles'])for p in f['passes']}
 return dict(copies=f['copies'],passes=ps,light=f['light'],totals=f['info'])
for a,b in zip(A['frames'],B['frames']):
 assert a['step']==b['step'] and a['light']==b['light']
 assert [p['name']for p in a['passes']]==[p['name']for p in b['passes']]==['mirror','main','grade']
 assert all(i['camera']==j['camera']for i,j in zip(a['passes'],b['passes']))
 tiles=b['passes'][0]['tiles']
 assert tiles==b['passes'][1]['tiles']and not b['passes'][2]['tiles']
 hidden={r[0]for r in tiles if not r[6]}
 assert all(r['count']==0 and family(O[str(r['id'])],r)in ('under','meadow') for r in a['draws'] if r['id']in hidden)
 left={(r['p'],r['id']):r for r in a['draws']if r['id']not in hidden}
 right={(r['p'],r['id']):r for r in b['draws']}
 assert left.keys()==right.keys() and len(right)==len(b['draws'])
 changed={};renumbered={}
 for ref,r in right.items():
  old=left[ref]
  assert exclude(r,['mat','activeMat','bounds'])==exclude(old,['mat','activeMat','bounds'])
  if old['bounds']!=r['bounds']:changed[str(ref)]=[old['bounds'],r['bounds']]
  for k in ('mat','activeMat'):
   assert renumbered.setdefault(old[k],r[k])==r[k]
 assert len(set(renumbered.values()))==len(renumbered)
 phases={};pools={p['name']:p['ids']for p in a['passes']}
 for key in ('mirror','main','shadow','grade'):
  at=[r for r in a['draws']if r['p']==key];bt=[r for r in b['draws']if r['p']==key]
  assert len({r['id']for r in at})==len(at)
  x=[r['id']for r in at if r['id']not in hidden];y=[r['id']for r in bt]
  phases[key]=dict(ordered=[encode(r,a)for r in at],reordered=[[i,j]for i,j in enumerate(y)if j!=x[i]],bDrawSHA=sha(enc(bt)),aDrawSHA=sha(enc(at)))
 union={str(r['id'])for r in a['draws']if r['p']!='grade'}
 masks={k:{int(i):pools[k][i]for i in sorted(union)if pools[k][i]!='listed'}for k in ['main','mirror']}
 payload.append(dict(view=a['name'],step=a['step'],A=snapshot(a),B=snapshot(b),tiles=tiles,phases=phases,notListed=masks,otherBounds=changed,
     materialIDChanges={i:j for i,j in renumbered.items()if i!=j}))
raw=enc(dict(names=families,objects=ids,frames=payload,sequence=sequence,materialRenumbered=different))
blob=base64.b64encode(gzip.compress(raw,compresslevel=9,mtime=0))
names=[]
for n in range(0,len(blob),47000):
 name='rows.gz.b64.%02d'%len(names)
 put(name,blob[n:n+47000]+b'\n');names.append(name)
emit('rows.json',dict(parts=names,bytes=len(raw),sha256=sha(raw),objects=len(ids),sequence='step xyz anim pose grounded active colliders cumulativeQueries stockCalls triangles candidateCalls',
 object='familyIndex flags geometry material',flags='1 instanced, 2 skinned, 4 sourceTransparent, 8 frustumCulledFalse, 16 points, 32 lineSegments',tile='id group position color weight indexOrMinusOne visible cast',
 order='id worldMatrixToken drawCount instanceCount side rangeStart groupOrMinusOne mode outsideInstances farOutsideInstances commonPlaneMask [minCenterDistance maxCenterDistance lowY highY]',mode='0 unclassified, 1 no custom compile body, 2 hook'))
print('compressed b64',len(blob),'objects',len(ids),'family',len(families))
