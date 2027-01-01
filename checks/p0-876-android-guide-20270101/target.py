"""Offline target adapter. No application build or network. Only use with a locally approved build and its independent digest.
  target.py seal  CLEAN_SOURCE SEED_PATCH SEED_WEB SEED_MANIFEST NEW_DIRECTORY
  target.py check CLEAN_SOURCE SEED_PATCH FINAL_WEB FINAL_MANIFEST NEW_DIRECTORY TABLE
"""
from pathlib import Path
import os,sys,difflib,json,hashlib,subprocess,shutil,tempfile
if not __debug__:raise RuntimeError('assertions required')
os.umask(0o077)
ROOT=Path(__file__).resolve().parent
FIX=ROOT.parent/'p0-876-unified-source-20270101'/'fixture.mjs'
BASE='e1974c08bdba785d4a2599d4f8e4ab5016b7f95a7024aced96cec6887e9bc947'
SEED='7f14a3e938c58ec0e86b424e1cc6f5da71be0663ea687a6908f18838e4009cbb'
CONTRACT='217ce6cebfd76fbfa965afcde005734100517eed234b61eaa16b3dd285f40fd4'
LIB='src/exploration/fixed-mounts.mjs'
HELP='src/exploration/fixed-mounts.d.mts'
CHANGED=sorted([LIB,HELP,'src/main.ts','src/exploration/wayfinding.ts','tools/m04-69.mjs'])
sha=lambda b:hashlib.sha256(b).hexdigest()
def put(p,b):
    p.parent.mkdir(exist_ok=True,parents=True)
    with p.open('xb')as f:f.write(b)
def write(p,d):put(p,(json.dumps(d,indent=1,sort_keys=True,ensure_ascii=False)+'\n').encode())
def files(p,src=False):
    assert p.is_dir() and not p.is_symlink()
    out={}
    for top in p.iterdir():
        if src and top.name=='node_modules':continue
        assert not top.is_symlink()
        for f in [top]if top.is_file()else top.rglob('*'):
            assert not f.is_symlink()and f.resolve().is_relative_to(p)
            if f.is_file():out[f.relative_to(p).as_posix()]=f.read_bytes()
    return out
def dig(t):
    h=hashlib.sha256()
    for k,v in sorted(t.items()):h.update(k.encode()+b'\0'+v+b'\0')
    return h.hexdigest()
def manifest(t):return sha(json.dumps([dict(name=k,bytes=len(v),sha256=sha(v))for k,v in sorted(t.items())],ensure_ascii=False,separators=(',',':')).encode())
def git(w,b,*args):
    subprocess.run(['git','apply','--no-index','--whitespace=error',*args,'-'],cwd=w,input=b,env={'PATH':os.environ['PATH'],'HOME':str(w),'GIT_CONFIG_NOSYSTEM':'1'},check=True)
def diff(old,updated):
    fragments=[]
    for k in CHANGED:
        before=old.get(k,b'').decode().splitlines(True)
        after=updated[k].decode().splitlines(True)
        fragments+=list(difflib.unified_diff(before,after,fromfile='a/'+k if before else'/dev/null',tofile='b/'+k,n=2))
    return ''.join(fragments).encode()
def apply(old,patch,w):
    assert dig(old)==BASE and len(old)==876
    small={k:old[k]for k in CHANGED if k in old}
    with tempfile.TemporaryDirectory(dir=w)as tmp:
        p=Path(tmp)
        for k,b in small.items():put(p/k,b)
        git(p,patch,'--check');git(p,patch)
        changed=files(p)
        assert sorted(changed)==CHANGED
        git(p,patch,'-R')
        assert files(p)==small
    return old|changed
def fill(seed,data):
    assert dig(seed)==SEED
    obj=json.loads(data)
    assert obj['schema']==1 and obj['contract']==CONTRACT and obj['bytes']==4316556
    assert sha(json.dumps(obj['rows'],separators=(',',':')).encode())=='2477d7756328827744b51067dba5359f5e5a9dbb85d2957e75dbd0fdb4934a8f'
    body=seed[LIB]
    for x,y in [(b'"PENDING_MOUNTS"',json.dumps(data.decode(),ensure_ascii=False).encode()),
        (sha(b'PENDING_MOUNTS').encode(),sha(data).encode())]:
        assert body.count(x)==1;body=body.replace(x,y)
    return seed|{LIB:body}
