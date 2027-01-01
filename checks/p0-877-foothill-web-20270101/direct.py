"""Local-only P1 launcher binding on the exact rebuilt Web. No distribution archive."""
import sys,re,os,hashlib,json,subprocess
from pathlib import Path
if not __debug__:raise SystemExit('assertions required')
os.umask(0o077)
old,rebuilt,out,browser=[Path(x).resolve()for x in sys.argv[1:]]
here=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def read(k):return json.loads((here/k).read_bytes())
def inventory(path):return {f.relative_to(path).as_posix():f for f in path.rglob('*')if f.is_file()and not f.is_symlink()}
a=read('old-launcher.json');q=read('rebuilt.json')
assert not out.exists() and q['stockWeb']==a['web'] and q['stock']==a['source']
assert sha(browser.read_bytes())==a['chromium']
def verify(p,h):
 r=subprocess.check_output(['node','play.mjs','--verify'],cwd=p).decode().strip()
 assert r=='OK 101 '+h
verify(old,a['web']);verify(rebuilt,q['candidateWeb'])
out.mkdir(mode=0o700)
raw=(old/'play.mjs').read_text()
assert sha(raw.encode())==a['launcher']
fp=re.search("const fingerprint='([0-9a-f]{64})';",raw)[1]
assert raw.count(q['stockWeb'])==raw.count(fp)==raw.count(a['profile'])==1
assert sha(raw.replace(fp,'0'*64).encode())==fp
label='R8-63-127K-Foothill-Touch-20270101'
body=raw.replace(fp,'0'*64).replace(a['web'],q['candidateWeb']).replace(a['profile'],label)
assert body.count('0'*64)==1
stamp=sha(body.encode())
completed=body.replace('0'*64,stamp)
assert completed.replace(stamp,fp).replace(label,a['profile']).replace(q['candidateWeb'],a['web'])==raw
with (out/'play.mjs').open('x')as f:f.write(completed)
for k in ('Play-High.cmd','desktop-save.mjs'):
 assert sha((old/k).read_bytes())==a['cmd' if k.endswith('.cmd')else 'port']
 os.link(old/k,out/k)
for folder in ['web','runtime']:
 for name,source in inventory(rebuilt/folder).items():
  target=out/folder/name
  target.parent.mkdir(exist_ok=True,parents=True)
  os.link(source,target)
assert len(inventory(out))==121 and len(inventory(out/'web'))==101
verify(out,q['candidateWeb']);verify(old,a['web'])
assert sha((out/'web'/q['testIndex']).read_bytes())==q['testIndexSHA']
assert sha((out/'web'/a['css']).read_bytes())==q['css']
summary={**a,'launcher':sha(completed.encode()),'profile':label,'web':q['candidateWeb'],'source':q['candidate'],'index':q['testIndex'],'indexSHA':q['testIndexSHA'],'fingerprint':stamp,'restoredLauncher':sha(raw.encode()),'hero':sha((out/'web/liora.glb').read_bytes())}
with (here/'launch.json').open('x')as f:json.dump(summary,f,indent=1);f.write('\n')
print('verified',summary['web'],summary['launcher'],summary['hero'])
