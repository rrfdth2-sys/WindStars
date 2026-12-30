"""Use the prior isolated, read-only CPU menu adapter and the real transformed entry."""
import os,sys,shutil,json,hashlib,subprocess
from pathlib import Path
if not __debug__: raise RuntimeError("assertions required")
os.umask(0o077)
here=Path(__file__).resolve().parent
base,inputs,prior,work=[Path(t).resolve() for t in sys.argv[1:5]]
role=sys.argv[5];assert role in ['stock','candidate']
src=base/'coach' if role=='stock'else work/'tree'
root=work/role
assert not root.exists()
root.mkdir()
def pin(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def tree(root):
 d={v.relative_to(root).as_posix():v for v in root.rglob('*')if v.is_file()and 'node_modules'not in v.relative_to(root).parts}
 h=hashlib.sha256()
 for k,v in sorted(d.items()):h.update(k.encode()+b'\0'+v.read_bytes()+b'\0')
 return h.hexdigest()
assert pin(prior/'host.mjs')=='15f27fbc7f4da712603fbfbf416da4e9b110225cdf34cebf0a3bf1ca1be3333f'
assert pin(prior/'bindings.ts')=='da70377bceddcfe4fc5887456fabac050d895e3ed7959696b4a67a9c3ad630f5'
assert pin(prior/'mounted.private.ts')=='3bf9b2fea0f7726e023cb3e655aa5e2608c98f45ee6e4c8f4a18016c57158aac'
key=tree(src)
expected='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'if role=='stock'else json.loads((work/'checked.json').read_bytes())['candidate']
assert key==expected
(root/'node_modules').symlink_to(base/'coach/node_modules',target_is_directory=True)
shutil.copyfile(prior/'bindings.ts',root/'bindings.ts')
head=(prior/'host.mjs').read_text().split(' // Appended to the signed-off CPU menu adapter.')[0]
assert head.count('const run=async(')==1 and 'const log=(id,extra=' in head and 'new (await mod("world/world")).WorldCore('in head
if role=='candidate':
 head=head.replace('const run=async({mod,canvas,game','const run=async({onMessage,mod,canvas,game')
 head+='\n evidence.toasts=[];onMessage(text=>evidence.toasts.push({step:runState().steps,text}))\n'
entry=(here/'entry.mjs').read_text()+'\nwrite(out+".private.ts",body,{flag:"wx"})\n'
(root/'extract.mjs').write_text(entry)
env=dict(os.environ,NODE_ENV='production',GOMAXPROCS='1',RAYON_NUM_THREADS='1',UV_THREADPOOL_SIZE='1',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1')
subprocess.run(['node',root/'extract.mjs',src,inputs,base/'web1/runner/web',root/'mounted'],cwd=root,check=True,env=env,timeout=45)
meta=json.loads((root/'mounted').read_bytes())
assert pin(root/'mounted.private.ts')==pin(prior/'mounted.private.ts')==meta['transformed']
(root/'id.json').write_text(json.dumps(dict(phase=role,tree=key,pins=meta['pins'],mounted=meta['transformed'],scenery=meta['scenery'],field=meta['land'],flora=meta['flora'])))
body=head+(here/'controls.mjs').read_text()+(here/'walk.mjs').read_text()+'\n}\nawait withHost(null,null,run,"tour")\n'
assert 'game.warp('not in body and 'game.p.set('not in body and 'game.p.copy('not in body
(root/'host.mjs').write_text(body)
subprocess.run(['node','--check',root/'host.mjs'],check=True)
subprocess.run(['node','--v8-pool-size=1',root/'host.mjs',root],cwd=src,env=env,check=True,timeout=164)
assert tree(src)==key
