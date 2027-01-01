"""Optional lineage check. Uses the existing private 876 observation, not a game dependency."""
from reduce import *
source=Path(sys.argv[5]);blob=source.read_bytes()
assert sha(blob)=='2c280427ef57f3258ffc3b7f0305b4e8dceab35b5595e8f495ec4c6b5842a42d'
def key(r):
 return tuple(map(str,[r.get(k)for k in ['motion','shape','p','Q','half','tags','mesh']]))
from classify import site
prior=defaultdict(set)
for r in json.loads(blob):prior[key(r)].add(site(r))
joined=Counter();notJoined=Counter();matchedBindings=set()
def binding(x):return x.get('via',x['loc'])
for r in read(run/'meadow-idle.json')['rows']:
 k=binding(r)
 if key(r)in prior:
  assert prior[key(r)]=={siteMap[k]}
  joined[k]+=1;matchedBindings.add(k)
 elif r['shape']=='HeightField' and k=='index:createCollider:6':
  notJoined['current-HeightField-scale-and-samples']+=1
 elif k=='m02-unified-yard.local:createCollider:0'and r['meta'][0]=='bed'and r['meta'][2]:
  notJoined['shipped-straight-bed']+=1
 else:raise AssertionError(k)
assert sum(joined.values())==19351 and notJoined=={'current-HeightField-scale-and-samples':9,'shipped-straight-bed':14}
assert set(siteMap)-matchedBindings=={'index:createCollider:6'}
js('lineage.json',dict(reference=sha(blob),snap='meadow-idle',currentRegistrations=19374,matched=sum(joined.values()),priorSites=len(matchedBindings),directHeightfieldSite=1,handledSeparately=notJoined,matchByBinding=dict(sorted(joined.items()))))
