"""Check the two disjoint asset roots without creating an Android package."""
from prepare import snap,sha,digest
from pathlib import Path
import sys,json
assert __debug__
job,stage=map(Path,sys.argv[1:])
assert stage.name=='build'
compiled=snap(stage/'web')
fixed=snap(job/'public')
base=snap(job/'CloudBrook-Private/web')
assert len(compiled)==31 and len(fixed)==70 and set(compiled).isdisjoint(fixed)
assert fixed.items()<=base.items() and 'index.html'in compiled
allfiles=compiled|fixed
assert all(len({k.lower()for k in d})==len(d)==101 for d in (allfiles,base))
def manifest(files):
 rows=[dict(name=k,bytes=len(v),sha256=sha(v))for k,v in sorted(files.items())]
 return sha(json.dumps(rows,ensure_ascii=False,separators=(',',':')).encode())
info=json.loads((stage/'trace-build.json').read_bytes())
observed=(stage/'observed.json').read_bytes()
assert observed==(job/'brook/web1/observed.json').read_bytes()
assert sha(observed)==info['proof']
opts=json.loads(observed)
assert opts['reachable']==29 and len(opts['effective'])==57
assert manifest(allfiles)==info['observed'] and manifest(base)==info['raw']
assert info['mode']=='build'
src=job/'brook/coach/src'
assert sha((src/'perf-travel.ts').read_bytes())=='fd99de5f0670c0cf439074a00d2404fdbf644d1a1c59e66e95b17bca17a18d92'
js=b'\n'.join(v for k,v in compiled.items()if k.endswith('.js'))
for s in ('记录 10 秒','记录落地','看 JSON','导出 JSON','windstars-frame-v1','C876-A01','windstars.cloudbrook876.trace1.m02-unified-yard.park.v1'):
 assert s.encode()in js or s.encode('unicode-escape').lower() in js.lower(),s
for s in (b'CPUOnly',b'armLanding:',b'__snap=',b'__boot=',b'windstars.mirror-perf.127k.',b'ws-frame-receipt'):
 assert s not in js,s
print(json.dumps(dict(stage=info['mode'],manifest=manifest(allfiles),original=manifest(base),compiled=len(compiled),publicUnchanged=len(fixed),
 fixedManifest=manifest(fixed),disjoint=True,reachable=opts['reachable'],settings=sha(observed),travel=sha((src/'perf-travel.ts').read_bytes()),
 qaHooksAbsent=True,assetFiles=len(allfiles),assetBytes=sum(map(len,allfiles.values())),apk=False),indent=1))
