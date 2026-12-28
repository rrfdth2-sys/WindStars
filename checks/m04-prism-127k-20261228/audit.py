"""Python standard library. Recompute measured path, clearance, controls and checkpoints."""
from pathlib import Path
import math,json,hashlib,csv,gzip
d=Path(__file__).resolve().parent
assert __debug__
h=lambda file:hashlib.sha256((d/file).read_bytes()).hexdigest()
j=lambda file:json.loads((d/file).read_text())
files={k:v for v,k in [line.split('  ',1) for line in (d/'SHA256SUMS').read_text().splitlines()]}
assert set(files)=={p.name for p in d.iterdir() if p.is_file() and p.name!='SHA256SUMS'}
for k,v in files.items():assert h(k)==v,k
p,s,w,c=map(j,['evidence.json','stage.json','build.json','compatibility.json'])
assert s['parent']==s['rollback']==p['reference']==c['rollback']
assert s['candidate']==w['source']==p['source'] and s['patch']==h('prism.patch')
assert s['duplicateRefused'] and s['reapplyIdentical'] and s['pins']==82 and s['previousPinsRetained']==79
assert c['bothOrders'] and c['combinedPins']==83 and len(c['menu']['checks'])==9
assert w['verified'][-1]=='OK 101 '+w['manifest'] and w['storage']==30 and w['copyReject']==6
assert w['unchangedAssets']==70 and w['effective']==57 and all(v==1 for v in w['mounts'].values())
with gzip.open(d/'walk.csv.gz','rt') as f:t=list(csv.DictReader(f))
assert len(t)==p['solver']['steps']==p['solver']['restored']==386
with (d/'stops.csv').open() as f:
 for row in csv.DictReader(f):assert row==t[int(row['n'])-1]
feet=[];travel=0;closest=horizontal=boxgap=1e6
lo,hi=p['bounds']
for i,z in enumerate(t,1):
 assert i==int(z['n'])==int(z['steps'])==int(z['restored'])
 assert int(z['cap'])==1 and int(z['hp'])==100 and z['layer']=='L-1'
 assert not any(int(z[k]) for k in ['wall','water','overlap','bypass'])
 assert int(z['ground'])==int(i>3) and int(z['stars'])==2 and float(z['ny'])>.99
 xyz=[float(z[k]) for k in 'xyz']
 if i>1:assert abs(math.dist(xyz,feet[-1])-float(z['ds']))<1e-9
 if i>24:travel+=math.dist(xyz,feet[-1])
 assert abs(float(z['total'])-travel)<1e-8
 feet.append(xyz);x,y,z=xyz
 def gap(pt,pad):
  return math.hypot(*(max(a-v-w,0,v-b-w) for a,b,v,w in zip(lo,hi,pt,pad)))
 closest=min(closest,gap([x,y+.9,z],[0,0,0]))
 horizontal=min(horizontal,gap([x,lo[1],z],[0,0,0]))
 boxgap=min(boxgap,gap([x,y+.9,z],[.55,.9,.55]))
for x,y in [(p['total'],travel),(p['minPathClearance'],closest),(p['minHorizontal'],horizontal),(p['minBoxGap'],boxgap)]:
 assert abs(x-y)<1e-8
assert boxgap>1 and p['start']==feet[23] and p['end']==feet[-1] and math.dist(feet[23],feet[-1])<.4
assert p['strict']==[[1,3,'air',3,4]] and p['tris']==204 and not p['collisionDelta']
assert p['inventory']['world']==p['counts'][0]==19669 and p['inventory']['bodies']==p['counts'][1]==627
assert not p['guard']['fallbacks'] and not p['solver']['bypass'] and not p['guard']['reason']
assert [v[0] for v in p['actions']]==[24,24,24,152,188,236,236]
assert [v[1] for v in p['actions']]==['找守灯人','结束寻瓶','找守灯人','drag','琥珀金','湖水青','drag']
assert p['snap']==dict(index=0,visited=[],prism=True) and p['ledger']==[5,20] and p['keys']==8 and not p['saves']
assert '已回到折光大矿厅' in p['messages'][-1][1]
assert len(p['moves'])==57 and len(p['sticks'])==59
for (n,cue,amp),z in zip(p['moves'],[x for x in p['sticks'] if x[3]!='pointerup'],strict=True):
 assert n==z[0] and (cue==t[n-1]['hint'] or (n==24 and cue==t[n]['hint']))
 a='↑↗→↘↓↙←↖'.index(cue[0])*math.pi/4
 assert math.dist([math.sin(a)*amp,math.cos(a)*amp],z[1:3])<1e-8
for f in p['view']:
 assert f['p']==feet[f['n']-1] and f['visible'] and f['rays']==[None,None]
 for u,v,b in f['projected']:assert abs(u)<.87 and abs(v)<.86 and abs(b)<=1
assert p['stock']['name'].endswith('/prism-old-pot') and len(p['shelfSamples'])>=5
print('PASS | 386 steps %.3f m | minimum centre %.3f m | player box %.3f m | 204 triangles'%(travel,closest,boxgap))

