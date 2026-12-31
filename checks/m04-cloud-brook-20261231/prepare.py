"""Prepare one reversible overlay against the verified f381069 Cloud Ring tree.
Usage: python3 -B prepare.py KIT CLOUD STAG_SOURCE STAG_FORGE ARCHIVED_PATCH EMPTY_OUTPUT
KIT is the pristine extracted 454818c offline archive. Nothing is written in KIT.
"""
from pathlib import Path
import hashlib,difflib,json,subprocess,sys,os,shutil,zipfile
if not __debug__: raise SystemExit("assertions required")
os.umask(0o077)
kit,cloud,forge,pack,upstream,dest=[Path(x).resolve() for x in sys.argv[1:7]]
here=Path(__file__).resolve().parent
author=sys.argv[7:]==['--author']
sha=lambda x:hashlib.sha256(x).hexdigest()
pin=lambda x:sha(x.read_bytes())
assert not dest.exists() and not dest.is_relative_to(kit)and not dest.is_relative_to(cloud)
assert pin(kit/'bundle.json')=='9f52f0d2337e5ae5964b4e8d75533c1f8a7f1e8c351f82379d77c3d1c1132d9a'
bundle=json.loads((kit/'bundle.json').read_bytes())
assert pin(kit/'rebuild.py')==bundle['files']['rebuild.py']
subprocess.run([sys.executable,'-B',kit/'rebuild.py','--verify'],check=True)
assert pin(forge)=='e4e5063124ea2a2a92024b1cf61217c1dffc9f45230ee1a6cbebe64fbdac46fa'
assert pin(upstream)=='face1abb76ab09c75ac08551fb68a626868f015c8fb785ab2d3807fc02a579b0'
assert pin(kit/'tools/build128.py')=='6e7d609d5973b0c2f2be51ea4a70f2582a4aaf4d53795c57ae3696d3276de224'
def inventory(p):
 return {f.relative_to(p).as_posix():f for f in p.rglob('*') if f.is_file()and 'node_modules'not in f.relative_to(p).parts}
def stamp(mapping):
 h=hashlib.sha256()
 for name,file in sorted(mapping.items()):h.update(name.encode()+b'\0'+file.read_bytes()+b'\0')
 return h.hexdigest()
assert pin(pack)=='8b88b8b3e4eade292a8439c649e9a03b928aad966ebb1853b8d0610bd9a5b44e'
with zipfile.ZipFile(pack)as bundleForge:
 assert len(bundleForge.namelist())==26 and not bundleForge.testzip()
 for line in bundleForge.read('SHA256SUMS').decode().splitlines():
  digest,name=line.split('  ');assert sha(bundleForge.read(name))==digest
 assert bundleForge.read('inputs/WindStars-Stag-Source.zip')==forge.read_bytes()
assert pin(cloud/'flags.json')==pin(kit/'seat/flags.json')
root=cloud/'coach'
source=inventory(root)
base=stamp(source)
assert base=='902e587e3fdfc8a4634d057416172047e6e58839bb5813b293103299413f971d' and len(source)==873
prefix='src/preview/m04-tour/'
code,art,plan=[prefix+'brook'+k for k in ['.ts','-art.ts','-forge.json']]
tea=prefix+'tea.ts'; config='tools/m04-69.mjs'
files={}
for block in upstream.read_text().split('diff --git ')[1:]:
 path=block.splitlines()[0].split(' b/')[1]
 if 'new file mode 'not in block:continue
 files[path]=''.join(s[1:]+'\n' for s in block.splitlines() if s.startswith('+')and not s.startswith('+++')).encode()
assert set(files)=={code,art,plan} and not set(files)&source.keys()
upHashes={k:sha(v)for k,v in files.items()}
assert upHashes[code]=='f390013fc6406464291e2491c13ffec8a104f11c41c91149940e6edfa9b8a66b'
with zipfile.ZipFile(forge) as z:
 for line in z.read('SHA256SUMS').decode().splitlines():
  digest,name=line.split('  ')
  assert sha(z.read(name))==digest
 assert all(z.read('source/'+Path(k).name)==files[k]for k in (plan,art))
 assert z.read('source/art.ts')==source['src/preview/m04-d/art.ts'].read_bytes()
 ref=json.loads(z.read('source/ref.json'))
 assert ref['patch']==pin(upstream) and ref['evidenceBlob']=='1eab46744fcb18edae5c3cf16b959cbf1edc8540'
 geom=sha(z.read('source/geometry.bin'))
 assert geom=='d6bd1370f252906a15091ad7f740bbcccba6505f77d9c8988a6ddbb5fb6449cb'
