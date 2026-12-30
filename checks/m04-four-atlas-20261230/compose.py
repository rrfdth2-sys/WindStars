"""Generate and verify a delta to 0d26d83. Outputs stay in new private directories."""
from pathlib import Path
import os,hashlib,sys,subprocess,json,difflib
if not __debug__: raise RuntimeError('assertions required')
os.umask(0o077)
base,inputs,web,parent,source,out=map(lambda n:Path(n).resolve(),sys.argv[1:])
here=Path(__file__).resolve().parent
out.mkdir(parents=True)
sha=lambda b:hashlib.sha256(b).hexdigest()
pin=lambda f:sha(f.read_bytes())
get=lambda p:json.loads(p.read_bytes())
def files(d):
 return {q.relative_to(d).as_posix():q for q in d.rglob('*') if q.is_file() and 'node_modules' not in q.relative_to(d).parts}
def digest(mapping):
 h=hashlib.sha256()
 for k,p in sorted(mapping.items()):h.update(k.encode()+b'\0'+p.read_bytes()+b'\0')
 return h.hexdigest()
def check(mapping):
 m=json.loads(mapping[tool].read_bytes().split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])
 assert all(pin(mapping[k])==v for k,v in m['files'].items())
 return m
def copies(target,source):
 for k,p in source.items():
  d=target/k;d.parent.mkdir(parents=True,exist_ok=True)
  with d.open('xb') as f:f.write(p.read_bytes())
def apply(d,p,*args,ok=True):
 r=subprocess.run(['git','apply','--no-index','--whitespace=error',*args,p],cwd=d,capture_output=True)
 assert (r.returncode==0)==ok,r.stderr[:500]
 return r.stderr.decode()
def once(s,a,b):
 assert s.count(a)==1,a
 return s.replace(a,b)
def hashes(d):return {k:pin(v) for k,v in sorted(files(d).items())}
folder='src/preview/m04-tour/'
tea=folder+'tea.ts';ridge='src/preview/m04-d/ridge.ts';tool='tools/m04-69.mjs'
scope=[tea,ridge,tool]
modules=lambda ids:[folder+n+ext for n in ids for ext in ['.ts','-art.ts','-forge.json']]
surface=modules(['roost','bower','windward'])
new=modules(['cascade'])
patch=parent/'joined.patch'
under=source/'cascade.patch'
assert pin(patch)=='97989a01ed98b8f4a164bd3845a805cda9727b452e0a3f70890f5e6c9c1b4f90'
assert pin(under)=='476f4b6bce0fa8fa40203432733d22a83c0a9cd0420265546cc42e4ae2093406'
assert pin(parent/'checked.json')=='b2af27928062acdb310ac799de9e50f849c7ee20298056dbaed3e6d1c1492fda'
assert pin(source/'checked.json')=='80be0a086de42dd4abb461811a37eb5025a25b5ce7720e5724ed024fdc0e1161'
prev=get(parent/'checked.json');single=get(source/'checked.json')
stock=files(base);root=digest(stock)
assert root==prev['clean']['tree']==single['clean']['tree']=='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
P=out/'three';U=out/'under';F=out/'sparse'
copies(P,{k:stock[k] for k in scope})
apply(P,patch,'--check');apply(P,patch)
assert hashes(P)==prev['outputs']|{ridge:pin(stock[ridge])}
pm=stock|files(P);pd=digest(pm)
assert pd==prev['candidate']['tree']=='1067aba789e637a45d32c47c3ba5d7a1769d56b0acdff7049c43f80d3b5b7a53'
p=check(pm)
# Only use the isolated shelf as a donor. Never write over a staged tree.
copies(U,{k:stock[k] for k in scope})
apply(U,under,'--check');apply(U,under)
assert hashes(U)==single['outputs'] and digest(stock|files(U))==single['candidate']['tree']
check(stock|files(U))
conflict=apply(P,under,'--check',ok=False)
for name in [tea,tool]:assert name in conflict
assert ridge not in conflict and digest(pm)==pd
copies(F,files(P))
copies(F,{n:U/n for n in new})
(F/ridge).write_bytes((U/ridge).read_bytes())
# Only one type reference in the donor changes. All runtime source remains exact.
f=F/new[0]
f.write_text(once(f.read_text(),'typeof import("./lake").makeLake','typeof import("./windward").makeWindward'))
s=(P/tea).read_text()
s=once(s,'import {makeWindward} from "./windward"\n','import {makeWindward} from "./windward"\nimport {makeCascade} from "./cascade"\n')
s=once(s,'  const original=makeWindward(meadow,layer,visual,collection)','  const original=makeCascade(makeWindward(meadow,layer,visual,collection),layer,visual)')
(F/tea).write_text(s)
line=lambda k:'    "'+k+'": "'+pin(F/k)+'",'
before=lambda k:'    "'+k+'": "'+pin(P/k)+'",'
s=(P/tool).read_text()
s=once(s,before(ridge),line(ridge))
s=once(s,before(tea),'\n'.join(map(line,[*new,tea])))
(F/tool).write_text(s)
fm=stock|files(F);fd=digest(fm);fcheck=check(fm)
assert len(p['files'])==96 and len(fcheck['files'])==99
assert fcheck==p|dict(files=p['files']|{k:pin(F/k) for k in [ridge,tea,*new]})
assert [len(stock),len(pm),len(fm)]==[861,870,873]
assert all(pin(F/k)==pin(P/k) for k in surface)
assert all(pin(F/k)==pin(U/k) for k in [ridge,*new[1:]])
def diff(k):
 a=(P/k).read_text().splitlines(True) if (P/k).exists() else []
 b=(F/k).read_text().splitlines(True)
 return 'diff --git a/'+k+' b/'+k+'\n'+('' if a else 'new file mode 100644\n')+''.join(difflib.unified_diff(a,b,fromfile='a/'+k if a else '/dev/null',tofile='b/'+k,n=2))
