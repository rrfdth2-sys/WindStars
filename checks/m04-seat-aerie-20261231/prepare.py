"""Prepare one reversible overlay against the sealed 454818c offline seat tree.
Usage: python3 -B prepare.py KIT FORGE_INPUT ARCHIVED_PATCH EMPTY_OUTPUT
KIT is the pristine extracted 454818c offline archive. Nothing is written in KIT.
"""
from pathlib import Path
import hashlib,difflib,json,subprocess,sys,os,shutil,zipfile
if not __debug__: raise SystemExit("assertions required")
os.umask(0o077)
kit,forge,upstream,dest=[Path(x).resolve() for x in sys.argv[1:5]]
here=Path(__file__).resolve().parent
author=sys.argv[5:]==['--author']
sha=lambda x:hashlib.sha256(x).hexdigest()
pin=lambda x:sha(x.read_bytes())
assert not dest.exists() and not dest.is_relative_to(kit)
assert pin(kit/'bundle.json')=='9f52f0d2337e5ae5964b4e8d75533c1f8a7f1e8c351f82379d77c3d1c1132d9a'
bundle=json.loads((kit/'bundle.json').read_bytes())
assert pin(kit/'rebuild.py')==bundle['files']['rebuild.py']
subprocess.run([sys.executable,'-B',kit/'rebuild.py','--verify'],check=True)
assert pin(forge)=='7b247da420d91a95b56dc74151ee140e444751ae67d6d6cc01bfc23c25ba3b18'
assert pin(upstream)=='eef23e3b8dab64aff7bb601c78894736bb4abad94f4821bf3c9da4af9073e072'
assert pin(kit/'tools/build128.py')=='6e7d609d5973b0c2f2be51ea4a70f2582a4aaf4d53795c57ae3696d3276de224'
def inventory(p):
 return {f.relative_to(p).as_posix():f for f in p.rglob('*') if f.is_file()and 'node_modules'not in f.relative_to(p).parts}
def stamp(mapping):
 h=hashlib.sha256()
 for name,file in sorted(mapping.items()):h.update(name.encode()+b'\0'+file.read_bytes()+b'\0')
 return h.hexdigest()
root=kit/'seat/coach'
source=inventory(root)
base=stamp(source)
assert base=='3a2fafd34ad403a461a095772144d1142f2a98225306765c323f5598e2dbc024' and len(source)==870
prefix='src/preview/m04-tour/'
code,art,plan=[prefix+'aerie'+k for k in ['.ts','-art.ts','-forge.json']]
tea=prefix+'tea.ts'; config='tools/m04-69.mjs'
files={}
for block in upstream.read_text().split('diff --git ')[1:]:
 path=block.splitlines()[0].split(' b/')[1]
 if 'new file mode 'not in block:continue
 files[path]=''.join(s[1:]+'\n' for s in block.splitlines() if s.startswith('+')and not s.startswith('+++')).encode()
assert set(files)=={code,art,plan} and not set(files)&source.keys()
upHashes={k:sha(v)for k,v in files.items()}
assert upHashes[code]=='6c58d364891c6dfbe4e0c14244ada97e53184d803f8a576402b0bc7db2ffa325'
with zipfile.ZipFile(forge) as z:
 for line in z.read('SHA256SUMS').decode().splitlines():
  digest,name=line.split('  ')
  assert sha(z.read(name))==digest
 assert all(z.read('source/'+Path(k).name)==files[k]for k in (plan,art))
 assert z.read('source/art.ts')==source['src/preview/m04-d/art.ts'].read_bytes()
 ref=json.loads(z.read('source/ref.json'))
 assert ref['patchSHA256']==pin(upstream) and ref['evidenceBlob']=='c5ef4e4549b0b33d8c75c5f9599259dd99e57dd4'
 geom=sha(z.read('source/geometry.bin'))
 assert geom=='929902de442a8b2cf077176c1ebe6188e49c36e2ab20321415c8f4eea5dad560'
# Type-only widening so the three existing journal legs remain in the snapshot.
def once(s,x,y):
 assert s.count(x)==1,x
 return s.replace(x,y)
