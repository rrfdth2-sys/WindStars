"""Write only digests, essential flag values and installed binding line numbers."""
from pathlib import Path
import json,sys,hashlib
assert __debug__
unit,cap=[Path(x)for x in sys.argv[1:]]
root=unit/'source/coach'
pin=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
m=json.loads((cap/'meter.json').read_bytes())
assert all(pin(root/k)==v for k,v in m['pinnedFiles'].items())
f=json.loads((unit/'build/observed.json').read_bytes())['effective']
extra=['src/cartography/'+n+'.ts' for n in ('m02-shaft-entry','m02-s43-scoped-route','rail-lift-view','m02-intertie-switch','m02-dual-entry','rail-lift')]
extra+=['src/cartography/m02-query-witness.local.mjs','src/world/p0-owner53.ts','src/world/solver-regions.ts']
es='node_modules/@dimforge/rapier3d-compat/rapier.es.js'
a=root/(es+'.map')
assert pin(a)=='db9c8c6aa4326dbd112cdb64284b4cab0ed09dd518edee02fd67d974a5f2ec66'
sm=json.loads(a.read_bytes())
out={}
for k,s in zip(sm['sources'],sm['sourcesContent']):
 if k.endswith(('pipeline/world.ts','pipeline/query_pipeline.ts')):
  out[k.rsplit('/',1)[-1]]=[i+1 for i,l in enumerate(s.splitlines()) if any(t in l for t in
   ('this.queryPipeline.update(','this.physicsPipeline.step(','this.raw.update(','this.propagateModifiedBodyPositionsToColliders();','public updateSceneQueries()'))]
assert out=={'query_pipeline.ts':[87],'world.ts':[275,289,310,311,312]}
keys=['FULL_PERF','P0_BENCH55','P0_LOCAL_INDEX','P0_TIDE_127K','P0_RAIL_127','SHAFT_QUERY_WITNESS']
print(json.dumps(dict(meterSha256=pin(cap/'meter.json'),source=m['sourceTree'],observed=pin(unit/'build/observed.json'),
 effective={'VITE_WS_PRIVATE_'+k:f.get('VITE_WS_PRIVATE_'+k) for k in keys},installedRapier=m['rapier'],bindingLines=out,
 files={k:pin(root/k) for k in sorted(list(m['pinnedFiles'])+extra+[es,es+'.map'])}),indent=2))
