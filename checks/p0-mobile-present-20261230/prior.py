"""Compare against the archived simplified SSR host, without bringing the grid trial into the new runs."""
import csv,hashlib,json,sys
from pathlib import Path
base=Path(sys.argv[1])
expected={
 'frames.csv':'2a680abb52b3105d47c4123b0b1df90576ecbba4',
 'steps.csv':'34d5eebe6ba8d959dd2a8d19b54c372a2627a3ea',
 'runs.json':'ed0cc0fd4fbbe5a48a1f80ecc72d12bb11325528',
 'input.mjs.in':'32f57a82c8f2e18f5dd79f1a117af3db4b76814f',
}
def load(f):
 b=(base/f).read_bytes()
 assert hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()==expected[f]
 return b.decode()
rows=list(csv.DictReader(load("frames.csv").splitlines()))
ts=list(csv.DictReader(load("steps.csv").splitlines()))
markers=json.loads(load("runs.json"))["marks"][:2]
load("input.mjs.in")
assert len(ts)==229 and len(rows)==117
output={"commit":"59831f7944a8a783b7619aa41b6ac28dca9c46e9","sources":expected,"surface":{},"marks":markers}
for run in ('A1','B','A2'):
 v=[r for r in rows if r['run']==run and 7<=int(r['id'])<=24]
 assert len(v)==18
 output['surface'][run]={k:[int(r[k])for r in v]for k in ('presentCPU','presentWall','presentQ','gc')}
output['simQ']=[sum(int(r['queries'])for r in ts if int(r['frame'])==i)for i in range(1,25)]
output['indexes']=[sum(int(r['full'])for r in ts if int(r['frame'])==i)for i in range(1,25)]
print(json.dumps(output,indent=1))
