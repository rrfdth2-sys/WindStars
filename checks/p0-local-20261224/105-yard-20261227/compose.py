"""Prepare isolated observers from the pinned public test-only deltas."""
from pathlib import Path
import sys,os,hashlib,json
if not __debug__:raise SystemExit("requires assertions")
os.umask(0o077)
H=Path(__file__).resolve().parent
A=Path(sys.argv[1]).resolve()
def blob(p):
 b=p.read_bytes();return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
up=json.loads((H/'source.json').read_bytes())
for k,v in {**up['upstream'],'profile.json':up['profile104']}.items():assert blob(A/k)==v,k
e=(A/'entry.mjs').read_text().replace("variant==='after'?'after-identity.json':'identity.json'","'measure.json'").replace('variant==="after"?1:4','1').replace("if(variant==='after')while(c.__p0SealedRead().steps<84)","while(c.__p0SealedRead().steps<108)").replace(" const report={browser:", " if(variant==='farA')data.survey=await page.evaluate("+ (H/'survey.js').read_text().strip()+");\n const report={browser:")
for p,b in [(H/'entry.mjs',e.encode()),(H/'serial.py',(A/'serial.py').read_bytes())]:
 if p.exists():assert p.read_bytes()==b
 else:
  with p.open('xb') as f:f.write(b)
print('observations verified')
