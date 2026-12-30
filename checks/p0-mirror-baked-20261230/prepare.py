"""Verify the pinned terrain, recipe and host before creating a private five-cell work area."""
import os,hashlib,json,re,subprocess,shutil,sys
from pathlib import Path
assert __debug__
os.umask(0o077)
mobile,fixture,prev,out=map(lambda k:Path(k).resolve(),sys.argv[1:])
root=mobile/'coach'
here=Path(__file__).resolve().parent
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def expect(f,h):
 assert sha(f)==h,f.name
 return json.loads(f.read_bytes())
def tree():
 fs=sorted((p.relative_to(root).as_posix(),p)for item in root.iterdir()if item.name!='node_modules'for p in ([item]if item.is_file()else item.rglob('*'))if p.is_file())
 h=hashlib.sha256()
 for n,p in fs:
  assert not p.is_symlink()
  h.update(n.encode()+b'\0'+p.read_bytes()+b'\0')
 assert len(fs)==861 and h.hexdigest()=='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
 return h.hexdigest()
program=tree()
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=mobile/'web1/runner',text=True).strip()=='OK 101 9c8b28240bb5d6fd607b879f7bce1aa63c57dcf2f8ad8165c42999d607e255ff'
prefix=(fixture/'prefix').read_text()
norm=re.sub(r'const base=\{.*?\},\{web,disk,flora\}=base;','const base=!HERE!,{web,disk,flora}=base;',prefix)
assert hashlib.sha256(norm.encode()).hexdigest()=='fb2af988ed505df30c0c9c15e63c6d76b9691ea7e52f5441cb946c39d5b951a2'
assert 'VITE_WS_PRIVATE_K_'not in prefix and 'new (await mod("world/world")).WorldCore(' in prefix
paths=json.loads(re.search(r'const base=(\{.*?\}),\{web,disk,flora\}=base;',prefix)[1])
assert Path(paths['web'])==mobile/'web1/runner/web'
assert sha(Path(paths['disk']))=='5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4'
assert sha(Path(paths['flora']))=='6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c'
assert sha(fixture/'bindings.ts')=='e0c75c4e2073d37857e3726fc6420da639f329f105ce23016ec4cfde49b44900'
assert sha(root/'src/nature.ts')=='5ce21918696aca8422e0d498dc2676e6870dda8907fb4727cb5fea0c511c7e86'
assert sha(fixture/'clock.node')=='7be82d604531e5c49b2262884d1797522c7147eb477398c4424be8d1a5ca7228'
assert '__WS_PRIVATE_CREEK__:"true"' in prefix and 'rail.mountM02Landscape()'in prefix
prior=expect(prev/'census.json','6d476a7b5b1df2d86febc275b66279664029be80b43276aaca3ed506e7cb1142')
arrival=expect(prev/'raw.json','c9a227d1f1c944240a3cd7422b9c30fa4e53363a0957af04d1b8819f3cca8587')
keys=expect(prev/'private.json','bcbaf47b1df2b317092c29c57eef9bca1c29aef55ebad73e19f073fad42562ef')['keys']
assert not prior['candidate'] and prior['originalOrder'] and len(keys)==len(set(keys))==len(prior['rows'])==139
assert len(set(x['data']for x in prior['rows']))==139
files=['src/nature.ts','src/scatter-trial.ts','src/main.ts','src/land.ts','src/core/protocol.ts','src/cartography/active.ts',
       'src/cartography/exterior.ts','src/cartography/cells.ts','src/cartography/valley-pass.ts','src/cartography/water/bank-roots.ts',
       'src/cartography/m02-dual-entry.ts','src/cartography/m02-loaded-field-preview.ts','src/cartography/m02-world-entry.ts',
       'src/cartography/m02-shaft-landscape.ts','src/cartography/m02-mirror-lake-entry.ts','studio/forge/m02-earthwork.ts',
       'node_modules/three/package.json','node_modules/three/src/core/BufferAttribute.js']
sources={p:sha(root/p)for p in files}
assert 'applyBenchHeight' in (root/'src/cartography/m02-world-entry.ts').read_text()
assert 'await railEntry?.mountM02Landscape();'in(root/'src/main.ts').read_text()
profile=dict(commit='437291b92faa19561ae6b32c5e95fe442f11acd1',files=861,source=program,assets=101,
             assetsPin='9c8b28240bb5d6fd607b879f7bce1aa63c57dcf2f8ad8165c42999d607e255ff',
             disk=sha(Path(paths['disk'])),flora=sha(Path(paths['flora'])),flags=hashlib.sha256(re.search(r'^const flags=.*$',prefix,re.M)[0].encode()).hexdigest(),
             inputs=sources,format=1,cellMetres=10,candidates=1560,quality=[0,1,2,3],engine=subprocess.check_output(['node','-p','process.versions.v8'],text=True).strip())
profile['epoch']=hashlib.sha256(json.dumps(profile,sort_keys=True,separators=(',',':')).encode()).hexdigest()
out.mkdir(exist_ok=True)
if not (out/'node_modules').exists():(out/'node_modules').symlink_to(root/'node_modules',target_is_directory=True)
for p in ['bindings.ts','clock.node']:shutil.copyfile(fixture/p,out/p)
(out/'profile.json').write_text(json.dumps(profile,indent=2)+'\n')
(out/'inputs.json').write_text(json.dumps(dict(eye=arrival['rows'][16]['cam'],prior=dict(zip(keys,prior['rows'])))))
(out/'prefix').write_text(prefix+'\n')
for name in ['layout','bake','check','measure','state']:
 if not (here/(name+'.mjs')).exists():continue
 parts=['layout']if name=='layout'else['codec','adapter',name]
 dest=out/(name+'.mjs')
 dest.write_text(prefix+'\n'+'\n'.join((here/(p+'.mjs')).read_text()for p in parts))
 subprocess.run(['node','--check',dest],check=True)
print('Verified clean 437291b, 861 source files, 101 assets and pinned host. No production edits.')
