"""Independently apply the published patch to a sparse copy. Run no browser, bundler output or signing tools."""
from pathlib import Path
import os,json,hashlib,sys,subprocess
if not __debug__:raise RuntimeError("assertions required")
os.umask(0o077)
here=Path(__file__).resolve().parent
base,inputs,runner,out=map(lambda s:Path(s).resolve(),sys.argv[1:])
assert not out.exists() and not out.is_relative_to(base)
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
assert pin(here/'compose.json')=='9b7506cffd4787ff1067a0ef8039332855a346bf65f490c8fdaa13f2afa4a68d'
spec=get(here/'compose.json');patch=here/'journals.patch'
assert pin(patch)==spec['patch']=='4afb206555ff192539e406b44df3dee19e3807a0c8db4194d4d1deec2ab14cce'
assert pin(here/'entry.mjs')=='b58da51aa6416a181e4da8ffe04bd7987c008c241ff0f6bb7092bbab4b988c7e'
assert pin(runner/'play.mjs')=='3aa44ab34fba8fc0d44f95d50dcc6ea535e4b50d3ebc7bfa0a2ce26279bd428a'
manifest=subprocess.check_output(['node','play.mjs','--verify'],cwd=runner,text=True).strip()
assert manifest=='OK 101 9c8b28240bb5d6fd607b879f7bce1aa63c57dcf2f8ad8165c42999d607e255ff'
stock=files(base)
assert digest(stock)==spec['stock'] and len(stock)==861
pristine=check(stock)
F=out/'sparse'
copies(F,{k:stock[k]for k in scope})
apply(F,patch,'--check');apply(F,patch)
assert hashes(F)==spec['outputs']
apply(F,patch,'--check',ok=False)
combined=digest(stock|files(F))
assert combined==spec['candidate']
apply(F,patch,'-R','--check');apply(F,patch,'-R')
assert set(files(F))==set(scope) and digest(stock|files(F))==spec['stock']
apply(F,patch,'--check');apply(F,patch)
assert hashes(F)==spec['outputs'] and digest(stock|files(F))==combined
proof=check(stock|files(F))
assert proof==pristine|{'files':pristine['files']|{k:pin(p)for k,p in files(F).items()if k!=tool}}
assert [len(pristine['files']),len(proof['files'])]==[87,96]
versions={}
for name,mapping in [('stock',stock),('candidate',stock|files(F))]:
 d=out/name
 for k,p in mapping.items():
  dst=d/k;dst.parent.mkdir(parents=True,exist_ok=True);os.link(p,dst)
 mods=d/'node_modules';mods.mkdir()
 for child in (base/'node_modules').iterdir():
  if not child.name.startswith('.'):(mods/child.name).symlink_to(child,target_is_directory=child.is_dir())
 assert digest(files(d))==spec[name]
 report=out/(name+'.json')
 subprocess.run(['node',here/'entry.mjs',d,inputs,runner/'web',report],check=True,timeout=50,env=dict(os.environ,GOMAXPROCS='1'))
 subprocess.run(['node','node_modules/typescript/bin/tsc','--noEmit','--target','ES2022','--module','ESNext','--moduleResolution','Bundler','--strict','--skipLibCheck','--resolveJsonModule','src/vite-env.d.ts',tea,ridge],cwd=d,check=True,timeout=70)
 versions[name]=dict(get(report),tree=digest(files(d)),files=len(mapping),tsc=0)
 assert versions[name]['tree']==spec[name]
old,new=versions.values()
for k in ('main','transformed','compiled','hooks','scenery','licence','land','flora','typescript','plugin'):
 assert old[k]==new[k]
assert [old['pins'],new['pins']]==[87,96] and [old['files'],new['files']]==[861,870]
assert new['transformed']=='3bf9b2fea0f7726e023cb3e655aa5e2608c98f45ee6e4c8f4a18016c57158aac'
subprocess.run(['node',here/'size.cjs',base,runner/'web/assets/index-hryKSARD.js',out],timeout=45,check=True,env=dict(os.environ,GOMAXPROCS='1'))
size=get(out/'link.json')
assert len(size['sources'])==9 and size['reverseSame']
assert all(k in spec['outputs'] for k in size['sources'])
assert digest(stock)==spec['stock'] and digest(files(out/'candidate'))==spec['candidate']
unchanged={k:pin(stock[k])for k in sorted(stock) if k.startswith(folder) and k!=tea}
assert all(pin(out/'candidate'/k)==h for k,h in unchanged.items())
tot=size['addedBytes']+size['ridgeBytes']
assert 0<tot<36921
receipt=dict(patch=pin(patch),stockLauncher=manifest,reverseExact=True,reapplyExact=True,duplicateRejected=True,
 originalTourFiles=unchanged,originalByteIdentical=len(stock)-3,stockPins=len(pristine['files']),flags=len(proof['flags']),
 staticOnly=size,incrementBytes=tot,**versions)
(out/'checked.json').write_text(json.dumps(receipt,indent=1)+'\n')
print('PASS stock/candidate entry and reversals, static estimate',tot)
