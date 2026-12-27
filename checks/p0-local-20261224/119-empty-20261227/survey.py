"""Remove the synthetic avatar location, keep all actual timings including stalls."""
import sys,hashlib,json
from pathlib import Path
assert __debug__
p=Path(sys.argv[1])
d=json.loads(p.read_bytes())
del d['init']['avatar']
d['recordSha256']=hashlib.sha256(p.read_bytes()).hexdigest()
assert d['digest']==json.loads(Path(__file__).with_name('source.json').read_bytes())['web']
assert d['alive'] and not d['errors'] and not d['error']
a,b=d['records']
assert a['casts']==1 and a['readers']==[['lake','material.uniforms.reflection.value'],['lake','linked.reflection.value']]
assert b['casts']==0 and not b['readers']
assert [f['samples'] for f in d['frames']]==[1,0,0,0,0,0,1]
assert all(f['steps']==f['solve']==6 and f['old']==8 and f['active']==106 for f in d['frames'])
print(json.dumps(d,ensure_ascii=False,indent=2))
