"""Reconstruct the c29dc7d delta in a fresh, private staging folder. No packaging."""
from pathlib import Path
import difflib, hashlib, json, subprocess, sys, tempfile
if not __debug__: raise RuntimeError("Use normal Python with assertions")
here=Path(__file__).resolve().parent
prior=here.parent/'m04-ecology-mirror-20261230'
if len(sys.argv)==9: prior=Path(sys.argv.pop()).resolve()
base,entry,assets,inputs,observer,css,out=map(lambda s:Path(s).resolve(),sys.argv[1:])
assert not out.exists()
H=lambda data:hashlib.sha256(data).hexdigest()
pin=lambda f:H(f.read_bytes())
before='fdea4f43f1c0d40f805cf1110b16f81f8acb92e1ec2bde99131dcaabbc06e4e3'
assert pin(prior/'bower.patch')==before
assert pin(prior/'build.py')=='198a0f8598f5db9a815e284752632bc558a56bbed14458993fbe0e9b3722694a'
assert pin(prior/'check.cjs')=='a908f3a95e0209e18680c0dfa2354b4ee1f36b46e23edbd81a4004cad2e809f5'
patch=here/'perch.patch'
assert pin(patch)=='01fec6cb0aaee40a45a1c31ffdc95d0ae354218e4573fb7536109655e3c23731'
files=['src/preview/m04-tour/'+name for name in ('tea.ts','bower-forge.json','bower-art.ts','bower.ts')]+['tools/m04-69.mjs']
original=base/'coach'
with tempfile.TemporaryDirectory(dir=out.parent) as tmp:
 private=Path(tmp)
 for k in (files[0],files[-1]):
  (private/k).parent.mkdir(parents=True,exist_ok=True)
  (private/k).write_bytes((original/k).read_bytes())
 def apply(path,reverse=False,reject=False):
  cmd=['git','apply','--no-index','--whitespace=error']+(['--reverse'] if reverse else [])
  r=subprocess.run([*cmd,'--check',path],cwd=private,capture_output=True)
  if reject: assert r.returncode;return
  assert r.returncode==0,r.stderr
  subprocess.run([*cmd,path],cwd=private,check=True)
 def pins(): return {k:pin(private/k) for k in files}
 def combined():
  text=''
  for k in files:
   exists=(original/k).exists()
   text+='diff --git a/'+k+' b/'+k+'\n'
   if not exists:text+='new file mode 100644\n'
   old=(original/k).read_text() if exists else ''
   text+=''.join(difflib.unified_diff(old.splitlines(True),(private/k).read_text().splitlines(True),'a/'+k if exists else '/dev/null','b/'+k,n=2))
  return text.encode()
 apply(prior/'bower.patch')
 assert H(combined())==before
 old=pins()
 apply(patch)
 new=pins()
 assert {k for k in files if old[k]!=new[k]}=={files[1],files[2],files[-1]}
 apply(patch,reject=True)
 apply(patch,True);assert pins()==old
 apply(patch);assert pins()==new
 merged=combined()
 (private/'bower.patch').write_bytes(merged)
 (private/'build.py').write_text((prior/'build.py').read_text().replace(before,H(merged)))
 subprocess.run([sys.executable,'-B',private/'build.py',base,entry,assets,inputs,observer,css,out],check=True)
 assert all(pin(out/'coach'/k)==new[k] for k in files)
 audit=json.loads((out/'audit.json').read_bytes())
 assert audit['patchSHA256']==H(merged)
 result=dict(parent='c29dc7d1d8ef84c679fb2dc1af0d307aa476d8b3',originalPatch=before,delta=pin(patch),composedPatch=H(merged),
             before=old,after=new,reverseExact=True,reapplyExact=True,duplicateRejected=True)
 (out/'delta.json').write_text(json.dumps(result,indent=2)+'\n')
 subprocess.run(['node',prior/'check.cjs',out,inputs,assets],check=True)
