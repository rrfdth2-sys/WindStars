"""Bind the independently checked 878 files, the shorter guide, and the native-only B2 host patch."""
from pathlib import Path
import hashlib, sys, json
if not __debug__:raise SystemExit("Run without -O")
root=Path(__file__).resolve().parent
prev,guide,mem=(map(Path,sys.argv[1:])if len(sys.argv)>1 else [root.parent/('k-878-'+k+'-20270101') for k in ['south-to-tide','silver-to-tide','resident-attribution']])
def h(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def parse(p):return json.loads(p.read_bytes())
assert h(prev/'identity.json')=='426c500c93b4a4b407558aa15f3b8ce731f91948bf2b73975b13c1f47194f8be'
i=parse(prev/'identity.json')
assert i['driver']==h(prev/'trip.mjs')and i['route']==h(prev/'route.txt')
assert i['delta']==h(guide/'return.patch')
assert h(guide/'route.txt')=='8ccd31cf047fe45e9249b1e55ad11e0e84528777448d4946f14a82cdf2e4780e'
assert (root/'route.txt').read_bytes()==(guide/'route.txt').read_bytes().replace(b'directions slope',b'observe auto-ramp')
assert (root/'route.txt').read_bytes().split(b'\nrequest\n')[1]==(prev/'route.txt').read_bytes().split(b'\nrequest\n')[1]
assert h(mem/'b2.patch')=='a90a3062baf844748851ba761637f3b4160c0b49701f2f2381dd9de619f42f79'
assert h(root/'radar-drain.mjs')=='1547a213a0adca81207a42ffac34139a49a51513b7b9166d44b9645268dd3f63'
raw=(mem/'b2.patch').read_bytes().split(b'@@ -0,0 +1,19 @@\n')[1]
assert all(l.startswith(b'+')for l in raw.splitlines())
assert b''.join(l[1:]for l in raw.splitlines(True))==(root/'radar-drain.mjs').read_bytes()
assert h(root/'run.py')==i['runner']and h(root/'seal.py')==h(prev/'seal.py')
assert h(root/'trip.mjs')=='776700c52d9cec3fc36fe6546aebbbcad1b9a1ae8de2ed3e32a55794641ed807'
assert h(root/'route.txt')=='f3afb11b699bc0e73f1655b6c8bf92b54b9689558ee2fb420fb76d070dc2ccb6'
i.update(guideCommit=i['baseCommit'],baseCommit='c6d11745949dca3ac7e386c4808722a82a8534fb',inheritedIdentity=h(prev/'identity.json'),
 priorHost=h(prev/'trip.mjs'),hostPatch=h(mem/'b2.patch'),radar=h(root/'radar-drain.mjs'),compressor=h(root/'seal.py'),driver=h(root/'trip.mjs'),route=h(root/'route.txt'))
print(json.dumps(i,ensure_ascii=False,indent=1))
