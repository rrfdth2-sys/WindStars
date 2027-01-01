"""Keep preflight failures with byte identities, omitting private paths. Inputs are owned copies created for this check."""
import json,hashlib,sys
from pathlib import Path
if not __debug__:raise SystemExit('assertions required')
t=Path(sys.argv[1]).resolve();a=Path(__file__).resolve().parent
def h(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def j(p):return json.loads(p.read_bytes())
old=t/'direct';cpu=t/'cpu'
source=j(a/'source.json')
f=old/'source/coach/src/land.ts'
assert h(f)==source['changes']['src/land.ts']['after'] and not (old/'production').exists()
assert 'AssertionError'in(t/'direct.log').read_text()
partial=j(cpu/'run.json.partial')
assert partial['frames']==partial['actions']==[] and partial['gear']=={} and len(partial['stages'])==1
assert 'mountM02Landscape'in partial['reason']and 'index-BkveQTKe.js:2:2283'in partial['reason']
assert "assert.equal(name,'assets/index-7VF0IE2q.css')" in (cpu/'env.mjs').read_text()
assert "assert.equal(name,'assets/index-DEWQLl1Z.css')" in (t/'cpu-direct/env.mjs').read_text()
assert j(t/'cpu-direct/result.json')['main']==partial['plan']==j(a/'build.json')['indexSHA']
print(json.dumps(dict(buildCheck=dict(stoppedBeforeCompiler=True,landFile=h(f),mistakenComparison='Used 74b4b8c after (whole tree) as expected file digest. No compiled output was produced.',correction='candidate verifies the file. after separately verifies the original DryBank plus only this patch. Both checks, exact lock, reverse and reapply passed.'),cpuPreparation=dict(status='STOP before terrain',oldHost=h(cpu/'env.mjs'),partial=h(cpu/'run.json.partial'),stages=partial['stages'],frames=0,commands=0,observed='Truncated stack at link append while loading mountM02Landscape. The old adapter pinned an obsolete CSS name. The stack did not retain the initial exception text.',correction='Use the exact current CSS pin, resolved direct Web directory and first part of any error. No application edits. Existing Three multiple-instance and deprecated initialization warnings in CPU adapter.',newHost=h(t/'cpu-direct/env.mjs'),sameCompiledMain=partial['plan'])),indent=1))
