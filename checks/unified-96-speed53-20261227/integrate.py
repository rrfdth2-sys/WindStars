"""Reconstruct only the four reviewed M02 deltas on an exact R8-96 tree. No download, release or archive."""
from pathlib import Path
from hashlib import sha256,sha1
from zipfile import ZipFile
import difflib, json, os, re, subprocess, sys
if not __debug__: raise RuntimeError("Run with assertions")
os.umask(0o077)
here=Path(__file__).resolve().parent
S96="df70ea270ad09bda48cb0c152b67d7cffeb610029268c16fbeee299f8c40ed7b"
W96="c16f9b67457dad59685f276dfc8d808086eacafcf01af9d2230f3d2b188ce83a"
ZIP96="9fc59fc08a39fe63417d9c412c45869ffe948cc1406ecb89de9f50862196d356"
RUNTIME="a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99"
MODEL="cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826"
KEY="WS_M02_UNIFIED_RIDER_SPEED"
CSS="src/style.css"
TOOL="tools/m02-unified-web.mjs"
RIDE="src/cartography/m02-world-ride.ts"
CHOICE="src/cartography/m02-speed-choice.ts"
LOCK="tools/m04-69.mjs"
def sha(b):return sha256(b).hexdigest()
def h(p):return sha(p.read_bytes())
def j(p):return json.loads(p.read_bytes())
def pin(p,expected):
    b=p.read_bytes()
    assert sha(b)==expected,p.name
    return b
def put(p,b):
    p.parent.mkdir(parents=True,exist_ok=True)
    with p.open('xb') as f:f.write(b)
def save(p,obj):put(p,(json.dumps(obj,indent=2,ensure_ascii=False)+'\n').encode())
def compact(obj):return json.dumps(obj,separators=(',',':'),ensure_ascii=False).encode()
def inventory(path):
    assert path.is_dir() and not path.is_symlink()
    files={}
    for top in path.iterdir():
        if top.name=='node_modules':continue
        assert not top.is_symlink()
        for p in ([top] if top.is_file() else top.rglob('*')):
            assert not p.is_symlink()
            if p.is_file():files[p.relative_to(path).as_posix()]=p.read_bytes()
    return files
def tree(data):
    d=sha256()
    for k,b in sorted(data.items()):d.update(k.encode()+b'\0'+b+b'\0')
    return d.hexdigest()
def manifest(data):return [dict(name=k,bytes=len(b),sha256=sha(b)) for k,b in sorted(data.items())]
def webhash(data):return sha(compact(manifest(data)))
def changed(a,b):return sorted(k for k in set(a)|set(b) if a.get(k)!=b.get(k))
def summary(a,b):
    return {k:[sha(a[k]) if k in a else None,sha(b[k]) if k in b else None] for k in changed(a,b)}
def env(root):return dict(PATH=os.environ["PATH"],HOME=str(root),LANG="C.UTF-8",GOMAXPROCS="2",OPENBLAS_NUM_THREADS="1",OMP_NUM_THREADS="1")
def normalize(items):
    names={k:re.sub(r'-[a-zA-Z0-9_-]{8}\.(js|css)$',r'.\1',k) for k in items}
    assert len(set(names.values()))==len(items)
    out={}
    for k,b in items.items():
        if k.endswith(('.js','.html')):
            for src,dst in names.items():
                if src!=dst:b=b.replace(Path(src).name.encode(),Path(dst).name.encode())
        out[names[k]]=b
    return out
def patch(a,b):
    return b''.join(b''.join(difflib.diff_bytes(difflib.unified_diff,a[k].splitlines(True),b[k].splitlines(True),
         fromfile=('a/'+k).encode(),tofile=('b/'+k).encode(),n=3)) for k in changed(a,b))
def proof(data):
    s=data[LOCK].decode()
    txt=s.split('const proof=')[1].split('\nfunction attachRidge')[0]
    return txt,json.loads(txt)
def link(p,q):
    assert p.is_file() and not p.is_symlink()
    q.parent.mkdir(parents=True,exist_ok=True)
    os.link(p,q)
