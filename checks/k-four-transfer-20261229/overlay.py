"""Build a private, hard-linked test overlay. No game scripts or original files are edited."""
from pathlib import Path
import json,os,hashlib,difflib,subprocess,sys
if not __debug__:raise RuntimeError('assertions required')
G,base,out,checks=map(lambda f:Path(f).resolve(),sys.argv[1:])
hashof=lambda b:hashlib.sha256(b).hexdigest()
orig=G/'src/style.css'; css=base/'web/assets/index-DK68jbE2.css'
assert hashof(orig.read_bytes())=='bda4e5ca25061d3bd4eb61836e372a832456a3dc7643aaf1a6e099e2bc502914'
assert hashof(css.read_bytes())=='a832c82d2eaa8364ad0a180ff58551c45503782bec0bdba83afaed13f3a8b136'
launcher=base/'play.mjs'
assert hashof(launcher.read_bytes())=='647b797d0bbc33dfe15cd4480c93fc97de7715c207150233fbe2c34b4179c749'
def inv(root):
 return [dict(name=f.relative_to(root).as_posix(),bytes=f.stat().st_size,sha256=hashof(f.read_bytes())) for f in sorted(root.rglob('*')) if f.is_file()]
def manifest(a):return hashof(json.dumps(a,ensure_ascii=False,separators=(',',':')).encode())
before=inv(base/'web')
assert len(before)==101 and manifest(before)=='c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06'
out.mkdir(mode=0o700);checks.mkdir(mode=0o700,exist_ok=True)
source=orig.read_text()
name=':has(> #m02-rail-controls:not([hidden]) > [data-m02-speed-panel]'
old=name+') #ws-full-perf'
new=(name+', > #m02-unified-yard-controls.m02-coach-panel:not([hidden]), > '
     '#m02-rail-controls:not([hidden]) [data-m02=stop-tide]) #ws-full-perf')
assert source.count(old)==4
patched=source.replace(old,new)
assert patched.replace(new,old)==source
# The station opens a standard panel before the user calls the passenger train.
# Share the hidden-button rule with that state. Leave its toolbar layout alone.
narrow=new+' > button[hidden]'
wide=narrow.replace('#m02-unified-yard-controls.m02-coach-panel:not([hidden])',
                    '#m02-unified-yard-controls:not([hidden])')
assert narrow!=wide and patched.count(narrow)==1 and not patched.count(wide)
patched=patched.replace(narrow,wide)
assert patched.replace(wide,narrow).replace(new,old)==source
delta=''.join(difflib.unified_diff(source.splitlines(True),patched.splitlines(True),fromfile='a/src/style.css',tofile='b/src/style.css',n=2))
d=checks/'coach-toast.patch'
if d.exists():assert d.read_text()==delta
else:d.write_text(delta)
test=out/'reversal';(test/'src').mkdir(parents=True)
dest=test/'src/style.css';dest.write_text(source)
compiler="""const b=require('esbuild'),fs=require('fs');
require('node:assert/strict').equal(b.version,'0.25.12');
process.stdout.write(b.transformSync(fs.readFileSync(0,'utf8'),{loader:'css',minify:true,charset:'utf8'}).code.trimEnd())"""
def compile_part(b):return subprocess.check_output(['node','-e',compiler],cwd=G,input=b)
prefix=compile_part(dest.read_bytes())
assert css.read_bytes().startswith(prefix) and len(prefix)==21092
suffix=css.read_bytes()[len(prefix):]
assert hashof(suffix)=='92bd25efc35de9f964b1fb4331b85e7e40b28375e13fdb04c5f527c08592ab0d'
for args,expected in [([],patched),(['-R'],source)]:
 subprocess.run(['git','apply','--check',*args,str(d)],cwd=test,check=True)
 subprocess.run(['git','apply',*args,str(d)],cwd=test,check=True)
 assert dest.read_text()==expected
 if args:assert compile_part(dest.read_bytes())==prefix
 else:rebuilt=compile_part(dest.read_bytes())
assert hashof(rebuilt+suffix)=='2731b0e22456b31d0a19474f7fcd7bd6598bddbaed4e976a30f72e6f43b2bcf8'
for sub in ('web','runtime'):
 for f in (base/sub).rglob('*'):
  if not f.is_file():continue
  assert not f.is_symlink()
  target=out/f.relative_to(base);target.parent.mkdir(parents=True,exist_ok=True)
  if f==css:target.write_bytes(rebuilt+suffix)
  else:os.link(f,target)
after=inv(out/'web')
diff=[(a,b) for a,b in zip(before,after) if a!=b]
assert len(diff)==1 and diff[0][0]['name']==diff[0][1]['name']=='assets/'+css.name
script=launcher.read_text();assert script.count(manifest(before))==1
script=script.replace(manifest(before),manifest(after))
script=script.replace('R8-63-127K-Four-World-Private','R8-63-127K-Four-Toast-Check')
script=script.replace('export async function openWorld({high=false,test=null}={}){','export async function openWorld({high=false,test=null}={}){\n  assert(test,"private test only");')
(out/'play.mjs').write_text(script)
for dir,record in [(base,before),(out,after)]:
 assert subprocess.check_output(['node','play.mjs','--verify'],cwd=dir,text=True).strip()=='OK 101 '+manifest(record)
summary=dict(compiler=dict(esbuild='0.25.12',prefixSha=hashof(prefix),changedSha=hashof(rebuilt),suffixSha=hashof(suffix),suffixBytes=len(suffix)),original=manifest(before),isolated=manifest(after),count=len(after),sameWeb=100,diff=diff,
 beforeStyle=hashof(source.encode()),afterStyle=hashof(patched.encode()),patch=hashof(delta.encode()),reversed=True,launcher=hashof(script.encode()),
 runtime=manifest(inv(out/'runtime')),note='local test only, separate profile, original JS unchanged')
assert summary['runtime']=='a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99'
print(json.dumps(summary))
(out/'check.json').write_text(json.dumps(summary,indent=2)+'\n')
