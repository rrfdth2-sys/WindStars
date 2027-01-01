"""Stream the pinned recorder only. No installation, extraction, profiles or frames on disk."""
from pathlib import Path
import json,hashlib,subprocess,sys,zipfile
assert __debug__
if len(sys.argv)not in (2,4):raise SystemExit('python -B check-device.py W01.zip [night-recess.json east-channel.json]')
here=Path(__file__).resolve().parent
pkg=Path(sys.argv[1])
assert pkg.is_file()and pkg.stat().st_size==19835058
assert hashlib.sha256(pkg.read_bytes()).hexdigest()=='ab3f017068bf1bbd0a067d23b1dd5db04d3dbf1d9d7694d9959d13dc2bc88b51'
with zipfile.ZipFile(pkg)as z:
 entry=z.read('WindStars-K876-DryBank-Windows-Trace-Private-20270101/app/trace/assets/index-Dwu4ngRO.js')
wanted=json.loads((here/'contract.json').read_bytes())
if len(sys.argv)==2:
 wanted['prior']=[]
 wanted['checks']=[k for k in wanted['checks'] if not k.startswith('A01 prior')]
result=json.loads(subprocess.check_output(['node',str(here/'contract.mjs'),*sys.argv[2:]],input=entry))
assert result==wanted
print('OK',len(result['checks']),'contract checks. Synthetic W01, historical A01 only if supplied. No hardware measurements.')
