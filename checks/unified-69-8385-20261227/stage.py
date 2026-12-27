"""Strict 94 + 83 + 85 source composition. Every write is inside a new private directory."""
import hashlib, json, os, re, subprocess, sys, zipfile
from pathlib import Path
if not __debug__: raise RuntimeError("assertions required")
os.umask(0o077)
def sha(b): return hashlib.sha256(b).hexdigest()
def h(f): return sha(f.read_bytes())
def j(f): return json.loads(f.read_bytes())
def pin(p,want):
    data=p.read_bytes()
    assert sha(data)==want,p
    return data
def put(p,data):
    p.parent.mkdir(parents=True,exist_ok=True)
    with p.open('xb') as f:f.write(data)
def save(p,obj):put(p,(json.dumps(obj,indent=2,ensure_ascii=False)+'\n').encode())
def inventory(p):
    a={}
    for d in p.iterdir():
        if d.name=="node_modules":continue
        assert not d.is_symlink()
        for f in ([d] if d.is_file() else d.rglob("*")):
            assert not f.is_symlink()
            if f.is_file(): a[f.relative_to(p).as_posix()]=f.read_bytes()
    return a
def inv(fs):
    t=hashlib.sha256()
    for k,b in sorted(fs.items()):t.update(k.encode()+b'\0'+b+b'\0')
    return t.hexdigest()
