"""Give other lines priority. Only start the original guarded process after a quiet interval."""
from pathlib import Path
import time,sys,subprocess,os
from hashlib import sha256
if not __debug__:raise RuntimeError('assertions required')
p,w,x=map(lambda t:Path(t).resolve(),sys.argv[1:])
d=p/'drivers'
assert sha256((d/'guard.py').read_bytes()).hexdigest()=='da70daae79fe391f62ce96c24e279b8151dfaa3fabc2548e5c7beb35c2f1df42'
def enough():
    return not list(Path('/tmp').glob('playwright-artifacts-*')) and int(next(l.split()[1] for l in Path('/proc/meminfo').read_text().splitlines() if l.startswith('MemAvailable:')))>6400*1024
limit=time.monotonic()+385
quiet=0
while quiet<6:
    quiet=quiet+1 if enough() and (p/'native/result.json').is_file() else 0
    if time.monotonic()>limit:raise SystemExit('no free browser interval')
    if quiet<6:time.sleep(3)
assert not (p/'touch').exists() and enough()
with (p/'guard.jsonl').open('x') as log:
    subprocess.run([sys.executable,'-B',d/'guard.py',d/'touch.mjs',p/'candidate',w/'walk',x,p/'touch','844'],stdout=log,check=True)
with (p/'closed.json').open('x') as log:
    subprocess.run([sys.executable,'-B',d/'legacy.py',p/'touch'],stdout=log,check=True)
