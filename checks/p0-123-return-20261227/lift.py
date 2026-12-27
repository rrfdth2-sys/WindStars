"""Use the tested mount prelude and run a component-only out-and-back check."""
from pathlib import Path
import sys,hashlib
here=Path(__file__).resolve().parent
pre=(here/'geometry.mjs').read_text()
pivot=' const lane=compileFixedRailLane('
assert pre.count(pivot)==1
s=pre[:pre.index(pivot)]+(here/'lift.js').read_text()
Path(sys.argv[1]).write_text(s)
print(hashlib.sha256(s.encode()).hexdigest())