def hashes(fs):return {k:sha(b) for k,b in sorted(fs.items())}
def gitblob(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def env(home):return dict(PATH=os.environ["PATH"],HOME=str(home),LANG="C.UTF-8",GOMAXPROCS="2",OPENBLAS_NUM_THREADS="1",OMP_NUM_THREADS="1")
def checkpkg(pkg,zipfile0,ref):
    assert h(zipfile0)==ref['archive'] and zipfile0.stat().st_size==ref['archiveBytes']
    with zipfile.ZipFile(zipfile0) as z:
        names=z.namelist()
        assert z.testzip() is None and len(names)==len(set(names))==123
        assert {str(f.relative_to(pkg.parent)) for f in pkg.rglob('*') if f.is_file()}==set(names)
        for name in names:
            f=pkg.parent/name
            assert not f.is_symlink() and f.read_bytes()==z.read(name)
    rows=j(pkg/'web.manifest.json')
    assert len(rows)==101 and sha(json.dumps(rows,separators=(',',':'),ensure_ascii=False).encode())==ref['web']
    for row in rows:
        f=pkg/'web'/row['name']
        assert h(f)==row['sha256'] and f.stat().st_size==row['bytes']
    assert h(pkg/'web/liora.glb')==ref['model']
    check=subprocess.check_output(['node',str(pkg/'play.mjs'),'--verify'],text=True).strip()
    assert check=='OK 101 '+ref['web']
    return dict(zip=h(zipfile0),crc=True,members=len(names),files=len(rows),web=ref['web'],launcher=check)
def stage(base,src,pkg,zipfile0,fixture,ref,out):
    r=json.loads(pin(base/'audit/identity.json','bcf8a0aa421592917b64da6a3799cf283e9bbbfa6cd39ab6a5fad3744d2dee41'))
    old=base/'private/combined/coach'
    orig=inventory(src/'coach')
    a=inventory(old)
    assert len(orig)==849 and inv(orig)==r['original'] and hashes(orig)==j(src/'source.manifest.json')
    assert len(a)==852 and inv(a)==r['candidate'] and hashes(a)==j(old.parent/'manifest.local.json')
    composition=json.loads(pin(base/'refs/stage.json','f127849ba8c080ac06bc75b186978480c9f9b0f008834ec9edda6fee9638ed60'))
    previous={d['file'] for d in composition['deltas']}
    assert {k for k in a if orig.get(k)!=a[k]}==previous and len(previous)==10
    assert all(sha(a[d['file']])==d['after'] for d in composition['deltas'])
    recipe=json.loads(pin(src/'recipe.json','ddb196216162d709f2f1c582aaf5440b42f73c7e8ad45ac09856a6d355d5d519'))
    assert len(recipe['flags'])==34 and all(v=='1' for v in recipe['flags'].values())
    flags={**recipe['flags'],'VITE_WS_PRIVATE_P0_MOTION_83':'1','VITE_WS_PRIVATE_P0_CABIN_85':'1'}
    production=json.loads(pin(ref/'85-r8/production.json','344c4769cc35879ff20cb72ab6fd26ef18f485c14539eaab2bbb1551449c74ae'))
    assert flags==production['allowList'] and len(flags)==36
    deps=old/'node_modules'
    assert subprocess.check_output(['node','-v'],text=True).strip()==production['node']==r['versions']['node']
    for k,v in recipe['versions'].items():assert j(deps/k/'package.json')['version']==r['versions'][k]==v,k
    for k,v in recipe['pinnedThree'].items():assert h(deps/'three'/k)==v
    for k in ['seed','input']:assert h(fixture/(k+'.json'))==r['seed' if k=='seed' else 'fixture']
    resources=json.loads(pin(src/'resources.json','1b31a0c96e1bc6d343d8e00010fb13e7297b9bc5954561be4d1882983c9ea908'))
    for k,v in resources.items():
        f=src/v['file'] if 'file' in v else pkg/'web'/v['existingWeb']
        assert h(f)==(r['model'] if k.endswith('liora.glb') else v['sha256'])
    package=checkpkg(pkg,zipfile0,r)
    assert not out.exists()
    out.mkdir()
    target=out/'coach'
    for k,b in a.items():put(target/k,b)
    mod=target/'node_modules'
    mod.mkdir()
    for dep in deps.iterdir():
        if not dep.name.startswith('.'):(mod/dep.name).symlink_to(dep.resolve(),target_is_directory=True)
    assert inventory(target)==a
    p83=pin(ref/'83-r8/motion-on-69.patch','da1506976905812017968e651172b798e0d58df65943e4570300b85e9ed4bd3d')
    p85=pin(ref/'85-r8/cabin-on-83.patch','e68809593b3605faccb21384f4b31e066444aadf44c9afdf3a2a4012abacb8fa')
    board=pin(base/'refs/50/50-entry.patch','15dbb9b3218ac6e1f7219746253faf88be3fbc0a32005cca4303732557304445')
    assert gitblob(p83)=='5930a21bbf1379ccaafe8d58624c774bd46ee599' and gitblob(p85)=='96ab96c185f3381548039f45bede042888da4d2c'
    def paths(p):return set(re.findall(r'^diff --git a/(\S+) b/\1$',p.decode(),re.M))
    key='src/cartography/m02-transfer-native-fixture.ts'
    assert paths(p83)&previous=={key} and paths(p85)&previous==set()
    assert paths(p83)&paths(p85)=={'src/world/local-index.ts'} and len(paths(p83)|paths(p85))==9
    def hunks(p):return [list(map(int,m)) for m in re.findall(r'^@@ -(\d+),(\d+) \+(\d+),(\d+) @@',p.decode().split('diff --git a/'+key)[1].split('diff --git')[0],re.M)]
    u,v=hunks(board),hunks(p83)
    assert u==[[48,5,48,23]] and [n[0] for n in v]==[1,207,260,452]
    assert all(x[0]+x[1]<=48 or x[0]>=53 for x in v)
    trail=[]
    def apply(p,tag,reverse=False):
        for test in [True,False]:
            cmd=['git','apply','--whitespace=error-all',*(['-R'] if reverse else []),*(['--check'] if test else []),'-']
            subprocess.run(cmd,input=p,check=True,cwd=target,env=env(out))
        state=inventory(target)
        trail.append(dict(action=('-' if reverse else '+')+tag,files=len(state),source=inv(state)))
        return state
    intermediate=apply(p83,'83')
    b=apply(p85,'85')
    assert len(b)==853 and {k for k in b if b[k]!=a.get(k)}==paths(p83)|paths(p85)
    # Reverse the small board hunk only. The other nine D and M04 changes
    # are projected out in memory to verify the independent 83 and 85 trees.
    def projected(d):
        assert d[key]!=a[key] and all(d[k]==a[k] for k in previous-{key})
        pure={**orig,**{k:d[k] for k in paths(p83)|paths(p85)}}
        assert len(pure)==850
        return inv(pure)
    p85alone=projected(apply(board,'board',True))
    assert p85alone==production['source']=='f756510e662f79334c4574245ee3b8e339555c117328c50d3c8499848f257a2f'
    p83alone=projected(apply(p85,'85',True))
    assert p83alone=='8e778eaaf8fd7584e9e202a3eb21ce3e5d0cb812aa0a0df8ccd4735f12fcf433'
    assert apply(board,'board')==intermediate
    assert apply(p85,'85')==b
    assert apply(p85,'85',True)==intermediate
    assert apply(p83,'83',True)==a
    assert apply(p83,'83')==intermediate and apply(p85,'85')==b
    service='src/cartography/m02-coach-service.local.ts'
    helper='tools/m04-69.mjs'
    lock=json.loads(a[helper].decode().split('const proof=')[1].split('\nfunction attachRidge')[0])
    assert lock['flags']==recipe['flags']
    assert all(sha(a[k])==x for k,x in lock['files'].items())
    assert [k for k,x in lock['files'].items() if sha(b[k])!=x]==[service]
    assert sha(b[service])=='50ce9216aafc33624c726af785ca808b9bda8c1e195c1568fbc77f68ce1ad1cb'
    assert sha(b[helper])=='2e6d01dc0429ae4366921ee29378a7c5534c7d6e2a025fca09334e1041bb75da'
    # The only non-game delta is a stricter build allow-list in this private copy.
    # No test, hash, transform, pin count or mount guard is dropped.
    strict={**lock,'flags':flags,'files':{**lock['files'],service:sha(b[service])}}
    def encode(x):return json.dumps(x,indent=2,ensure_ascii=False).encode()
    assert b[helper].count(encode(lock))==1
    c={**b,helper:b[helper].replace(encode(lock),encode(strict))}
    assert c[helper].replace(encode(strict),encode(lock))==a[helper]
    assert all(sha(c[k])==x for k,x in strict['files'].items())
    # Keep the original adapter for inverse verification. Only a new private source is writable.
    (target/helper).write_bytes(c[helper])
    assert inventory(target)==c and inventory(old)==a
    subprocess.run(['nice','-n','12','node','node_modules/typescript/bin/tsc','--noEmit','--pretty','false'],cwd=target,env=env(out),check=True)
    assert inventory(target)==c
    save(out/'manifest.local.json',hashes(c))
    save(out/'flags.json',flags)
    report=dict(status='PASS_COMPOSITION_TSC',base='d6a0a790fc059133b1f5b5c77279e8f315257f18',inputs=[
        dict(ref='4e1ccc2c80742bd9a582978e7049c14f903dfaa2',patch='83-r8/motion-on-69.patch',sha256=sha(p83),blob=gitblob(p83),standalone=p83alone),
        dict(ref='8984725613e823632f1f802c6925d710f826622e',patch='85-r8/cabin-on-83.patch',sha256=sha(p85),blob=gitblob(p85),standalone=p85alone)],
        original=inv(a),filesA=len(a),motion=inv(intermediate),both=inv(b),candidate=inv(c),filesB=len(c),unchanged=sum(c[k]==a[k] for k in a),
        sharedFixture=dict(path=key,board=u,motion=v,sha256=sha(c[key]),boardFirstEqualsMotionFirst=True,reverseVerified=True),
        changes=[dict(path=k,before=sha(a[k]) if k in a else None,after=sha(c[k])) for k in sorted(c) if a.get(k)!=c[k]],
        trail=trail,buildOnly=dict(path=helper,originalFlags=len(recipe['flags']),flags=len(flags),newFlags=[k for k in flags if k not in recipe['flags']],
            changedPin=service,pinCount=len(strict['files']),transformUnchanged=True,flagsSHA=sha(encode(flags))),
        versions=r['versions'],resources=len(resources),model=r['model'],seed=r['seed'],fixture=r['fixture'],package=package,tscNoEmit=True,
        result='Only isolated source and type checks. Runtime and production Web require separate evidence.')
    save(out/'stage.json',report)
    print(json.dumps(report,indent=2))
if __name__=='__main__':stage(*(Path(s).resolve() for s in sys.argv[1:]))
