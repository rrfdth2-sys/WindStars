"""Sanitize a completed, fresh test directory into a new, empty evidence directory."""
import json,base64,gzip,sys,hashlib
from pathlib import Path
assert __debug__
here=Path(__file__).resolve().parent
home,dest=map(lambda n:Path(n).resolve(),sys.argv[1:])
assert dest.is_dir()
def read(n):return json.loads((home/n).read_bytes())
def sha(b):return hashlib.sha256(b).hexdigest()
def put(n,b):
 with (dest/n).open('xb') as f:f.write(b)
def dump(n,data):put(n,(json.dumps(data,indent=1,ensure_ascii=False)+'\n').encode())
def enc(key,src):
 b=(home/src/'raw.jsonl').read_bytes()
 for x in b.splitlines():assert json.loads(x)[0] in ['mark','event','frame','wall','roster']
 packed=base64.b64encode(gzip.compress(b,mtime=0,compresslevel=9))+b'\n'
 assert len(packed)<78000
 put(key+'.jsonl.gz.b64',packed)
 return sha(b)
for f in ['lease.json','meta.json','web.jsonl']:put(f,(home/'web'/f).read_bytes())
put('pilot.json',(home/'pilot/pilot.json').read_bytes())
put('surface.json',(home/'surface/pilot.json').read_bytes())
runs={}
for key,src in [('clear-A','r2'),('edge-A','r3'),('approach-A','approach-A'),('approach-B','test-approach-B'),('approach-C','test-approach-C'),('edge-C','test-edge-C'),('clear-C','test-clear-C')]:
 m=read(src+'/native.json');assert enc(key,src)==m['hash']
 rows=[json.loads(v)for v in (home/src/'raw.jsonl').read_bytes().splitlines()]
 for field in ['mark','event']:
  assert m.pop(field+'s')==[v[1:]for v in rows if v[0]==field]
 runs[key]=m
dump('runs.json',runs)
dump('rosters.json',{k:read('test-roster-'+k+'/roster.json') for k in 'ABC'})
# Retain the first shortened timing failure and the observer that invalidated its own guard.
early='assert(feet()&&game.hold<0&&!game.queue.length)'
probe='assert(pins&&!a.busy&&!rail.mounted()&&phys.capsule.isEnabled()&&!canvas.__p0SolverRead().bypass)'
interrupts=[]
failed=(home/'test-edge-B/session.log').read_text()
assert 'error back-out Error: no 8-step grounded idle:'in failed
interrupts.append(dict(key='edge-B',driver=sha((home/'box-only.mjs').read_bytes()),hash=enc('edge-B','test-edge-B'),error=next(t for t in failed.splitlines() if t.startswith('error back-out')).split('[')[0].strip(),guard='8 consecutive grounded idle steps within 65 after the return stick release'))
for k,src,f,match in [('first','r1','driver.mjs',early),('census-in-route','matched-A','probe-first.mjs',probe)]:
 lines=(home/src/'session.log').read_text().splitlines()
 assert any(match in t for t in lines)
 interrupts.append(dict(key=k,driver=sha((home/src/f).read_bytes()),hash=enc(k,src),error=next(x for x in lines if x.startswith('error ')),guard=match))
lines=(home/'approach-B/session.log').read_text()
assert "4811ac674ed9458d7233ad483bf6dfc65a1cb37c2f37f99afac11f6af60a4053"in lines and "4b972c80a74457a3d6d01ea0dd9009a2aab235ae5c06b1e3b87b3c6ca739d4ae"in lines
assert not (home/'approach-B/raw.jsonl').exists()
interrupts.append(dict(key='candidate-dom-before-boot',driver=sha((home/'approach-B/before-pin.mjs').read_bytes()),error='candidate DOM hash differs only in the Vite script filename, checked and pinned in matched.mjs',steps=0))
dump('interrupts.json',interrupts)