def build(src,archive,m52,m53,up,c52,c53,c96,work):
    assert not work.exists()
    for item in j(here/'upstream.json'):
        d,name=item['path'].rsplit('/',1)
        parent={'m02-52-69':c52,'m02-53-69':c53,'unified-69-8385-20261227':up,'unified-96-exit-20261227':c96}[d.split('/')[-1]]
        b=(parent/name).read_bytes()
        assert sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==item['blob'],name
    rec=json.loads(pin(up/'build.json','31bd2430111debcb6f868239d9e0744c235bad1833aa7846d18d975d6c03a23a'))
    assert rec['source']==S96 and rec['web']['sha256']==W96 and rec['model']==MODEL
    pin(archive,ZIP96)
    with ZipFile(archive) as z:
        assert z.testzip() is None and len(z.namelist())==len(set(z.namelist()))==123
        prefix=archive.stem+'/'
        assert all(n.startswith(prefix) for n in z.namelist())
        read=lambda k:z.read(prefix+k)
        contents=lambda k:{n[len(prefix+k):]:z.read(n) for n in z.namelist() if n.startswith(prefix+k)}
        web=contents('web/');runtime=contents('runtime/');boot=read('play.mjs')
        assert manifest(web)==json.loads(read('web.manifest.json'))
        assert json.loads(read('web.receipt.json'))['source']==S96
        assert sha(boot)=='09930fff680975cba6780c086d761d1e64b0193fe6a87fdc250abeb40d4f237d'
    assert len(web)==101 and webhash(web)==W96 and len(runtime)==17 and webhash(runtime)==RUNTIME
    fixed={k:b for k,b in web.items() if k!='index.html' and not k.startswith('assets/')}
    assert len(fixed)==70 and sha(fixed['liora.glb'])==MODEL
    base=m52/'base'
    assert changed(inventory(base/'fixed'),fixed)==['liora.glb']
    assert inventory(base/'runtime')==runtime
    ref=inventory(src);host=inventory(base/'coach');v52=inventory(m52/'release/on/coach');v53=inventory(m53/'candidate/coach')
    assert tree(ref)==S96 and len(ref)==853 and len(host)==len(v52)==len(v53)==849
    assert tree(host)=='87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f'
    assert tree(v52)=='433b67058b4fe7fd185d281794b5307542eb8ff782c6cef1549f3f7084cfe50b'
    assert tree(v53)=='cb1ef60aab8a34835216b697807cf6ab1b2d7898dcdc26ad1f7a56974d59b797'
    assert changed(host,v52)==[CHOICE,RIDE,TOOL] and changed(v52,v53)==[CSS]
    assert not set(changed(host,v53)).intersection(changed(host,ref))
    assert set(host)<=set(ref) and len(changed(host,ref))==18
    delta=pin(c53/'rail.css','0a3775231c4f1f973cc5bd25c54a0d9ff0d3fdb193e60aa546d54373c243975d')
    assert v53[CSS]==ref[CSS]+b'\n'+delta
    for old,meta in [(m52/'release/on',j(c52/'audit.json')['onWeb']),(m53/'candidate',j(c53/'build.json')['web'])]:
        assert webhash(inventory(old/'runner/web'))==h(old/'manifest.json')==meta
    cfg=json.loads(pin(base/'recipe.json','ddb196216162d709f2f1c582aaf5440b42f73c7e8ad45ac09856a6d355d5d519'))
    assert subprocess.check_output(['node','-v']).strip()==b'v24.24.0'
    for k,val in cfg['versions'].items():assert j(src/'node_modules'/k/'package.json')['version']==val
    for k,val in cfg['pinnedThree'].items():assert h(src/'node_modules/three'/k)==val
    old,lock=proof(ref)
    assert len(lock['files'])==71 and lock['flags']==rec['observed']['flags']
    assert all(sha(ref[k])==v for k,v in lock['files'].items())
    assert sorted(set(lock['files'])&set(changed(host,v53)))==[RIDE,TOOL]
    assert len(lock['flags'])==36 and KEY not in lock['flags']
    lock['flags'][KEY]='1'
    for k in (RIDE,TOOL):lock['files'][k]=sha(v53[k])
    new=json.dumps(lock,indent=2,ensure_ascii=False)
    assert json.dumps(json.loads(old),indent=2,ensure_ascii=False)==old
    expected=ref|{k:v53[k] for k in changed(host,v53)}|{LOCK:ref[LOCK].replace(old.encode(),new.encode())}
    assert proof(expected)==(new,lock)
    assert all(sha(expected[k])==v for k,v in lock['files'].items())
    assert changed(ref,expected)==sorted([CHOICE,RIDE,TOOL,CSS,LOCK])
    def clone(root,origin,table):
        root.mkdir(parents=True)
        for k,b in table.items():
            if k in changed(ref,expected):put(root/k,b)
            else:link(origin/k,root/k)
        deps=root/'node_modules';deps.mkdir()
        for p in (src/'node_modules').iterdir():
            if not p.name.startswith('.'):(deps/p.name).symlink_to(p.resolve(),target_is_directory=True)
        assert inventory(root)==table
    code=work/'candidate/coach';reverse=work/'reverse/coach'
    clone(code,src,ref)
    subprocess.run([sys.executable,'-B',c52/'overlay.py',code,'on'],env=env(work),check=True)
    assert inventory(code)==ref|{k:v52[k] for k in changed(host,v52)}
    with (code/CSS).open('ab') as f:f.write(b'\n'+delta)
    (code/LOCK).write_bytes(expected[LOCK])
    assert inventory(code)==expected
    diff=patch(ref,expected)
    put(work/'delta.local.patch',diff)
    clone(reverse,code,expected)
    for check in (True,False):
        subprocess.run(['git','apply','--no-index','-R','--whitespace=error-all',*(['--check'] if check else []),'-'],
                       cwd=reverse,input=diff,env=env(work),check=True)
    assert inventory(reverse)==ref==inventory(src)
    assert inventory(code)==expected
    save(work/'base/source.manifest.json',{k:sha(b) for k,b in sorted(ref.items())})
    result=dict(status="PASS",source=tree(expected),sourceFiles=len(expected),reference=S96,archive=ZIP96,originalWeb=W96,
        source849=tree(host),source52=tree(v52),source53=tree(v53),source96vs849=summary(host,ref),
        source52vs849=summary(host,v52),source53vs52=summary(v52,v53),intersect=[],merge=summary(ref,expected),
        privatePatch=sha(diff),unchanged=848,lockEntries=71,updatedPins=[RIDE,TOOL],addedFlag=KEY,
        reverse=tree(inventory(reverse)),all853Restored=True,versions=cfg['versions'],delta=sha(delta),model=MODEL,
        fixedIdenticalWith53=69,retained96Model=True,validatedBlobs=len(j(here/'upstream.json')))
    save(work/'source.json',result)
    print("COMPOSED",tree(expected),"REVERSED",tree(ref),flush=True)
    pub=work/'public'
    for k,b in fixed.items():
        if k=='liora.glb':put(pub/k,b)
        else:link(base/'fixed'/k,pub/k)
    assert inventory(pub)==fixed
    disk=base/'inputs/field-habitat-v1/districts.json'
    flora=base/'inputs/flora.json'
    assert h(disk)=='5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4'
    assert h(flora)=='6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c'
    for root,active in [(code,True),(reverse,False)]:
        out=root.parent;runner=out/'runner';runner.mkdir()
        flags=proof(inventory(root))[1]['flags']
        assert flags==rec['observed']['flags']|({KEY:'1'} if active else {})
        save(out/'flags.json',flags)
        common=env(out)
        venv={**common,**flags,'WS_M04_69':'1','NODE_ENV':'production','WS_M02_DISTRICTS':str(disk),
              'WS_M02_DISTRICT_SHA256':h(disk),'WS_M02_PUBLIC':str(pub),'WS_PRIVATE_C03_MODEL':str(pub/'liora.glb'),
              'WS_U01_FLORA_INSTANCES':str(flora),'WS_U01_FLORA_SHA256':h(flora),
              'WS_U01_RETURN_COLD':h(pub/'v01f/return-closed.json'),'WS_M02_SHAFT_PIN':h(pub/'v01f/ridge-tide-site.json'),
              'WS_U01_RETURN_MOUTH_PILOT':'lap'}
        for k in 'M02_UNIFIED M02_DUAL M02_THROUGH U01_JOINT U01_G U01_REGIONAL U01_NORTH U01_SIGHT U01_V2_COPY U01_G_MANUAL_LIFT U01_G_S43'.split():
            venv['WS_'+k]='1'
        assert not any(root.glob('.env*'))
        subprocess.run(['node','node_modules/typescript/bin/tsc','--noEmit','--pretty','false'],cwd=root,env=common,check=True)
        subprocess.run(['node',up/'observe.mjs',runner,out/'flags.json','B'],cwd=root,env=venv,check=True)
        obs=j(runner/'observed.json')
        values=rec['observed']['effective']|({'VITE_'+KEY:'1'} if active else {})
        assert obs==rec['observed']|dict(flags=flags,effective=values)
        assert len(values)==53+int(active) and len(flags)==36+int(active)
        for k in fixed:link(pub/k,runner/'web'/k)
        for k in runtime:link(base/'runtime'/k,runner/'runtime'/k)
        files=inventory(runner/'web');digest=webhash(files)
        assert len(files)==101 and inventory(runner/'runtime')==runtime and all(files[k]==b for k,b in fixed.items())
        assert (digest!=W96)==active
        put(out/'manifest.json',compact(manifest(files)))
        launcher=boot
        if active:
            for a,b in [(W96,digest),('R8-96-Unified-D-Candidate','R8-96-Speed53-Isolated'),('R8-96 Candidate','R8-96 Speed53')]:
                assert a.encode() in launcher
                launcher=launcher.replace(a.encode(),b.encode())
        put(runner/'play.mjs',launcher)
        status=subprocess.check_output(['node',runner/'play.mjs','--verify'],text=True,env=common).strip()
        assert status=='OK 101 '+digest
        a,b=normalize(web),normalize(files)
        content=changed(a,b)
        assert a.keys()==b.keys() and content==(['assets/index.css','assets/m02-dual-entry.js'] if active else [])
        same=sum(web.get(k)==v for k,v in files.items())
        if active:
            for token in ('目标车速','制动停车','m02SpeedPanel'):
                assert token.encode() in b['assets/m02-dual-entry.js'] and token.encode() not in a['assets/m02-dual-entry.js']
            assert b['assets/index.css']==normalize(inventory(m53/'candidate/runner/web'))['assets/index.css']
        else:assert files==web and launcher==boot and same==101
        assert inventory(root)==(expected if active else ref)
        audit=dict(status='PASS',reference=W96,source=tree(inventory(root)),web=digest,webBytes=sum(map(len,files.values())),delta=sha(delta),
                   contentChanges=content,contentDiff=summary(a,b),unchangedByPath=same,referencesOnly=101-same-len(content),
                   flags=len(flags),effective=len(values),observed=obs,exactReverse=not active,tsc=True,files=101,model=MODEL,static=70,
                   runtime=17,runtimeSha256=RUNTIME,launcher=sha(launcher),verified=status,selector='WS_M04_69=1')
        save(out/'result.json',audit)
        print(status,content,flush=True)
    assert inventory(src)==inventory(reverse)==ref and inventory(code)==expected
    assert h(archive)==ZIP96 and inventory(m53/'candidate/coach')==v53 and inventory(m52/'release/on/coach')==v52
    assert inventory(base/'coach')==host and inventory(pub)==fixed
    print("ALL SOURCES AND ORIGINAL ARCHIVE RECHECKED")
if __name__=='__main__':build(*(Path(x).resolve() for x in sys.argv[1:]))