# Type-only widening so all existing journal legs remain in the snapshot.
def once(s,x,y):
 assert s.count(x)==1,x
 return s.replace(x,y)
files[code]=once(files[code],b'prior:ReturnType<Former>',b'prior:ReturnType<typeof import("./aerie").makeAerie>')
seed={k:source[k].read_bytes()for k in (tea,config)}
s=seed[tea].decode();v='import {makeAerie} from "./aerie"'
s=once(s,v,v+'\nimport {makeBrook} from "./brook"')
chain='makeAerie(makeCascade(makeWindward(forest,layer,visual,collection),layer,visual),layer,toast,visual)'
files[tea]=once(s,'const original='+chain,'const original=makeBrook('+chain+',layer,toast,visual)').encode()
def emit(k,v):return '    "'+k+'": "'+sha(v)+'",'
s=seed[config].decode()
files[config]=once(s,emit(tea,seed[tea]),'\n'.join(emit(k,files[k]) for k in (art,plan,code,tea))).encode()
def proof(src):return json.loads(src.split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])
before=proof(seed[config]);now=proof(files[config])
assert now=={**before,'files':{**before['files'],**{k:sha(files[k])for k in (tea,art,plan,code)}}}
assert [len(d['files'])for d in (before,now)]==[99,102]
buf=''
for k,v in sorted(files.items()):
 buf+=f'diff --git a/{k} b/{k}\n'
 if k not in seed:buf+='new file mode 100644\n'
 buf+=''.join(difflib.unified_diff(seed.get(k,b'').decode().splitlines(True),v.decode().splitlines(True),'a/'+k if k in seed else '/dev/null','b/'+k,n=2))
patch=here/'cloud-brook.patch'
if author:
 with patch.open('x')as f:f.write(buf)
assert patch.read_bytes()==buf.encode()
dest.mkdir();game=dest/'brook';game.mkdir();tree=game/'coach';tree.mkdir()
def link(a,b):
 b.parent.mkdir(exist_ok=True,parents=True)
 if os.stat(a).st_dev==os.stat(b.parent).st_dev:os.link(a,b)
 else:shutil.copyfile(a,b)
for k,p in source.items():
 to=tree/k;to.parent.mkdir(exist_ok=True,parents=True)
 if k in seed:shutil.copyfile(p,to)
 else:link(p,to)
link(cloud/'flags.json',game/'flags.json')
def apply(*args,ok=True):
 p=subprocess.run(['git','apply','--whitespace=error','--no-index',*args,patch],cwd=tree,capture_output=True)
 assert (p.returncode==0)==ok,(args,p.stderr)
apply('--check');apply()
candidate=inventory(tree)
assert len(candidate)==876 and all(candidate[k].read_bytes()==v for k,v in files.items())
assert all(pin(candidate[k])==h for k,h in now['files'].items())
new=stamp(candidate)
apply('--check',ok=False);apply('-R','--check');apply('-R')
assert stamp(inventory(tree))==base and len(inventory(tree))==873
apply();assert stamp(inventory(tree))==new and stamp(inventory(root))==base
def subset(head):
 d={k:p for k,p in source.items()if k.startswith(head)}
 assert len(d)>0 and stamp(d)==stamp({k:p for k,p in candidate.items()if k.startswith(head)})
 return [len(d),stamp(d)]
domains={k:subset(k)for k in ['src/cartography/','src/world/','src/preview/m04-d/','src/preview/m04-tour/aerie','src/preview/m04-tour/lake','src/preview/m04-tour/windward','src/preview/m04-tour/roost','src/preview/m04-tour/cascade','src/core/','src/map.ts','src/main.ts','src/physics','src/perf-travel.ts','src/nature.ts','src/eco.ts']}
report=dict(release='454818caa96824c0c59aec3b028368fb83e77920',base=base,overlay=new,counts=[873,876],pins=[99,102],kitSeal=pin(kit/'bundle.json'),
 members=len(bundle['files']),upstream=ref['commit'],drawing=ref['drawing'],parent='f3810696345b089fae8b098219846636186fe2bd',forgeCommit='8588dfabe811ea871dfebf58a1ef71e6fb65ce3e',forge=pin(forge),stagKit=pin(pack),upstreamPatch=pin(upstream),original=upHashes,patch=pin(patch),
 mesh=geom,reversed=base,reapplied=new,rejectedDuplicate=True,case='Type annotation only in brook.ts. Original executable logic and assets retained.',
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
