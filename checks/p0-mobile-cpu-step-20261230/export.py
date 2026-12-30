"""Sanitize the three independent host outputs. Never export a host, a world, or a save."""
import csv,hashlib,json,sys
from pathlib import Path
assert __debug__
root=Path(sys.argv[1])
out=Path(__file__).resolve().parent
def emit(name,cols,items):
 with (out/name).open("w",newline="")as f:
  w=csv.DictWriter(f,fieldnames=cols,lineterminator="\n")
  w.writeheader();w.writerows(items)
def digest(d):return hashlib.sha256(json.dumps(d,sort_keys=True,separators=(',',':')).encode()).hexdigest()
counts="step frame phase railN wrappedN nativeN solveN indexN count forge masked queries plans full changes scans activations restored deferred controllers visits guards boxes cells hp ground".split()
costs="cpu wall rail railWall wrapped wrappedWall native nativeWall solve solveWall index indexWall guard guardWall planCPU planWall gc".split()
frameCols="run id phase first ending presentQ presentCPU presentWall cpu wall gc heap heapDelta".split()
evidence={"runs":{}}
allFrames=[]
for i,name in enumerate(('A1','B','A2')):
 d=json.loads((root/name/'native.json').read_bytes())
 system=json.loads((root/name/'system.json').read_bytes())
 assert system['arm']==name[0]and system['affinity']==[8]
 ticks=d.pop('samples')
 frames=d.pop('frames')
 marks=d.pop('marks')
 assert len(ticks)==229 and len(frames)==39
 assert all(set(t)<=set(costs+counts)for t in ticks)
 assert set(d)==set('planCount actorHash stateHash wallMs cpuUs maxRSSKiB gcEvents gcMs version'.split())
 work=[{k:t.get(k,0)for k in counts}for t in ticks]
 pf=[{k:f[k]for k in frameCols[1:6]}for f in frames]
 menu=json.loads((root/name/'menu.json').read_bytes())
 trip=menu['events']
 assert [t['id']for t in trip]==['gear','windstars.base.strata.crystal','walk']
 assert all(e['ground'] and e['railClear'] and not(e['rider'] or e['carrier'] or e['block'] or e['fallback'] or e['swim'])for e in trip)
 ride=trip[1]
 assert ride['changed'] and ride['advanced']==37 and ride['layer']=='L-1' and ride['buffers']==[True,True]
 selected={k:ride[k]for k in ('layer','steps','buttons','disabled','advanced','changed','toast','railClear','rider','carrier')}
 receipt=dict(bodySha=menu['bodySha'],selected=selected,walkMetres=trip[2]['metres'])
 check=(receipt,marks,work,pf,d['actorHash'],d['stateHash'])
 if i==0:
  control=check
  evidence['marks']=marks
  evidence['menu']=receipt
  emit('steps.csv',counts,work)
 else:assert control==check,name
 d.update(operationHash=digest([marks,work,pf]),system=system)
 evidence['runs'][name]=d
 emit(name+'.csv',['step']+costs,[{k:t.get(k,0)for k in ['step']+costs}for t in ticks])
 allFrames.extend([dict(run=name,**f)for f in frames])
emit('frames.csv',frameCols,allFrames)
(out/'runs.json').write_text(json.dumps(evidence,indent=1,ensure_ascii=False)+'\n')
