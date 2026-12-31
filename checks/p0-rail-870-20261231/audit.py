"""Untimed state replay. Hash emitted data twice. Never modify the simulation inputs or counters."""
from prepare import *
def run(d):
 src=(here/'route.mjs').read_text()
 def one(a,b):
  nonlocal src
  assert src.count(a)==1
  src=src.replace(a,b)
 one("new URL('../p0-mobile-present-20261230/env.mjs',import.meta.url)","new URL("+json.dumps((here.parent/'p0-mobile-present-20261230/env.mjs').as_uri())+")")
 one('const state=dig([game.p.toArray()', 'const fields=[game.p.toArray()')
 one('.map(k=>canvas.dataset[k])])',""".map(k=>canvas.dataset[k])]
  const state=dig(fields),plain=fields.map((v,i)=>i===10?v.filter((_,j)=>j!==2):v)
  assert.equal(fields[10][2],b.fullIndexes)
  assert.equal(fields[10][0],b.steps)
  const withoutIndex=dig(plain)""")
 one('indices:b.fullIndexes-prev.fullIndexes,state,geom:', 'indices:b.fullIndexes-prev.fullIndexes,withoutIndex,state,geom:')
 one('assert.equal(localStorage.getItem(slot),fixture)', """assert.equal(localStorage.getItem(slot),fixture)
 const copy=JSON.parse(localStorage.getItem('windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.windstars.save.2'))
 assert(copy&&copy.worldId==='windstars')""")
 one('const initial=sealed(),first=geometry()',"""const initial=sealed(),first=geometry()
 const firstCopy=JSON.parse(localStorage.getItem('windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.windstars.save.2'))
 assert.deepEqual(firstCopy.visits,[])
 assert.equal(firstCopy.position.region,'windstars.base.site.meadow')
 assert.equal(firstCopy.position.layer,'L0')
 assert(Math.hypot(...firstCopy.position.xyz)<.06)""")
 one('const data={runId,m,version:', 'const data={runId,m,initialVisits:firstCopy.visits.length,savedSpawn:firstCopy.position,version:')
 probe=d/'audit-state.mjs'
 if not probe.exists():put(probe,src.encode())
 else:assert probe.read_text()==src
 out=[]
 for label in ['A1','B']:
  mode=label[0]
  raw=d/('audit-'+mode+'.json')
  if not raw.exists():
   with (d/('audit-state-'+mode+'.log')).open('x')as f:
    subprocess.run(['nice','-n','8','taskset','-c','4','node','--v8-pool-size=1',probe,d/mode,d/'thread.node',raw,label],check=True,stdout=f,stderr=subprocess.STDOUT)
  p=load(raw);q=load(d/(label+'.json'))
  assert p['m']==q['m'] and p['deck']==q['deck'] and p['steps']==q['steps'] and p['final']==q['final']
  assert [r['state']for r in p['rows']]==[r['state']for r in q['rows']]
  assert [r['geom']for r in p['rows']]==[r['geom']for r in q['rows']]
  out.append(dict(mode=mode,originalHashesMatch=True,initialVisits=p['initialVisits'],savedSpawn=p['savedSpawn'],withoutIndex=[r['withoutIndex']for r in p['rows']]))
 assert len(out[0]['withoutIndex'])==37 and out[0]['withoutIndex']==out[1]['withoutIndex']
 write(d/'state-proof.json',dict(untimed=True,omittedField='fullIndexes',runs=out))
 print("Both signatures reproduced, 37/37 state rows agree except fullIndexes.")
if __name__=='__main__':run(Path(sys.argv[1]).resolve())
