"""Identify which original members actually won the 200 unfiltered rays. Exports no geometry or original IDs."""
from pathlib import Path
import csv,hashlib,json,sys
assert __debug__
source=Path(sys.argv[1]).read_bytes()
assert hashlib.sha256(source).hexdigest()=='33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868'
group=next(g for g in json.loads(source)['sections']if g['id']=='north-fern-bridge')
by={hashlib.sha256(p['id'].encode()).hexdigest()[:16]:p['role']for batch in group['partGroups']for p in batch}
assert len(by)==554
with Path(sys.argv[2]).open()as f:rows=list(csv.DictReader(f))
out=csv.writer(sys.stdout,lineterminator='\n')
out.writerow(['idDigest16','role','streamed'])
for key in sorted(set(r['idDigest16']for r in rows)):
 role=by[key]
 out.writerow([key,role,int(role in ('long-undisturbed-fern-belt-chord','visible-bearing-diagonal','cross-braced-load-path'))])
