"""Audit every retained collision shape by native name, excluding mutable handle numbers.
Create the check with --make FILE or summarize the two private FILES in DIR.
"""
from pathlib import Path
import sys,json,hashlib
assert __debug__
here=Path(__file__).resolve().parent
def make():
 s=(here/'geometry.mjs').read_text()
 pivot=' const lane=compileFixedRailLane('
 assert s.count(pivot)==1
 return s[:s.index(pivot)]+"""
 const rows={};
 for(const [id,c] of all){
    if(!orig.has(id))continue;
    const vals=[c.translation(),c.rotation(),c.friction(),c.restitution(),c.collisionGroups(),c.solverGroups(),
      c.isSensor(),c.isEnabled(),c.shapeType(),sha(Buffer.from(c.vertices().buffer)),sha(Buffer.from(c.indices().buffer))];
    rows[id]=[orig.get(id).role,sha(JSON.stringify(vals))];
 }
 const replaced=[...(src.bands?.keys()??[])];
 const held=[...caps].sort();
 write(out,JSON.stringify({rows,held,replaced,stock:report.stock,mode}));
}finally{phys?.world.free();await v.close()}
"""
def digest(obj):return hashlib.sha256(json.dumps(obj,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def summarize(d):
 a,b=[json.loads((d/('keep-'+k+'.json')).read_bytes()) for k in ['A','B']]
 geo=json.loads((here/'geometry.json').read_bytes())
 assert a['stock']==geo['source'] and b['stock']==geo['proposal']
 assert a['mode']=='A' and b['mode']=='B' and not a['replaced']
 assert len(a['rows'])==6439 and len(b['rows'])==3102
 removed=set(b['replaced']);assert len(removed)==len(b['replaced'])==3337
 assert set(a['rows'])-removed==set(b['rows'])
 retained={k:v for k,v in a['rows'].items() if k not in removed}
 assert retained==b['rows']
 assert a['held']==b['held'] and len(a['held'])==22 and set(a['held'])<=retained.keys()
 ties={k:v for k,v in a['rows'].items() if 'cross-tie' in v[0]}
 assert len(ties)==26 and ties.keys()<=retained.keys()
 return dict(code=hashlib.sha256(make().encode()).hexdigest(),unchanged=len(retained),digest=digest(retained),
  held=len(a['held']),heldDigest=digest({k:retained[k]for k in a['held']}),ties=len(ties),tieDigest=digest(ties))
if __name__=='__main__':
 if sys.argv[1]=='--make':Path(sys.argv[2]).write_text(make())
 else:print(json.dumps(summarize(Path(sys.argv[1])),indent=2))