def main(args):
    if len(args)not in [6,7]:raise SystemExit(__doc__)
    mode,src,patch,web,webhash,out,*more=args
    assert (mode,len(more))in [('seal',0),('check',1)]
    src,patch,web,out=map(lambda p:Path(p).absolute(),[src,patch,web,out])
    assert not out.exists() and not out.is_symlink() and out.parent.is_dir()
    assert not any(out.resolve().is_relative_to(p.resolve())for p in [web,src])
    assert sha(FIX.read_bytes())=='84ff84b08cbf3fdbd14a6840486fa275a5359df21fb40dae147488706ad28a0d'
    assert sha((FIX.parent/'reader.mjs').read_bytes())=='d5fdbc71947658c00dc96cb56d7b5bedd3856e3f532c96b4ba8a87e08ad41f52'
    assert sha((FIX.parent/'sha256.mjs').read_bytes())=='ae8a601995ef76b2a79ef1d24c24a464411d366055c5c098516b1d05ae7b768f'
    assert sha(patch.read_bytes())=='cd89b068e4d68874455d90ecfad138fa72623b01b307cc06ea71f44f74facc9c'
    base=files(src,True)
    assert dig(base)==BASE
    payload=files(web)
    assert len(payload)==101 and manifest(payload)==webhash and len(webhash)==64
    assert manifest({k:v for k,v in payload.items()if k!='index.html'and not k.startswith('assets/')})=='b2997732e85a4262860b20f54244222073d1f97d52fcbb3eb4178c9ba604e091'
    assert sha(payload['assets/index-DEWQLl1Z.css'])=='0782fd90af0540c52cea0f08b3309765547532dba2b5c204b80bdf10b810f514'
    entry,=[k for k in payload if k.startswith('assets/index-')and k.endswith('.js')]
    js=payload[entry]
    assert entry.encode()in payload['index.html'] and CONTRACT.encode()in js and (b'PENDING_MOUNTS'in js)==(mode=='seal')
    assert all(k not in js for k in (b'CPUOnly',b'__snap=',b'__boot='))
    assert subprocess.check_output(['node','-v']).strip()==b'v24.24.0'
    out.mkdir()
    seed=apply(base,patch.read_bytes(),out)
    assert len(seed)==878 and dig(seed)==SEED
    table=out/'mounts.table'
    if mode=='check':
        data=Path(more[0]).read_bytes()
        assert len(data)<8192 and sha(data).encode()in js
        fill(seed,data);put(table,data)
    proof=out/'proof.json'
    with tempfile.TemporaryDirectory(dir=out)as d:
        p=Path(d)
        write(p/'target.json',dict(entry=entry,entrySHA=sha(js)))
        write(p/'source.json',dict(closure=CONTRACT))
        put(p/'target/build/package.json',b'{"type":"module"}')
        # A private, disposable copy containing only module assets and the two fixed switch inputs.
        for k,b in payload.items():
            if k.startswith('assets/'):put(p/'target/build/web'/k,b)
            elif k in ('v01f/return-closed.json','v01f/ridge-tide-site.json'):put(p/'job/public'/k,b)
        subprocess.run(['node','--v8-pool-size=1',FIX,p,'target',p,'generate'if mode=='seal'else'verify',table,proof],
           cwd=p,env=dict(HOME=d,PATH=os.environ['PATH'],LANG='C.UTF-8',UV_THREADPOOL_SIZE='1'),timeout=65,check=True)
    result=json.loads(proof.read_bytes())['proof']
    assert result['hit']==(mode=='check') and result['probe']==(268 if mode=='seal'else 0)
    assert result['blank']=='mine-room' and len(result['boards'])==5
    final=fill(seed,table.read_bytes())
    delta=diff(base,final)
    assert apply(base,delta,out)==final
    put(out/'guide.patch',delta)
    note=dict(base=BASE,seed=SEED,actualSource=dig(seed if mode=='seal'else final),expectedFinal=dig(final),
        web=webhash,entry=sha(js),table=sha(table.read_bytes()),patch=sha(delta),checks=mode,
        publishable= False,status='NEEDS_FINAL_BUILD_AND_CHECK'if mode=='seal'else'TABLE_MATCH_ONLY')
    write(out/'target.json',note);print(json.dumps(note))
if __name__=='__main__':main(sys.argv[1:])
