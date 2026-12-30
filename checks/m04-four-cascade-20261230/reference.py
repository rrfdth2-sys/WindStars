"""Audit the previous four-site evidence without building, running or chaining a game."""
from pathlib import Path
import hashlib,json,math,sys
if not __debug__:raise RuntimeError('assertions required')
here=Path(__file__).resolve().parent
parent=(here/'../m04-four-atlas-20261230').resolve() if len(sys.argv)==1 else Path(sys.argv[1]).resolve()
read=lambda path:json.loads(path.read_bytes())
pin=lambda path:hashlib.sha256(path.read_bytes()).hexdigest()
entry=read(here/'entry.json')
for name,key in [('native.json','native'),('audit.json','parentAudit'),('checked.json','parentCheck'),('regression.json','priorComparison')]:
 assert pin(parent/name)==entry[key]
n=read(parent/'native.json')
compare=read(parent/'regression.json')
assert n['treeDigest']==entry['source'] and n['pins']==99 and n['phase']=='candidate'
assert compare['nativeSHA256']['four']==entry['native']
assert compare['fourSteps']==[73,505] and compare['identicalExceptStep'] and compare['identicalDropIgnoringStep']
walk=[r for r in n['trace'] if 73<=r[0]<=505]
assert [r[0] for r in walk]==list(range(73,506))
assert all(r[5] and r[7]=='L-2' and r[9:] == ['11',''] for r in walk)
assert all(r[8]=='cascade'for r in walk[1:])
assert [k['key'] for k in n['legs']]==['KeyD','KeyD','KeyA']
path=lambda w:sum(math.dist(a[2:5:2],b[2:5:2])for a,b in zip(w,w[1:]))
metres=path(walk)
assert math.isclose(metres,n['trip']['metres'],abs_tol=1e-8)
assert math.isclose(math.dist(walk[0][2:5],walk[-1][2:5]),n['trip']['drift'],abs_tol=1e-8)
stamp='已收录 · 一滴过双檐'
assert any(t['step']==487 and t['hint']==stamp for t in n['transitions'])
assert any(t['step']==643 and t['tabs'].get('m04Cascade')==stamp for t in n['menus'])
rows=[e for e in n['events'] if 73<=e['steps']<=505]
assert len(rows)==8 and rows[5]['id']=='falling' and rows[5]['steps']==330 and rows[5]['gap']==2.82
assert rows[5]['p']==n['view']['foot'] and n['view']['angle']==[0,.115]
assert all(e['layer']=='L-2' and not e['swim'] and not e['rider'] and e['railClear'] and not e['block'] and all(x==[0,0]for x in e['surface'].values())for e in rows)
assert len(n['pearl'])==87 and n['pearl'][0][0]==276 and n['pearl'][-1][0]==362
assert n['shellRoots']==1 and n['beforeTour']==n['afterTour']
assert n['bus']['cross']==n['bus']['underAbove']==n['bus']['aboveUnder']==0
gates={g['id']:g['mesh'] for g in n['gates'] if g['quality']==2}
assert gates['shelf']==gates['young']==[2,3996] and gates['fork']==[1,304]
assert all(m==[0,0] for k,m in gates.items() if k not in ('shelf','young','fork'))
assets={r['name']:[r['faces'],r['bytes']]for r in n['assets']}
assert assets=={'m04d/cascade-near':[3948,473760],'m04d/cascade-drop':[48,5760],'m04d/cascade-far':[304,36480]}
assert sum(r[1]for r in assets.values())==compare['shelfBytes']==516000
print(json.dumps(dict(scope='Recalculated solely from e37e882 CPU evidence. Mesh counts, not Web renderer calls. No new simulation or phone measurement.',
 source=entry['native'],trip=n['trip'],rows=len(walk),metres=metres,readback=643,pearlSamples=len(n['pearl']),material=n['material'],
 localAssetsFacesAndBytes=assets,bufferBytes=compare['shelfBytes'],gates=gates,shapeCountsBeforeAfter=[n['beforeTour'],n['afterTour']],
 checkpoints=[{k:e[k]for k in ['id','steps','p','gated','hint','gap']} for e in rows]),ensure_ascii=False,indent=1))
