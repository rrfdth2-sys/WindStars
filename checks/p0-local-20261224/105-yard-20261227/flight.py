"""Native two-leg flight with the unmodified pinned controls, ending at the access ramp."""
from pathlib import Path
import sys,hashlib,json
from stats import file,read,digest
if not __debug__:raise SystemExit('use assertions')
H=Path(__file__).resolve().parent
def replay():
 s=(H/'native.py').read_text()
 def change(before,after):
  nonlocal s
  assert s.count(before)==1
  s=s.replace(before,after)
 change(' if scene==\'near\':\n  prefix=',""" if scene=='far':
  seq=s[t:s.index("  if(lane==='survey'){",t)]
  seq=one(seq,"assert(!game.swim&&!game.fly);","assert(!game.swim&&(!game.fly||label105==='flight'));")
  route=s[s.index("      const {waters,pool}=",t):s.index("    }else{\\n      assert(horizontal(game.p,access)",t)]
  flight=s[s.index('async function approachFromSpawn('):s.rindex('} catch (e) {')]
  routed=seq+"  label105='flight';\\n"+route+"  finish105();\\n}\\n"+flight
  if which=='B':
   s=one(s,"        if(id.endsWith('/world/sealed-cells.ts')){",
    "        if(id.endsWith('/cartography/m02-unified-yard.local.ts')&&s.includes('remote105:')){once('        const allowed=(host.canvas as','        const a105=b.translation();globalThis.__boundary105=[tick,Math.min(Math.hypot(x.x-p.x,x.z-p.z),Math.hypot(a105.x-p.x,a105.z-p.z))-(r+64),r+64];\\\\n        const allowed=(host.canvas as');return s;}\\n        if(id.endsWith('/world/sealed-cells.ts')){")
   t=s.index('// This block runs inside')
 elif scene=='near':
  prefix=""")
 change(" put(out/'yard.mjs',s.encode())",""" if which=='B':s=one(s,'    log105.push(sample);','    sample.edge=globalThis.__boundary105;log105.push(sample);')
 put(out/'yard.mjs',s.encode())""")
 exec(compile(s,'<pinned-flight>','exec'),{'__file__':str(H/'native.py'),'__name__':'__main__'})
def compare(l,a,b):
 rows=[];logs=[]
 for name in (a,b):
  d=l/name;u=read(d/'run.json');r=read(d/'readings.json')
  assert len(r)==u['ticks'] and file(d/'readings.json')==u['observations'] and u['status']=='MEASURED'
  assert all(x['n']==n==x['solves'] and x['dt']==1/60 and x['keys']==8 and not x['fallback'] and not x['g'] and all(x['pins']) for n,x in enumerate(r,1))
  assert r[-1]['out'][5]
  logs.append(u);rows.append(r)
 x,y=rows
 assert len(x)==len(y) and logs[0]['legacy']==logs[1]['legacy'] and logs[0]['variant']=='A' and logs[1]['variant']=='B'
 keys=[k for k in x[0] if k not in ('ms','reads','queries','edge')]
 for p,q in zip(x,y):
  for k in keys:assert p[k]==q[k],(p['n'],k)
 edges=[(r['n'],r['edge'][1],r['edge'][2],r['queries']) for r in y if r.get('edge') and r['edge'][0]==r['n']]
 f=next(i for i,e in enumerate(edges) if e[1]<=0)
 assert f>=2 and edges[f-1][0]+1==edges[f][0] and edges[f-1][3]==1 and all(e[3]==304 for e in edges if e[1]<=0)
 assert all(r['queries']==304 for r in y[edges[f][0]-1:])
 return dict(logs=logs,steps=len(x),legacy=8,keys=keys,equal=digest([[r[k] for k in keys] for r in x]),
   inputs=digest([r['input'] for r in x]),trajectory=digest([r['out'] for r in x]),observed=len(edges),
   crossing=edges[f-2:f+3],inside=len(y)-edges[f][0]+1,full=True,landing=True)
if __name__=='__main__':
 if len(sys.argv)==4:print(json.dumps(compare(Path(sys.argv[1]),*sys.argv[2:4]),indent=2))
 else:replay()
