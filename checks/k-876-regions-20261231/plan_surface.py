"""Allow replay of just the observed second session without any prior game state."""
from audit import root,streams,read,sha
from pathlib import Path
import sys,json,shutil
assert __debug__
src,dst=[Path(s).resolve()for s in sys.argv[1:]]
assert not dst.exists() and not dst.is_relative_to(src)
assert read(src/'identity.json')==read(root/'cpu/identity.json')
assert sha((src/'bindings.ts').read_bytes())==read(src/'identity.json')['bindings']
records=[json.loads(row) for row in streams(root/'cpu')['events']]
assert len(records)==32 and records[-1]['through']==2906
dst.mkdir(mode=0o700)
for item in ('host.mjs','bindings.ts','identity.json'):
 shutil.copyfile(src/item,dst/item)
# Retain the committed plan labels and integrity fields only. No player or vehicle state.
with open(dst/'visits.jsonl','x') as out:
 for r in records:out.write(json.dumps({k:r[k]for k in ('kind','layer','key','chain','through')})+'\n')
print('Independent list of 32 previously tested labels only.')
