"""Apply and reverse a single unpublished source diff in a fresh local folder. Prepare the guard only."""
from pathlib import Path
import os,sys,json,subprocess,shutil,hashlib
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
root,work,fixture,prior=map(lambda k:Path(k).resolve(),sys.argv[1:])
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
d=work/'guard'
stats=work/'census/census.json'
assert sha(stats)=='6d476a7b5b1df2d86febc275b66279664029be80b43276aaca3ed506e7cb1142'
c=json.loads(stats.read_bytes())
assert not c['candidate']and c['cohorts']['hot']['skipHeight']==11467 and c['cohorts']['hot']['skipPath']==11896
p=here/'candidate.patch'
assert sha(p)=='4b149583a81768d8052955a9b512f19f36310e61b1b101b2b77a2dd441507f8d'
assert sha(prior/'types.mjs')=='005b81dc49b1c71a38d63d0e130c874f88d64cfc251e55045853a05e718b24df'
def apply(*args):
 return subprocess.run(['git','apply','--no-index',*args,str(p)],cwd=d,capture_output=True).returncode
d.mkdir()
k='src/nature.ts'
f=d/k
f.parent.mkdir();shutil.copyfile(root/k,f)
assert sha(f)==c['original']
assert apply('--check')==apply()==0
candidate=sha(f)
assert candidate=='dfb42e14a780fdbb886bcd495eb4ce221fc80f5bea73f15b77b0b22030b37bc7'
assert apply('--check')!=0 and apply('--reverse')==0 and f.read_bytes()==(root/k).read_bytes()
assert apply()==0 and sha(f)==candidate
for path in [fixture/'bindings.ts',stats,work/'census/private.json']:shutil.copyfile(path,d/path.name)
(d/'node_modules').symlink_to(root/'node_modules',target_is_directory=True)
prefix=(fixture/'prefix').read_text()
old='define:{__WS_PRIVATE_CREEK__:'
assert prefix.count(old)==1 and 'VITE_WS_PRIVATE_K_' not in prefix
prefix=prefix.replace(old,'define:{"import.meta.env.VITE_WS_PRIVATE_K_REJECT":JSON.stringify("1"),__WS_PRIVATE_CREEK__:')
(d/'guard.mjs').write_text(prefix+'\n'+(here/'guard.mjs').read_text())
t=(prior/'types.mjs').read_text()
assert t.count('3412598b492b8588c24946b343554cb9034d1af32e7efbb8d210b91a2ce8fe4a')==1
(d/'types.mjs').write_text(t.replace('3412598b492b8588c24946b343554cb9034d1af32e7efbb8d210b91a2ce8fe4a',candidate))
subprocess.run(['node','--check',d/'guard.mjs'],check=True)
print('Isolated apply, duplicate rejection, reverse, reapply OK')
