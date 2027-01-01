"""Pin each run to its actual compiled entry and the DOM parsed from its HTML."""
from pathlib import Path
import sys,json,hashlib
app,out,log=map(Path,sys.argv[1:])
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
files=app/'web/assets'
pins=dict(observed=json.loads((app.parent/'proof.json').read_bytes())['manifest'],dom=sha(log/'dom.json'))
for k,mask in dict(main="index",steel="m02-s43-carrier",rap="rapier-wasm",seal="sealed-cells",dual="m02-dual-entry").items():
 f,=files.glob(mask+'-*.js')
 pins[k]=sha(f)
 if k!='main':pins[k+'File']=f.name
for p in (out,log):
 with (p/'pins-dock.json').open('x') as f:json.dump(dict(B=pins),f,indent=1);f.write('\n')
