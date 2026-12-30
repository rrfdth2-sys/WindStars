"""Construct a private two-file overlay. Never touch the shipped source or build a package."""
from pathlib import Path
import json,subprocess,sys,hashlib
assert __debug__
root,out=map(lambda x:Path(x).resolve(),sys.argv[1:3]);assert not out.exists()
here=Path(__file__).resolve().parent
app='src/main.ts';meter='src/cartography/m02-full-world-perf.local.ts'
def sha(b):return hashlib.sha256(b).hexdigest()
pins={app:'ef7cc22ccd2dd6a3885212f5bb96ba856edc47e78fba57d2c23f6963b4dda517',meter:'2dac4a856a44f67cb4cdaa7e7e5064cc85ff709351bd11e50a961fb112f0122e',
 'src/perf-travel.ts':'e119de0a71b59954c24ea056f5b153d1cfcc078de9c63e2867c567fefbba873c',
 'src/world/p0-trace55.ts':'e3bda003b34bc2b8ded75e3198609bd3105a63b0c25d939a5a2ad96d29cd19c9'}
assert all(sha((root/f).read_bytes())==d for f,d in pins.items())
for f in [app,meter]:
 (out/f).parent.mkdir(mode=0o700,parents=True,exist_ok=True)
 (out/f).write_bytes((root/f).read_bytes())
def apply(*flags,success=True):
 p=subprocess.run(['git','apply','--no-index',*flags,str(here/'arrival.patch')],cwd=out,capture_output=True)
 assert (p.returncode==0)==success,p.stderr[:220]
apply('--check');apply();apply('--check',success=False)
modified={f:sha((out/f).read_bytes()) for f in [app,meter]}
apply('-R','--check');apply('-R')
assert all(sha((out/f).read_bytes())==pins[f] for f in modified)
apply()
assert all(sha((out/f).read_bytes())==d for f,d in modified.items())
a,b=(p.read_text()for p in [root/app,out/app])
def piece(s,l,r):return s[s.index(l):s.index(r,s.index(l)+len(l))]
assert a[a.index('  function render(now: number) {'):]==b[b.index('  function render(now: number) {'):]
for left,right in [('  function jump(spot:','  if(androidPreviewScope){\n    for(const id of'),('  function simulate(dt:','  let acc = 0,'),('  function travelMessage(','  dialog.addEventListener("close",()=>document.getElementById("ws-travel-note")')]:
 assert piece(a,left,right)==piece(b,left,'  const tripRecorder='if 'travelMessage' in left else right)
assert b.count(' = record("')==5
u,v=(p.read_text()for p in [root/meter,out/meter])
assert piece(u,'  begin(now:number)','    frames.push(s)')==piece(v,'  begin(now:number)','    frames.push(s)')
assert piece(u,' const oldStep=',' return {\n  reset,')==piece(v,' const oldStep=',' const api={\n  reset,arrival,')
assert 'if(!active&&!trace)return;'in v
assert v.count('requestAnimationFrame')==u.count('requestAnimationFrame')==0
assert piece(u,' download.onclick=',' let active=')==piece(v,' download.onclick=',' let active=')
assert piece(u,' copy.addEventListener("click"',' const oldStep=')==piece(v,' copy.addEventListener("click"',' const oldStep=')
print(json.dumps(dict(pins=pins,patched=modified,patch=sha((here/'arrival.patch').read_bytes()),inverseExact=True,reapplyExact=True,
  duplicateRejected=True,unchanged=['jump and travel','travelMessage','simulation and camera','main render loop','meter begin/fixed/submit path','normal trace and solver wrappers','export and copy'],newRAF=0),indent=2))
