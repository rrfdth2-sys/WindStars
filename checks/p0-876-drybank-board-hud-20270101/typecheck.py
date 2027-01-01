"""One original source check on tmpfs. No assets, rebuild, dependency installation or product writes."""
import sys,io,zipfile,json,hashlib,tempfile,os,subprocess,re
from pathlib import Path
if not __debug__:raise RuntimeError('use assertions')
os.umask(0o077)
archive,deps=map(lambda x:Path(x).resolve(),sys.argv[1:])
base=Path(__file__).resolve().parent
patch=base/'directions.patch'
stamp=json.loads((base/'stock.json').read_bytes());item=json.loads((base/'candidate.json').read_bytes())
sha=lambda b:hashlib.sha256(b).hexdigest()
with archive.open('rb')as h:assert hashlib.file_digest(h,'sha256').hexdigest()==stamp['stockZip']
assert sha(patch.read_bytes())==item['patch']
with zipfile.ZipFile(archive)as z:
    inputs=io.BytesIO(z.read(archive.stem+'/Recovery/DryBank-Inputs.zip'))
u=zipfile.ZipFile(inputs)
keys=sorted(k[16:]for k in u.namelist()if k.startswith('candidate/coach/'))
assert len(keys)==876 and len(set(keys))==876
src=lambda k:u.read('candidate/coach/'+k)
config=json.loads(src('tsconfig.json'))
assert config['include']==['src','studio'] and config['compilerOptions']['strict']
package=json.loads(src('package.json'));pins=json.loads(src('package-lock.json'))['packages']
assert package['scripts']['build'].startswith('tsc --noEmit &&')
versions={}
for k in ['typescript','vite','three','@types/three','@dimforge/rapier3d-compat','meshoptimizer']:
    versions[k]=json.loads((deps/k/'package.json').read_bytes())['version']
    assert versions[k]==pins['node_modules/'+k]['version']
def digest(main):
    h=hashlib.sha256()
    for k in keys:h.update(k.encode()+b'\0'+(main if k=='src/main.ts' else src(k))+b'\0')
    return h.hexdigest()
def run(argv):
    return subprocess.run(argv,cwd=t,check=True,text=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=80).stdout
with tempfile.TemporaryDirectory(dir='/tmp',prefix='ws876-hud-ts-')as tmp:
    t=Path(tmp)
    n=size=0
    for k in keys:
        if not(k.startswith(('src/','studio/'))or k in ['package.json','tsconfig.json','checks/v01-f/e/layout.json','checks/v01-f/lots/garden-layout.json']):continue
        p=t/k
        assert p.resolve().is_relative_to(t)and p.suffix in ('.mts','.mjs','.ts','.json','.css')
        p.parent.mkdir(parents=True,exist_ok=True)
        b=src(k)
        with p.open('xb')as f:f.write(b)
        n+=1;size+=len(b)
    main=t/'src/main.ts'
    before=main.read_bytes()
    assert sha(before)==item['before'] and digest(before)==stamp['source']
    command=['git','apply','--no-index','--whitespace=error-all']
    run(command+['--check',str(patch)])
    run(command+[str(patch)])
    candidate=main.read_bytes()
    assert sha(candidate)==item['after']
    after=digest(candidate)
    assert after!=stamp['source']
    # Use the existing dependency directory without copying or installing it.
    (t/'node_modules').symlink_to(deps,target_is_directory=True)
    cmd=['node',str(deps/'typescript/bin/tsc'),'--noEmit','--pretty','false']
    typecheck=subprocess.run(cmd,cwd=t,text=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=85)
    if typecheck.returncode:
        print(typecheck.stdout[:1300],file=sys.stderr)
        raise RuntimeError('type-check failed')
    assert not typecheck.stdout
    run(command+['--reverse','--check',str(patch)])
    run(command+['--reverse',str(patch)])
    assert main.read_bytes()==before
    assert all((t/k).read_bytes()==src(k) for k in keys if k.startswith(('src/','studio/')))
proof=dict(archive=stamp['stockZip'],sourceItems=len(keys),compiledInputsStaged=n,stagedBytes=size,original=stamp['source'],
    after=after,reversed=digest(before),gitApplied=True,gitReversed=True,temporaryDirectoryRetired=not t.exists(),
    tscNoEmit=typecheck.returncode,pinnedVersionsChecked=versions,productionBundle='NOT RUN')
print(json.dumps(proof,indent=1))
