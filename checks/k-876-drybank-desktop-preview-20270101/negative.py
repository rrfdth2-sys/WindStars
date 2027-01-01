"""Isolated offline negative tests for the verifier. No browser or original game files."""
import json,sys,shutil,subprocess,tempfile,hashlib
from pathlib import Path
if not __debug__:raise SystemExit("enable assertions")
here=Path(__file__).resolve().parent
inputs='audit.py overlay.json build.json inputs.json dom-before.json dom-after.json preview.patch player.jsonl player.lease.json player.mjs release.json independent.json START.zh-CN.txt'.split()
orig={k:(here/k).read_bytes()for k in inputs}
cases={}
def change(file,description,edit):
 newline=file.endswith('.jsonl')
 a=([json.loads(x)for x in orig[file].splitlines()]if newline else json.loads(orig[file]))
 edit(a)
 text='\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':'))for r in a)if newline else json.dumps(a)
 cases[description]=(file,text.encode())
def checkpoint(rows,label):return next(t for t in rows if t.get('label')==label and t.get('tag','state')=='state')
def event(rows,key):return next(t for t in rows if t.get('key')==key and t['kind']=='click')
change('dom-after.json','lost update',lambda a:checkpoint(a['runs'][0]['checkpoints'],'conflicting-restore-blocked')['stored'].update(stars=1))
change('dom-after.json','clobber',lambda a:a['runs'][0].update(noClobber=False))
change('dom-after.json','second picker',lambda a:a['runs'][0]['whileReading'].update(secondPickers=1))
change('player.jsonl','stale failure',lambda a:checkpoint(a,'valid-after-error').update(status='存档校验失败'))
change('player.jsonl','stale cancel',lambda a:checkpoint(a,'valid-after-cancel').update(status='未变更'))
change('player.jsonl','premature write',lambda a:checkpoint(a,'invalid')['main'].update(bytes=0))
change('player.jsonl','synthetic confirm',lambda a:event(a,'confirm').update(trusted=False))
change('player.jsonl','missing backup',lambda a:checkpoint(a,'restored').update(backup=None))
change('player.jsonl','wrong preference',lambda a:checkpoint(a,'restored').update(shake=False))
change('independent.json','asset omission',lambda a:a.update(checked=100))
with tempfile.TemporaryDirectory(prefix='ws-check-')as tmp:
 work=Path(tmp)
 for k,v in orig.items():(work/k).write_bytes(v)
 def run():return subprocess.run([sys.executable,'-B','audit.py'],cwd=work,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
 baseline=run();assert not baseline.returncode,baseline.stderr
 for label,(k,b)in cases.items():
  (work/k).write_bytes(b)
  attempt=run()
  assert attempt.returncode and b'AssertionError'in attempt.stderr,(label,attempt.stderr[-160:])
  (work/k).write_bytes(orig[k])
 end=run();assert not end.returncode and baseline.stdout==end.stdout
assert all((here/k).read_bytes()==v for k,v in orig.items())
print(json.dumps(dict(scope='offline verifier copies only',baseline=hashlib.sha256(baseline.stdout).hexdigest(),rejected=list(cases),originalsUnchanged=True),indent=1))
