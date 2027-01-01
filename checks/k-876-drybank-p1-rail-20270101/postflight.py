"""Postflight: re-read original artifacts and desktop entries, never the test profile."""
import os,sys,zipfile,hashlib,json,subprocess
from pathlib import Path
if not __debug__:raise SystemExit('assertions required')
dry,delta,work=[Path(v).resolve()for v in sys.argv[1:]]
here=Path(__file__).resolve().parent
def h(p):
 with p.open('rb')as f:return hashlib.file_digest(f,'sha256').hexdigest()
identity=json.loads((here/'identity.json').read_text())
assert (here/'identity.json').read_bytes()==(work/'identity.json').read_bytes()
assert 'exit'in json.loads((work/'lease.json').read_text())
art=identity['app'];app=work/'DryBank'
assert h(dry)==art['archive']and h(delta)==identity['p1']
with zipfile.ZipFile(dry)as raw,zipfile.ZipFile(delta)as overlay:
 root,={f.split('/')[0]for f in raw.namelist()}
 stock={q[len(root)+1:]for q in raw.namelist()if q.startswith((root+'/web/',root+'/runtime/'))or q in(root+'/play.mjs',root+'/Play-High.cmd')}
 assert len(stock)==120 and not stock.intersection(art['add'])
 for f in stock:assert raw.read(root+'/'+f)==(app/f).read_bytes()
 for f,digest in art['add'].items():
  assert h(app/f)==digest and (app/f).read_bytes()==overlay.read('WindStars-DryBank-Desktop-P1-Delta-20270101/Add/'+f)
 assert {x.relative_to(app).as_posix()for x in app.rglob('*')if x.is_file()}==stock|set(art['add'])
env=dict(HOME=str(work),TMPDIR=str(work),LANG='C.UTF-8',PATH=os.environ['PATH'])
checked={m:subprocess.check_output(['node',m,'--verify'],cwd=app,env=env,text=True).strip()for m in art['verify']}
assert checked==art['verify']
print(json.dumps(dict(unchangedStock=len(stock),unchangedAdd=len(art['add']),archives=[h(dry),h(delta)],manifest=checked),indent=1))
