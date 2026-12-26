"""Check exact Web and source bytes from four private inputs. Export only counts and known module hashes."""
import hashlib,json,sys,re
from pathlib import Path
assert __debug__ and len(sys.argv)==6,'python3 inventory.py WORK65 WORK69 WORK_GATE_ONLY WORK_OFF NEW_JSON'
base,on,gate,off,dest=map(Path,sys.argv[1:])
here=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def read(p):return json.loads(p.read_bytes())
def inventory(w):
    meta=read(w/'web-coach.json')
    receipt=read(w/'web-coach.receipt.json')
    assert sha((w/'web-coach.receipt.json').read_bytes())==meta['receipt']
    root=w/'web-coach'
    files={f.relative_to(root).as_posix():f.read_bytes() for f in root.rglob('*') if f.is_file()}
    items=[dict(name=k,bytes=len(files[k]),sha256=sha(files[k])) for k in sorted(files)]
    blob=json.dumps(items,separators=(',',':'),ensure_ascii=False).encode()
    assert blob==(w/'web.manifest.json').read_bytes()
    assert meta['manifest']==receipt['result']==dict(files=100,bytes=sum(map(len,files.values())),sha256=sha(blob))
    chunks={re.sub(r'-[\w-]{8}\.js$','.js',k):v for k,v in files.items() if k.startswith('assets/') and k.endswith('.js')}
    assert len(chunks)==meta['graph']==28
    tree=read(w/'source.manifest.json')
    digest=hashlib.sha256()
    for name,value in sorted(tree.items()):
        f=w/'coach'/name
        assert not f.is_symlink()
        b=f.read_bytes()
        assert sha(b)==value
        digest.update(name.encode()+b'\0'+b+b'\0')
    assert digest.hexdigest()==meta['source']
    return meta,receipt,files,chunks,tree
orig,world,files,scripts,src=inventory(base)
assert orig['source']=='e7e760101cc69290c3f646a91bc1e2a87b6508b70a48a72b2c2396f2835f9e3d'
assert orig['manifest']['sha256']=='d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406'
fixed=lambda data:{k:v for k,v in data.items() if not k.startswith('assets/') and k!='index.html'}
assert len(fixed(files))==70
before_assets={k:v for k,v in files.items() if not k.endswith(('.js','.html'))}
protected=['assets/'+k+'.js' for k in ['p0-warm59','dock-sweep','p0-terrain59','rapier-wasm','three']]
rows={}
for mode,folder in [('on',on),('gate-only',gate),('off',off)]:
    meta,receipt,items,chunks,tree=inventory(folder)
    check=read(here/(mode+'.json'))
    assert check['manifest']==meta['manifest'] and check['buildSource']==meta['source']
    assert receipt['source']==world['source'] and fixed(items)==fixed(files)
    assert meta['allowList']=={**orig['allowList'],**({'VITE_WS_PRIVATE_P0_COACH_67':'1'} if mode=='on' else {})}
    assert meta['entry']==orig['entry'] and meta['owners']==orig['owners']
    assert before_assets=={k:v for k,v in items.items() if not k.endswith(('.js','.html'))}
    assert chunks.keys()==scripts.keys()
    for k in protected:assert scripts[k]==chunks[k]
    assert (b'unproved coach' in b''.join(chunks.values())) == (mode=='on')
    assert (b'__p0Coach67' in b''.join(chunks.values())) == (mode=='on')
    assert b'__p0CoachView67' not in b''.join(chunks.values())
    assert sum(v.count(b'.queueSurface59(') for v in chunks.values())==1
    assert len(src)==848
    diff=[k for k in sorted(tree.keys()|src.keys()) if tree.get(k)!=src.get(k)]
    if mode=='off':
        assert meta['manifest']==orig['manifest'] and receipt==world and items==files and tree==src
    else:
        assert len(tree)==849 and diff==[r['path'] for r in read(here/'source.json')['paths']]
        assert sum((folder/'coach'/k).samefile(base/'coach'/k) for k in src)==845
    rows[mode]=dict(web=meta['manifest']['sha256'],identicalByName=sum(v==files.get(k) for k,v in items.items()),
        sizeDelta=meta['manifest']['bytes']-orig['manifest']['bytes'],sourceChanges=len(diff),sameFixed=70,sameWorldSource=True,
        identicalNonScriptExcludingHTML=len(before_assets),exactRollback=mode=='off')
    assert rows[mode]['identicalByName']==check['sameWebBytesByName']
out=dict(base=orig['manifest']['sha256'],sameCoreChunks={k:sha(scripts[k]) for k in protected},runs=rows)
with dest.open('x') as f:json.dump(out,f,indent=2);f.write('\n')
print('PASS',rows)
