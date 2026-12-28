"""Offline audit with a locally generated, SHA-pinned M02-66 survey. Does not launch the world."""
from pathlib import Path
import re,hashlib,json,math,csv,gzip,sys
import numpy as np
from scipy.spatial import cKDTree
assert __debug__
here=Path(__file__).resolve().parent
def calc(geometry,root):
 digest=hashlib.sha256(geometry.read_bytes()).hexdigest()
 assert digest=='6028ccebc6f9e1dbfc05536427772ccee6387a99187b6725cddc20bd15840cf6'
 g=json.loads(geometry.read_bytes())
 closed=g['paths']['closed']
 assert (closed['lo'],closed['hi'],len(closed['v']))==(0,5.8,291)
 paths={k:t['v'] for k,t in g['paths'].items()}
 assert set(paths)==set('lead common surface store mineStore closed high silver'.split())
 paths.update(bar=[g['bar']],port=[g['port']])
 west={}
 for asset in ['ridge-west','ridge-link']:
  j=json.loads((root/'studio/examples/m02'/(asset+'.candidate.json')).read_bytes())
  curves=[e['points'] for run in j['map']['runs'] for e in run['edges']]
  assert all(len(pts)==4 for pts in curves)
  west[asset]=max(pt[0] for pts in curves for pt in pts)
 assert max(west.values())==-116.735101
 def chord(v):return max((math.dist(a[::2],b[::2]) for a,b in zip(v,v[1:])),default=0.)
 def track(tag):
  with gzip.open(here/(tag+'.csv.gz'),'rt') as f:
   a=list(csv.DictReader(f))[23:]
  v=[[float(r[k]) for k in 'xyz'] for r in a]
  step=chord(v)
  results={}
  p=np.array(v)[:,::2]
  assert min(p[:,0])>max(west.values())
  for k,pts in paths.items():
   b=chord(pts)
   d,ix=cKDTree(np.array(pts)[:,::2]).query(p)
   q=int(np.argmin(d)); j=int(ix[q])
   low=float(d[q])-(step+b)/2
   assert low>0
   results[k]=dict(footStep=q+24,refIndex=j,count=len(pts),ref=pts[j],sampleMinXZ=float(d[q]),maxReferenceChordXZ=b,lowerBoundXZ=low)
  return dict(maxFootChordXZ=step,minWestSeparation=min(p[:,0])-max(west.values()),nearest=results)
 # Check the full selectable corridor, including the less restrictive uphill portion.
 def corridor():
  xy=[[-86.,-87.55]]+[[float(x),float(z)] for x,z in re.findall(r'^\+  \[\[(-[\d.]+),(-[\d.]+)\]',(here/'return.patch').read_text(),re.M)]
  assert len(xy)==23
  tree=cKDTree(np.vstack([np.array(v)[:,::2] for v in paths.values()]))
  ref=max(chord(v) for v in paths.values())
  out=[]
  for n,(a,b) in enumerate(zip(xy,xy[1:]),1):
   count=math.ceil(math.dist(a,b)/.02)
   d,_=tree.query(np.linspace(a,b,count+1))
   radius=.5 if n>=19 else 1.65
   low=float(min(d))-(ref+math.dist(a,b)/count)/2-radius
   assert low>0,(n,low)
   out.append(dict(leg=n,radius=radius,lowerBoundXZ=low))
  return out
 return dict(geometry66=digest,scope='Foot and reference polylines in XZ only. No train envelope, traffic test or permission.',station=g['station'],westMaxControlX=west,stock=track('stock'),hud=track('hud'),selectable=corridor())
if __name__=='__main__':print(json.dumps(calc(*(Path(x) for x in sys.argv[1:])),indent=1))
