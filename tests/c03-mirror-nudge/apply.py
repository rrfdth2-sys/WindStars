"""Make and verify a standalone candidate or verify the exact rollback. Input is never written."""
from pathlib import Path
from replay import check, sha, digest, source, MOBILE
import json, os, sys, subprocess

if not __debug__: raise RuntimeError('Assertions required')
os.umask(0o077)
mobile, work, patch = [Path(i).resolve() for i in sys.argv[1:]]
source(mobile, work)
old = check(work/'coach')
assert digest(old) == MOBILE
assert sha(patch.read_bytes()) == 'fdffc8fcdd7e5e5ea14d82ba8771c037e0801452e242404426481c1f4554a296'


def apply(*args, ok=True):
    run = subprocess.run(['git','apply','--no-index','--whitespace=error',*args,patch],
                         cwd=work/'coach',stderr=subprocess.PIPE,text=True)
    assert (run.returncode==0) == ok, run.stderr[:160]


apply('--check')
apply()
new = check(work/'coach')
diff = sorted(k for k in new if old[k]!=new[k])
assert diff == ['src/main.ts','tools/m04-69.mjs']
pin='tools/m04-69.mjs'
main='src/main.ts'
assert old[pin].replace(sha(old[main]).encode(),sha(new[main]).encode())==new[pin]
apply('--check',ok=False)
apply('-R','--check')
apply('-R')
assert check(work/'coach')==old==check(mobile/'coach')
apply()
assert check(work/'coach')==new
info=dict(parent=MOBILE,candidate=digest(new),files=len(new),pins=87,
          mainBefore=sha(old[main]),mainAfter=sha(new[main]),game=sha(new['src/game.ts']),
          changed=diff,duplicateRejected=True,rollback=True,reapplied=True,patch=sha(patch.read_bytes()))
(work/'delta.json').write_text(json.dumps(info,indent=2)+'\n')
print(info)
