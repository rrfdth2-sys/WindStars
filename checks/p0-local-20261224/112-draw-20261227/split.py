"""Use the same initial stock sample to separate the three valley call sites."""
import sys,json,hashlib,collections as C
from pathlib import Path
if not __debug__:raise SystemExit('Enable assertions')
p=Path(sys.argv[1])
d=json.loads(p.read_bytes())
h=json.loads(Path(__file__).with_name('census.json').read_bytes())
assert h['record']==hashlib.sha256(p.read_bytes()).hexdigest() and h['web']==d['digest']
out={}
for key in ('main','reflection','shadow'):
 rows=d['frames'][0]['lanes'][key]['rows']
 split=C.defaultdict(list)
 for row in rows:
  obj=d['meta'][str(row[0])]
  a=[int(x.split(':')[-1]) for x in obj.get('attach',[]) if x.startswith('index-s-doAdq0.js:1005:')]
  if not a or a[0] not in (48255,48277,48338,48507,48618,48683,49130):continue
  tag='wings' if a[0] in (48618,48683) else 'rabbits' if a[0]==49130 else 'props'
  assert row[3]==1 and obj['opaque'] and not obj['inst']
  split[tag].append((row,obj))
 out[key]={}
 for tag,g in split.items():
  out[key][tag]=dict(calls=len(g),tri=sum(r[4] for r,o in g),sourceMaterials=len({o['source'] for r,o in g}),
      effectiveMaterials=len({r[2] for r,o in g}),geometries=len({r[1] for r,o in g}),types=C.Counter(d['geo'][str(r[1])]['type'] for r,o in g),
      changed=sum(r[0] in d['changed'] for r,o in g),transparent=sum(not o['opaque'] for r,o in g))
 base=h['frames'][0]['passes'][key]['families']['valley/props + wildlife']
 assert [sum(row[f] for row in out[key].values()) for f in ('calls','tri','changed')]==[base[0],base[1],base[7]]
print(json.dumps(out,indent=2))
