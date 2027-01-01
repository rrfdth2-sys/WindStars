"""Verify the two unchanged private inputs in memory and emit a CSS-only revertible patch."""
from pathlib import Path
import hashlib,io,json,sys,subprocess,zipfile,difflib,tempfile,os
if not __debug__:raise SystemExit('enable assertions')
here=Path(__file__).resolve().parent
dry,delta,runtime,proof,chromium,row=[Path(q).resolve() for q in sys.argv[1:]]
def sha(b):return hashlib.sha256(b).hexdigest()
def h(p):
 with p.open('rb')as f:return hashlib.file_digest(f,'sha256').hexdigest()
def inventory(data):
 m=hashlib.sha256()
 for k in sorted(data):m.update(k.encode()+b'\0'+data[k]+b'\0')
 return m.hexdigest()
def emit(name,b):
 p=here/name
 if p.exists():assert p.read_bytes()==b
 else:
  with p.open('xb')as f:f.write(b)
id=json.loads((here/'identity.json').read_bytes())
assert h(here/'identity.json')=='7403ad156a19094808ae580b6be4873b33cfd878275cc71f3c423366711a7eb9'
assert h(dry)==id['app']['archive'] and h(delta)==id['p1']and h(chromium)==id['binary']
assert h(proof/'preview.patch')=='2d7f789049a30340bd2286cf82bb060e66d40bd9952e8a9b8087acf823f7dab7'
with zipfile.ZipFile(dry)as z,zipfile.ZipFile(delta)as p:
 root,={k.split('/')[0]for k in z.namelist()}
 rd=lambda k:z.read(root+'/'+k)
 with zipfile.ZipFile(io.BytesIO(rd('Recovery/DryBank-Inputs.zip')))as s:
  sources={n[16:]:s.read(n)for n in s.namelist()if n.startswith('candidate/coach/')}
 assert len(sources)==876 and inventory(sources)==id['stock']
 assert all(sha(sources['src/'+k])==d for k,d in id['sameModules'].items())
 names=[k[len(root)+1:]for k in z.namelist()if k.startswith((root+'/web/',root+'/runtime/'))or k in(root+'/play.mjs',root+'/Play-High.cmd')]
 assert len(names)==120 and all((runtime/n).read_bytes()==rd(n)for n in names)
 for name,d in id['app']['add'].items():
  assert h(runtime/name)==d and (runtime/name).read_bytes()==p.read('WindStars-DryBank-Desktop-P1-Delta-20270101/Add/'+name)
 assert {n.relative_to(runtime).as_posix() for n in runtime.rglob('*')if n.is_file()}==set(names)|set(id['app']['add'])
 for n,want in id['app']['verify'].items():
  assert subprocess.check_output(['node',n,'--verify'],cwd=runtime,text=True).strip()==want
style='src/style.css';manage='src/core/manage.ts'
base=sources[style]
assert sha(base)=='a0ba893087c92cc81b0012ecba7df693f06d5efa265c184744ac60489a2c0c9f'and base.endswith(b'\n')
with tempfile.TemporaryDirectory()as d:
 d=Path(d);(d/'src/core').mkdir(parents=True)
 def apply(b,reverse=False):
  subprocess.run(['git','apply','--no-index','--whitespace=error']+(['--reverse']if reverse else[])+['-'],cwd=d,input=b,check=True)
 (d/manage).write_bytes(sources[manage]);apply((proof/'preview.patch').read_bytes())
 sources[manage]=(d/manage).read_bytes()
 assert inventory(sources)==id['desktop']
 assert h(row/'shaft-row.patch')=='8cbdef30ec6fa2609337da0b26ceb93f80571700d677d0901334835d7c399f37'
 assert h(row/'shaft-row.css')=='3004d13de2f197795dd28b15af6623b1e1010b1e9a37b2c35e0e17b8ad285cb4'
 prior=(row/'shaft-row.patch').read_bytes()
 (d/style).write_bytes(base);apply(prior)
 old=(d/style).read_bytes()
 before=inventory({**sources,style:old})
 assert old==base+b'\n'+(row/'shaft-row.css').read_bytes()
 assert before=='4fed16d6270ef7ef2bf57afd424a7a57af19593b5a5a9fc4da01ce36809de5a4'
 step=(here/'berth-label.css').read_bytes()
 assert step.count(b'{')==step.count(b'}')==step.count(b';')==1
 assert not any(k in step for k in (b'@import',b'url(',b'pointer-events',b'display:',b'!important',b'overflow:',b'font-size:'))
 assert b'min-width: calc(6em + 22px);' in step
 result=old+b'\n'+step
 css=result[len(base)+1:]
 emit('p1-driving.css',css)
 def make(v,n):
  p=''.join(difflib.unified_diff(v.decode().splitlines(True),result.decode().splitlines(True),'a/'+style,'b/'+style,n=3)).encode()
  emit(n,p);return p
 increment=make(old,'berth-label.patch')
 patch=make(base,'p1-driving.patch')
 apply(increment);assert (d/style).read_bytes()==result
 apply(increment,True);assert (d/style).read_bytes()==old
 apply(prior,True);assert (d/style).read_bytes()==base
 apply(patch);assert (d/style).read_bytes()==result
 candidate={**sources,style:result}
 assert [n for n in sources if candidate[n]!=sources[n]]==[style]
 apply(patch,True)
 assert (d/style).read_bytes()==base and inventory({**candidate,style:(d/style).read_bytes()})==id['desktop']
 print(json.dumps(dict(before=id['desktop'],row=before,after=inventory(candidate),unchanged=875,onlyChanged=style,sourceFiles=len(candidate),priorCSS=sha(base),rowCSS=sha(old),nextCSS=sha(result),append=sha(css),patch=sha(patch),label=sha(step),increment=sha(increment),reverse=True,bothPaths=True,stock=120,p1Add=4,priorWeb=id['app']['web'],priorProofPatch=h(proof/'preview.patch')),indent=1))
