"""Length on the source deck's centre line, excluding intact ends and overlaps."""
import math,json,collections,sys,struct
from pathlib import Path
from census import census,roles,owners
assert __debug__
asset=Path(sys.argv[1]);census(asset)
deck={'founded-bed','founded-railway-bed','through-deck','continuous-deck','rail-deck','continuous-founded-rail-bed','carriage-deck'}
results=[]
for sec in json.loads(asset.read_bytes())['sections']:
 if sec['id'] not in owners:continue
 a=[p for g in sec['partGroups'] for p in g if p['role'] in deck]
 def face(p,i):return struct.pack('<12f',*p['positions'][i:i+12])
 st={face(p,0):p for p in a};ends={face(p,12):p for p in a}
 chains=len(set(st)-set(ends))
 assert len(st)==len(ends)==len(a) and chains==(2 if sec['id']=='north-s68-100-real-gap' else 1)
 inner=[p for p in a if face(p,0) in ends and face(p,12) in st]
 assert len(inner)==len(a)-2*chains
 def mid(p,k):
  v=p['positions']
  return tuple(.5*(v[k+i]+v[k+3+i]) for i in [6,7,8])
 selected=sum(math.dist(mid(p,0),mid(p,12)) for p in inner)
 results.append(dict(owner=sec['id'],runs=chains,totalDeckPrisms=len(a),replaced=len(inner),selectedDeckChordM=selected))
assert len(results)==19
print(json.dumps(dict(sections=results,deckPrisms=sum(r['replaced'] for r in results),metres=sum(r['selectedDeckChordM'] for r in results)),indent=2))
