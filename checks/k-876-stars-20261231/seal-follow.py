"""Seal read-only test telemetry, never profile files, game saves or code."""
from pathlib import Path
import json,lzma,re,sys,hashlib
assert __debug__
target=Path(__file__).resolve().parent
run=Path(sys.argv[1]).resolve()
fn=run/'profile-run/receipt.json'
raw=fn.read_bytes()
p=json.loads(raw)
load=lambda n:json.loads((target/n).read_bytes())
sha=lambda b:hashlib.sha256(b).hexdigest()
lease=json.loads((run/'lease.json').read_bytes())
assert lease.get('attempts')==1 and lease['exclusive'] and lease['started'] and isinstance(lease.get('exit'),int)
assert p['driver']==lease['driver']==sha((target/'follow.mjs').read_bytes())
assert not re.search(rb'[/]workspace[/]|[/]home[/]|libfile_|-----BEGIN |github_pat_|ghp_|"(storageState|cookies|token|localStorage|sessionStorage|playerSave|oldValue|newValue|password)"',raw,re.I)
assert all(set(r)<=set(['doc','ms','n','kind','local','key','role','before','after'])for r in p['changes'])
for x in p['changes']:
 for y in [x['before'],x['after']]:
  if y:assert set(y)=={'size','sha256'} and len(y['sha256'])==64
for x in p['stores']:
 for v in x['keys'].values():assert set(v)<={'size','key','sha256'} and len(v['key'])==64
 if x['info']:assert all(len(h)==64 for h in x['info']['fields'].values())
(target/'follow-lease.json').write_bytes((run/'lease.json').read_bytes())
sub=target/'reopened'
sub.mkdir(exist_ok=True)
seq={}
for name in ['frames','events','touch','changes','stores']:
 seq[name]=p.pop(name)
seq['meta']=[p]
info={'receipt':sha(raw),'inputBytes':len(raw),'chunks':{}}
for kind,rows in seq.items():
 name=kind
 chunks=[];info['chunks'][kind]=chunks
 while rows:
  take=min(350,len(rows))
  while True:
   data=b''.join((json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n').encode() for r in rows[:take])
   compressed=lzma.compress(data,preset=5)
   if len(compressed)<70000:break
   take//=2;assert take>0
  key=name+'-%03d.jsonl.xz'%(len(chunks)+1)
  assert lzma.decompress(compressed)==data
  (sub/key).write_bytes(compressed)
  chunks.append({'file':key,'entries':take,'bytes':len(compressed),'sha256':sha(compressed),'raw':sha(data)})
  rows=rows[take:]
(target/'follow-streams.json').write_text(json.dumps(info,indent=2)+'\n')
print(info['receipt'],sum(len(c)for c in info['chunks'].values()))
