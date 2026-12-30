"""Reduce the private inspector trace to anonymous inclusive totals, retaining no local URLs."""
from pathlib import Path
import collections as c,json,sys,statistics
assert __debug__
root=Path(sys.argv[1])
p=json.loads((root/'raw.private.json').read_bytes())
nodes={x['id']:x for x in p['nodes']}
inv={child:x['id']for x in p['nodes']for child in x.get("children",[])}
def label(node):
 f=nodes[node]['callFrame'];url=f["url"]
 return (url.rsplit("/",1)[-1].split('?')[0]+":"+str(f['lineNumber']+1)+" "+f["functionName"]) if url else f['functionName']
def path(node):
 row=[]
 while node in inv:row.append(label(node));node=inv[node]
 return row
paths={i:path(i) for i in nodes}
counts=c.Counter(p['samples'])
groups={
 "simulate":("bindings.mjs:179 simulate",),
 "sealedStep":("sealed-cells.ts:445 w.step",),
 "beforeStep":("sealed-cells.ts:291 beforeStep",),
 "guardClose":("p0-owner53.ts:171 close",),
 "evaluate":("p0-playable-guarded.ts:57 evaluate",),
 "collect":("p0-playable-guarded.ts:57 evaluate","p0-playable-guarded.ts:41 collect"),
 "yard":("m02-dual-entry.ts:50 tick",),
 "snapshot":("m02-transfer-desk.ts:93 snapshot",),
 "wasm27":("0067a4ae:1 wasm-function[27]",),
 "gc":("(garbage collector)",)
}
inclusive={name:sum(n for i,n in counts.items()if all(k in paths[i]for k in keys))for name,keys in groups.items()}
keys=[i for i in counts if all(k in paths[i]for k in groups['evaluate'])and
      any(s in ('cellKeys','p0-playable-guarded.ts:15 cellKeys')for s in paths[i])]
inclusive["keysInEvaluate"]=sum(counts[i]for i in keys)
inclusive["keysInCollect"]=sum(counts[i]for i in keys if "p0-playable-guarded.ts:41 collect" in paths[i])
inclusive["keysInAdd"]=sum(counts[i]for i in keys if "p0-playable-guarded.ts:71 add" in paths[i])
assert inclusive['evaluate']>0
windows=json.loads((root/'windows.json').read_bytes())
assert len(windows)==4 and sum(i['steps']for i in windows[1:])==108
print(json.dumps(dict(windows=windows,wallUs=p['endTime']-p['startTime'],targetIntervalUs=150,
 samples=len(p['samples']),medianDeltaUs=statistics.median(p['timeDeltas']),inclusive=inclusive,
 system=json.loads((root/'system.json').read_bytes())),indent=1))
