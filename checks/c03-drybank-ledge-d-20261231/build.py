"""C03 stone D only, from the exact verified 876 DryBank release in an unused directory.
Uses the original offline dependencies and shares only immutable inputs. No profile use."""
import sys,os,hashlib,zipfile,io,json,importlib.util,shutil,subprocess
from pathlib import Path
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
archive,kit,base,dry,dest=[Path(v).resolve()for v in sys.argv[1:]]
A='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
M='574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee'
cloud='9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3'
sha=lambda b:hashlib.sha256(b).hexdigest()
h=lambda p:sha(p.read_bytes())
assert not dest.exists()and dest.parent.is_dir() and not any(dest.is_relative_to(x)for x in[base,kit,dry])
assert shutil.disk_usage(dest.parent).free>155*1024**2
assert h(archive)=='45ecc5a4fc16d823e3a4f71c67a9f10356fd06cd56e97d6656484553a489b7ef'and archive.stat().st_size==104604866
assert h(kit/'bundle.json')=='9f52f0d2337e5ae5964b4e8d75533c1f8a7f1e8c351f82379d77c3d1c1132d9a'
builder=kit/'tools/build128.py'
assert h(builder)=='6e7d609d5973b0c2f2be51ea4a70f2582a4aaf4d53795c57ae3696d3276de224'
spec=importlib.util.spec_from_file_location('pinned',builder)
x=importlib.util.module_from_spec(spec);spec.loader.exec_module(x)
pins=x.read(kit/'bundle.json')['files']
assert len(pins)==5984
deps=0
for k,v in pins.items():
 if k.startswith('node_modules/'):
  assert h(base/k)==v,k
  deps+=1
 if k.startswith(('ref/','inputs/')):assert h(kit/k)==v,k
orig=x.inventory(base/'brook/coach');live=x.inventory(dry/'coach')
assert len(orig)==len(live)==876 and orig.keys()==live.keys() and x.digest(orig)==cloud and x.digest(live)==A
assert [k for k in live if live[k]!=orig[k]]==['src/perf-travel.ts']
assert sha(live['src/perf-travel.ts'])=='b59f9e34d01a99b5dae8d2bf9181a7105fb18b01527f4177d7e2d4c7a28b1d1c'
key='src/cartography/props.ts'
patch=(here/'ledge.patch').read_bytes()
assert sha(patch)=='37c2ac84055c0f7039b05b9879410afd9f3f173c61b7cafa6a3f3e36f24646c4'
assert sha(live[key])=='1e17a19041eb8af60acbf41c5330f6426123e52a7c0de53606148de09bcc6322'
app=dry/'CloudBrook-Private'
assert h(app/'play.mjs')=='24ac29280b68077f01d4e621daecaa17e1d00527f40514b65349ecbab313cb50'
def verify(path,expected):
 assert subprocess.check_output(['node','play.mjs','--verify'],cwd=path,text=True).strip()=='OK 101 '+expected
verify(app,M)
with zipfile.ZipFile(archive)as z:
 folder='WindStars-K876-DryBank-Private-20261231/'
 assert len(z.namelist())==len(set(z.namelist()))==129
 inventory=json.loads(z.read(folder+'Recovery/inventory.json'))
 assert inventory['source']==A and inventory['manifest']==M
 assert len(inventory['player'])==120
 for name,expect in inventory['player'].items():
  assert h(app/name)==expect==sha(z.read(folder+name))
 assert sha(z.read(folder+'Recovery/dive.patch'))=='41b5ed3fdbdfb728cf74521b93c86d1e8396696051616298a7e10aef006de873'
 with zipfile.ZipFile(io.BytesIO(z.read(folder+'Recovery/DryBank-Inputs.zip')))as t:
  assert len([k for k in t.namelist()if k.startswith('candidate/coach/')])==876
  for k,b in live.items():assert b==t.read('candidate/coach/'+k)
  assert t.read('candidate/flags.json')==(dry/'flags.json').read_bytes()==(base/'brook/flags.json').read_bytes()
assert h(dry/'flags.json')=='c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1'
dest.mkdir()
src=dest/'coach'
for n,b in live.items():
 p=src/n; p.parent.mkdir(parents=True,exist_ok=True)
 with p.open('xb')as f:f.write(b)