delta=out/'fourth.patch'
delta.write_text(''.join(map(diff,new+scope)))
if (here/'fourth.patch').exists():assert delta.read_bytes()==(here/'fourth.patch').read_bytes()
# Round-trip the exact delta, then unwind the already published parent.
beforeF=hashes(F)
apply(F,delta,'-R','--check');apply(F,delta,'-R')
assert digest(stock|files(F))==pd and hashes(F)==hashes(P)
apply(F,patch,'-R','--check');apply(F,patch,'-R')
assert digest(stock|files(F))==root and set(files(F))==set(scope)
apply(F,delta,'--check',ok=False)
apply(F,patch);apply(F,delta,'--check');apply(F,delta)
apply(F,delta,'--check',ok=False)
assert hashes(F)==beforeF and digest(fm)==fd
checked={}
for name,mapping in [('triple',pm),('candidate',fm)]:
 d=out/name
 for k,pth in mapping.items():
  q=d/k;q.parent.mkdir(parents=True,exist_ok=True);os.link(pth,q)
 mods=d/'node_modules';mods.mkdir()
 for q in (base/'node_modules').iterdir():
  if not q.name.startswith('.'):(mods/q.name).symlink_to(q,target_is_directory=q.is_dir())
 report=out/(name+'.json')
 subprocess.run(['node',parent/'entry.mjs',d,inputs,web,report],check=True,timeout=55,env=dict(os.environ,GOMAXPROCS='1'))
 cmd=['node','node_modules/typescript/bin/tsc','--noEmit','--target','ES2022','--module','ESNext','--moduleResolution','Bundler','--strict','--skipLibCheck','--resolveJsonModule','src/vite-env.d.ts',tea,ridge]
 subprocess.run(cmd,cwd=d,check=True,timeout=75)
 checked[name]=dict(get(report),tree=digest(files(d)),files=len(mapping),tsc=0)
assert checked['triple']==prev['candidate'] and checked['candidate']['tree']==fd
for k in ['main','transformed','compiled','hooks','scenery','licence','land','flora']:
 assert checked['triple'][k]==checked['candidate'][k]==single['candidate'][k]
assert digest(stock)==root and digest(pm)==pd and digest(fm)==fd
receipt=dict(parent='0d26d83de70310542ef9a4c152cb5dd303017bb2',donor='d5b99cace724539bbe1f9451c22c676541c0974f',source=root,
 parentPatch=pin(patch),donorPatch=pin(under),patch=pin(delta),donorTree=single['candidate']['tree'],rawCheck=conflict.splitlines(),
 sameSurface=surface,sameDonor=[ridge,*new[1:]],onlyType=new[0],changed=scope,added=new,outputs=beforeF,
 donorFiles=hashes(U),duplicateRejected=True,rejectedOnClean=True,reverseToTriple=True,reverseToStock=True,reapplyExact=True,**checked)
(out/'checked.json').write_text(json.dumps(receipt,indent=1)+'\n')
print('Delta',pin(delta),'three',pd,'four',fd,flush=True)
print('Files 870 -> 873, pins 96 -> 99. Strict TypeScript and both reversals OK.')
