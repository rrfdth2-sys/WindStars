"""Check, apply, reverse and reapply the independent overlay in a fresh scratch path.
python3 prepare.py /path/to/private/mobile/coach /empty/job [--author]
--author reads only three new files from job/new. For replay, omit this flag.
"""
from pathlib import Path
import sys,hashlib,json,difflib,subprocess,os,shutil
if not __debug__: raise RuntimeError("assertions required")
os.umask(0o077)
root,work=[Path(p).resolve() for p in sys.argv[1:3]]
author=sys.argv[3:]==['--author']
here=Path(__file__).resolve().parent
patch=here/'aerie.patch'
def digest(data):return hashlib.sha256(data).hexdigest()
def tree(paths):
 h=hashlib.sha256()
 for k,v in sorted(paths.items()):h.update(k.encode()+b'\0'+v.read_bytes()+b'\0')
 return h.hexdigest()
def find(folder):return {p.relative_to(folder).as_posix():p for p in folder.rglob('*') if p.is_file() and 'node_modules'not in p.relative_to(folder).parts}
files=find(root)
before=tree(files)
assert before=='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49' and len(files)==861
prefix='src/preview/m04-tour/'
tea=prefix+'tea.ts'
proof='tools/m04-69.mjs'
new=[prefix+'aerie'+q for q in ['.ts','-art.ts','-forge.json']]
assert not set(new)&files.keys()
seed={k:files[k].read_bytes()for k in (tea,proof)}
if author:
 d={k:(work/'new'/Path(k).name).read_bytes() for k in new}
 a=seed[tea].decode()
 b='import {makeLake} from "./lake"'
 c='makeLake(six(layer,view,d,toast),layer,toast,visual)'
 assert a.count(b)==a.count(c)==1
 d[tea]=a.replace(b,b+'\nimport {makeAerie} from "./aerie"').replace(c,'makeAerie('+c+',layer,toast,visual)').encode()
 def pin(k,v):return '    "'+k+'": "'+digest(v)+'",'
 a=seed[proof].decode()
 b=pin(tea,seed[tea])
 assert a.count(b)==1
 d[proof]=a.replace(b,'\n'.join(pin(k,d[k]) for k in [*new,tea])).encode()
 with patch.open('x',encoding='utf-8')as out:
  for k in sorted(d):
   out.write(f'diff --git a/{k} b/{k}\n')
   if k not in seed:out.write('new file mode 100644\n')
   assert d[k].endswith(b'\n')
   out.writelines(difflib.unified_diff(seed.get(k,b'').decode().splitlines(True),d[k].decode().splitlines(True),
                                      'a/'+k if k in seed else '/dev/null','b/'+k,n=2))
work.mkdir(parents=True,exist_ok=True)
sparse=work/'sparse'
sparse.mkdir()
for k,b in seed.items():
 (sparse/k).parent.mkdir(parents=True,exist_ok=True);(sparse/k).write_bytes(b)
def apply(*args,ok=True):
 res=subprocess.run(['git','apply','--no-index','--whitespace=error',*args,str(patch)],cwd=sparse,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
 assert (res.returncode==0)==ok,(args,res.stderr)
def read():return {k:v.read_bytes()for k,v in find(sparse).items()}
apply('--check');apply()
changed=read()
assert set(changed)=={tea,proof,*new}
if author:assert changed==d
apply('--check',ok=False);apply('-R','--check');apply('-R')
assert read()==seed
rolled=tree({**files,**find(sparse)})
assert rolled==before
apply();assert read()==changed
treepath=work/'tree';treepath.mkdir()
for k,v in {**files,**find(sparse)}.items():
 dst=treepath/k;dst.parent.mkdir(parents=True,exist_ok=True)
 if k in changed:shutil.copyfile(v,dst)
 else:os.link(v,dst)
(treepath/'node_modules').symlink_to(root/'node_modules',target_is_directory=True)
active=find(treepath)
assert len(active)==len(files)+3
def pins(b):return json.loads(b.decode().split('const proof=')[1].split('\nfunction attachRidge')[0])
base=pins(seed[proof]);actual=pins(changed[proof])
assert actual=={**base,'files':{**base['files'],**{k:digest(changed[k])for k in [tea,*new]}}}
assert all(digest(active[k].read_bytes())==h for k,h in actual['files'].items())
assert tree(find(root))==before
receipt=dict(base=before,baseFiles=len(files),candidate=tree(active),candidateFiles=len(active),reverse=rolled,
 patchSHA256=digest(patch.read_bytes()),forward=True,rejectedDuplicate=True,reverseBytes=True,reapplied=True,
 pins=[len(p['files'])for p in [base,actual]],sameFlags=True,sameMain=digest(active['src/main.ts'].read_bytes()),
 changed={k:dict(old=digest(seed[k])if k in seed else None,new=digest(b))for k,b in changed.items()})
with (work/'checked.json').open('x')as w:w.write(json.dumps(receipt,indent=1,sort_keys=True)+'\n')
print('prepared',receipt['candidate'],receipt['pins'])