shutil.copyfile(dry/'flags.json',dest/'flags.json')
def apply(*args,ok=True):
 r=subprocess.run(['git','apply','--no-index','--whitespace=error',*args,'-'],input=patch,cwd=src,capture_output=True)
 assert (r.returncode==0)==ok
apply('--check');apply()
changed=x.inventory(src);D=x.digest(changed)
assert D=='6d216453c11fc514327e0903eaa03cfe4e886a64887c1c096c25eac0c361ff6a'
assert changed.keys()==live.keys() and [k for k in live if changed[k]!=live[k]]==[key]
assert sha(changed[key])=='973dfa77137d553f460185f7039ec3fcb50da4ca6bdc904046049b833781d8b0'
assert sorted(k for k in changed if changed[k]!=orig[k])==[key,'src/perf-travel.ts']
apply('--check',ok=False);apply('-R');assert x.inventory(src)==live
apply();assert x.inventory(src)==changed
# Each top-level dependency is read-only to this builder. Keep Vite temp outside the shared tree.
mods=src/'node_modules';mods.mkdir()
for k in (base/'node_modules').iterdir():
 if not k.name.startswith('.vite'): (mods/k.name).symlink_to(k,target_is_directory=k.is_dir())
print('D only, verified DryBank archive',A,D,flush=True)
out=dest/'web1'
x.build(kit/'Four',dest,kit/'inputs',base/'public',kit/'ref',kit/'webA/runner',out)
proof=x.read(out/'proof.json')
assert proof['source']==D and proof['manifest']!=M
assert proof['typecheck']and not proof['flagsAdded']and proof['storage']==30 and proof['rejected']==6
assert [proof[k]for k in ('sourceFiles','pins','effective','entries','identicalAssets')]==[876,102,57,101,70]
assert h(out/'observed.json')==h(dry/'web1/observed.json')=='93ffd64a18bb4acece1d0fad05c87780ea06636131bd0db242c9667d2330bcb2'
w=out/'runner'
assert x.inventory(w/'runtime')==x.inventory(app/'runtime')
wv=x.inventory(w/'web');av=x.inventory(app/'web');assets=x.inventory(base/'public')
assert len(assets)==70 and assets.items()<=wv.items() and assets.items()<=av.items()
assert x.manifest(av)==M and x.manifest(wv)==proof['manifest']
assert not any(av.get(k)!=wv.get(k) for k in wv.keys()|av.keys() if not (k=='index.html'or k.endswith('.js')))
target=dest/'CloudBrook-Private';target.mkdir()
for k in ['web','runtime']:shutil.copytree(w/k,target/k,copy_function=os.link)
shutil.copyfile(app/'Play-High.cmd',target/'Play-High.cmd')
s=(app/'play.mjs').read_text()
for a,b in [(M,proof['manifest']),('R8-63-127K-CloudBrook-Dive-QA-Only','R8-63-127K-DryBank-C03-Ledge-D-QA')]:
 assert s.count(a)==1
 s=s.replace(a,b)
(target/'play.mjs').write_text(s)
verify(target,proof['manifest']);verify(app,M)
assert x.inventory(dry/'coach')==live and x.inventory(base/'brook/coach')==orig and x.inventory(src)==changed
receipt=dict(archive=h(archive),cloud=cloud,base=A,webA=M,launcherA=h(app/'play.mjs'),source=D,webD=proof['manifest'],launcherD=h(target/'play.mjs'),cmd=h(target/'Play-High.cmd'),
 dryBankOnly=['src/perf-travel.ts'],DOnly=[key],patch=sha(patch),before=sha(live[key]),after=sha(changed[key]),flags=h(dry/'flags.json'),observer=h(out/'observed.json'),
 builder=h(builder),assetDigest=x.manifest(assets),liora=sha(assets['liora.glb']),scenery=sha(assets['scenery.glb']),matchingWebBlobs=sum(wv.get(k)==av[k]for k in av),
 unchangedInputs=True,rollbackExact=True,reapplyExact=True,duplicateRejected=True,unchangedDryBankLauncherFiles=120,verifiedDeps=deps,
 **{k:proof[k] for k in ['storage','rejected','sourceFiles','pins','effective','entries','identicalAssets','runtime','typecheck','flagsAdded']})
x.save(dest/'receipt.json',receipt)
print('VERIFIED',D,proof['manifest'],h(target/'play.mjs'))