files[code]=once(files[code],b'prior:ReturnType<Base>',b'prior:ReturnType<typeof import("./cascade").makeCascade>')
seed={k:source[k].read_bytes()for k in (tea,config)}
s=seed[tea].decode();v='import {makeCascade} from "./cascade"'
s=once(s,v,v+'\nimport {makeAerie} from "./aerie"')
chain='makeCascade(makeWindward(forest,layer,visual,collection),layer,visual)'
files[tea]=once(s,'const original='+chain,'const original=makeAerie('+chain+',layer,toast,visual)').encode()
def emit(k,v):return '    "'+k+'": "'+sha(v)+'",'
s=seed[config].decode()
files[config]=once(s,emit(tea,seed[tea]),'\n'.join(emit(k,files[k]) for k in (art,plan,code,tea))).encode()
def proof(src):return json.loads(src.split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])
before=proof(seed[config]);now=proof(files[config])
assert now=={**before,'files':{**before['files'],**{k:sha(files[k])for k in (tea,art,plan,code)}}}
assert [len(d['files'])for d in (before,now)]==[96,99]
buf=''
for k,v in sorted(files.items()):
 buf+=f'diff --git a/{k} b/{k}\n'
 if k not in seed:buf+='new file mode 100644\n'
 buf+=''.join(difflib.unified_diff(seed.get(k,b'').decode().splitlines(True),v.decode().splitlines(True),'a/'+k if k in seed else '/dev/null','b/'+k,n=2))
patch=here/'seat-aerie.patch'
if author:
 with patch.open('x')as f:f.write(buf)
assert patch.read_bytes()==buf.encode()
dest.mkdir();game=dest/'aerie';game.mkdir();tree=game/'coach';tree.mkdir()
def link(a,b):
 b.parent.mkdir(exist_ok=True,parents=True)
 if os.stat(a).st_dev==os.stat(b.parent).st_dev:os.link(a,b)
 else:shutil.copyfile(a,b)
for k,p in source.items():
 to=tree/k;to.parent.mkdir(exist_ok=True,parents=True)
 if k in seed:shutil.copyfile(p,to)
 else:link(p,to)
link(kit/'seat/flags.json',game/'flags.json')
def apply(*args,ok=True):
 p=subprocess.run(['git','apply','--whitespace=error','--no-index',*args,patch],cwd=tree,capture_output=True)
 assert (p.returncode==0)==ok,(args,p.stderr)
apply('--check');apply()
candidate=inventory(tree)
assert len(candidate)==873 and all(candidate[k].read_bytes()==v for k,v in files.items())
assert all(pin(candidate[k])==h for k,h in now['files'].items())
new=stamp(candidate)
apply('--check',ok=False);apply('-R','--check');apply('-R')
assert stamp(inventory(tree))==base and len(inventory(tree))==870
apply();assert stamp(inventory(tree))==new and stamp(inventory(root))==base
def subset(head):
 d={k:p for k,p in source.items()if k.startswith(head)}
 assert len(d)>0 and stamp(d)==stamp({k:p for k,p in candidate.items()if k.startswith(head)})
 return [len(d),stamp(d)]
domains={k:subset(k)for k in ['src/cartography/','src/world/','src/preview/m04-d/','src/preview/m04-tour/windward','src/preview/m04-tour/roost','src/preview/m04-tour/cascade','src/core/','src/map.ts','src/main.ts','src/physics','src/perf-travel.ts','src/nature.ts','src/eco.ts']}
report=dict(release='454818caa96824c0c59aec3b028368fb83e77920',base=base,overlay=new,counts=[870,873],pins=[96,99],kitSeal=pin(kit/'bundle.json'),
 members=len(bundle['files']),upstream=ref['patchCommit'],drawing=ref['drawingCommit'],forge=pin(forge),upstreamPatch=pin(upstream),original=upHashes,patch=pin(patch),
 mesh=geom,reversed=base,reapplied=new,rejectedDuplicate=True,case='Type annotation only in aerie.ts. Original executable logic and assets retained.',
 touched={k:[sha(seed[k])if k in seed else None,sha(v)]for k,v in files.items()},unchanged=domains)
(dest/'integration.json').write_text(json.dumps(report,indent=1,sort_keys=True)+'\n')
print('prepared',new,report['pins'],flush=True)
# Node resolves dependencies relative to the disposable tree. Avoid writing to the kit.
modules=dest/'node_modules'
for k,d in bundle['files'].items():
 if not k.startswith('node_modules/'):continue
 p=dest/k
 if k in bundle['executables']:
  p.parent.mkdir(exist_ok=True,parents=True);shutil.copyfile(kit/k,p);p.chmod(0o700)
 else:link(kit/k,p)
(tree/'node_modules').symlink_to(modules,target_is_directory=True)
assets=json.loads((kit/'expected/assets.json').read_bytes());assert len(assets)==70
for a in assets:
 k=a['name'];assert pin(kit/'webA/runner/web'/k)==a['sha256']
 link(kit/'webA/runner/web'/k,dest/'public'/k)
