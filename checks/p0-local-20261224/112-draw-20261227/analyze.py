"""Summarize a single local full-quality measurement without exporting assets or transforms."""
import sys,json,collections as C,hashlib,math
from pathlib import Path
if not __debug__:raise SystemExit("enable assertions")
d=json.loads(Path(sys.argv[1]).read_bytes())
meta,mat,geo=[{int(k):v for k,v in d[a].items()} for a in ['meta','mat','geo']]
def origin(k):
 o=meta[k];t=o.get('attach',[]);a=t[0] if t else ''
 root=o['path'][0][1] if o['path'] else ''
 if a=='index-s-doAdq0.js:312:3284':
  sites=[int(x.split(':')[-1]) for x in t[1:] if x.startswith('index-s-doAdq0.js:355:')]
  if (66153 in sites and (66573 in sites or 66658 in sites) and root.startswith('cable-terminal-')):return 'connections/terminal gear',1
  if 74102 in sites:
   part=sites[1]
   return ('connections/stopBar' if part in [75591,75644] else 'connections/deck box'),part
  for p in [74323,74356,74559,74595]:
   if p in sites:return 'connections/deck cylinder',p
  if sites and 66000<sites[0]<74000:return 'cable/other',0
  if sites and 74000<sites[0]<75100:return 'connections/other',0
  if any(':312:' in x and int(x.split(':')[-1])>4000 for x in t[1:]):return 'art/monuments',0
  if any(':711:' in x for x in t):return 'world/caverns',0
  if any(':372:5082' in x or ':372:5007' in x for x in t):return 'starCourt/rings',0
  if any(':1119:63452' in x for x in t):return 'main/stars',0
  if any(':1005:48' in x or ':1005:49' in x for x in t):return 'valley/props + wildlife',0
  if any(':1005:16' in x for x in t):return 'game/effects',0
  return 'art/other',0
 if a.startswith('index-') and a.endswith(':372:486'):return 'scenery/cc0 cells',0
 if a.startswith('index-') and a.endswith(':2:14693'):return 'miner-lanterns',0
 if a.startswith('index-') and a.endswith(':782:2700'):return 'batch/static cells',0
 if a.startswith('index-') and ':36:397' in a:return 'terrain/LOD',0
 if a.startswith('index-') and ':1005:48' in a:return 'valley/props + wildlife',0
 if a.startswith('m02-loaded-field-preview-') and a.endswith(':2:191550'):return 'mountRailLift/box',0
 if a.startswith('m02-loaded-field-preview-') and a.endswith(':2:26974'):return 'workshop/earthwork',0
 if a.startswith('m02-unified-yard.local-'):
  if a.endswith(':1:27217'):return 'mountIsolatedTransfer/place',0
  if a.endswith(':1:31304'):return 'yard/track region',0
  return 'yard/other',0
 if root.startswith('m02.ridge-tide'):return 'shaft/other',0
 if root.startswith('m02.silver-foothills'):return 'silver/other',0
 if root.startswith('m02.forge'):return 'forge/59',0
 if not a:return 'untraced/'+o['obj'],0
 return 'other origins',0
init=d['init']
assert d['digest']=='c16f9b67457dad59685f276dfc8d808086eacafcf01af9d2230f3d2b188ce83a' and d['alive'] and not d['error'] and not d['errors']
assert init['quality']==2 and not init['adaptive'] and init['offline'] and init['world']=='风语草原' and init['old']==8
assert init['total']==7784 and init['buffers']==[True]*2 and init['vehicles']==5 and init['lifts']==2 and init['prevented'] and not init['routable']
assert len(d['frames'])==4 and init['size']==[480,300] and 'SwiftShader' in init['gpu']
summary=dict(base='dca786730f968879a06f839a26b68c697d42f74e',source='df70ea270ad09bda48cb0c152b67d7cffeb610029268c16fbeee299f8c40ed7b',web=d['digest'],record=hashlib.sha256(Path(sys.argv[1]).read_bytes()).hexdigest(),
 browser=d['browser'],gpu='SwiftShader',entry={k:init[k] for k in ['quality','adaptive','world','ground','size','old','buffers','vehicles','lifts','bodies','colliders','total','active','layer']},
 fields=['calls','triangles','effectiveMaterials','geometries','exactReferencePairs','instancedDraws','transparentDraws','changedDraws','castShadowDraws','texturedDraws','sourceMaterials'],frames=[])
def stats(g):
 return [sum(x[3] for x in g),sum(x[4] for x in g),len({x[2] for x in g}),len({x[1] for x in g}),len({tuple(x[1:3]) for x in g}),
  sum(meta[x[0]]['inst'] for x in g),sum(not meta[x[0]]['opaque'] for x in g),sum(x[0] in d['changed'] for x in g),
  sum(meta[x[0]]['cast'] for x in g),sum(mat[meta[x[0]]['source']]['texture'] for x in g),len({meta[x[0]]['source'] for x in g})]
def types(g):
 return {k:dict(C.Counter(f(r) for r in g).most_common()) for k,f in [('materials',lambda r:mat[meta[r[0]]['source']]['type']),('geometry',lambda r:geo[r[1]]['type'])]}
for i,f in enumerate(d['frames']):
 t=f['frame'];assert t['solverCalls']==t['steps']==6 and t['pins'] and not t['fallback'] and f['old']==8 and f['guard'] and f['quality']==2 and f['ground']
 assert t['serial']==d['frames'][0]['frame']['serial']+i
 sample=dict(tag=f['label'],trace=t,passes={});summary['frames'].append(sample)
 for key,v in f['lanes'].items():
  g=v['rows'];groups=C.defaultdict(list);runs=[];selected=[];last=None
  for r in g:
   k,b,m,n,tr,count,side,part=r;assert n==1
   family,shape=origin(k);groups[family].append(r)
   if not shape:last=None;continue
   assert key in ('reflection','main') and part==-1 and not meta[k]['inst'] and meta[k]['opaque'] and meta[k]['cast'] and meta[k]['receive']
   assert mat[m]['type']=='MeshStandardMaterial' and not mat[m]['texture'] and not mat[m]['transparent'] and mat[m]['opacity']==1 and m==meta[k]['source'] and count==1
   assert geo[b]['type'] in ('BoxGeometry','CylinderGeometry') and geo[b]['index']==tr*3
   selected.append(r)
   tag=(shape,m,side,meta[k]['order'],meta[k]['layers'])
   if tag!=last or runs[-1][1]>=16:runs.append([family,1,str(shape),m])
   else:runs[-1][1]+=1
   last=tag
  lane=dict(totals=stats(g),target=stats(selected),savings=sum(x[1]-1 for x in runs),runs=runs)
  ranked=sorted(groups.items(),key=lambda r:-len(r[1]))
  lane['families']={name:stats(rows) for name,rows in ranked}
  if i==0:lane['types']={name:types(rows) for name,rows in ranked if len(rows)>=20}
  sample['passes'][key]=lane
 assert sum(l['totals'][0] for l in sample['passes'].values())==t['draw']
 assert sum(l['totals'][1] for l in sample['passes'].values())==t['tri']
 sample['estimatedSaving']=sum(l['savings'] for l in sample['passes'].values())
 assert sample['estimatedSaving']>=250
print(json.dumps(summary,ensure_ascii=False,separators=(',',':')))
