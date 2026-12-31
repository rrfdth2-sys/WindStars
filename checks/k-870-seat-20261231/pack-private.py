"""Build an offline private source archive, excluding user data, build caches and credentials."""
import sys,os,hashlib,json,zipfile,stat,re,shutil
from pathlib import Path,PurePosixPath
if not __debug__:raise RuntimeError()
os.umask(0o077)
def sha(b):return hashlib.sha256(b).hexdigest()
def h(p):return sha(p.read_bytes())
def j(p):return json.loads(p.read_bytes())
def write_json(x):return (json.dumps(x,indent=2,ensure_ascii=False)+'\n').encode()
def add(tab,name,p):
    assert name not in tab and p.is_file() and not p.is_symlink(),name
    assert not PurePosixPath(name).is_absolute() and not any(k in ('..','.env','.git','Profile','Default','userdata','saves','.cache','.npmrc','.vite-temp','.ssh','__pycache__') for k in PurePosixPath(name).parts),name
    assert ':' not in name and '\\' not in name
    assert not re.search(r'(?i)\.(apk|keystore|jks|pfx|pem|priv|key|p12|pyc)$',name),name
    tab[name]=p
def tree(tab,prefix,p,skip=()):
    for d,dirs,files in os.walk(p):
        if Path(d)==p:dirs[:]=[n for n in dirs if n not in skip]
        for k in dirs+files:assert not (Path(d)/k).is_symlink()
        for k in files:
            f=Path(d)/k;add(tab,prefix+f.relative_to(p).as_posix(),f)
def store_file(z,name,b,exe=False):
    entry=zipfile.ZipInfo(name,(2026,12,31,0,0,0));entry.external_attr=(0o100700 if exe else 0o100600)<<16
    z.writestr(entry,b,compress_type=zipfile.ZIP_DEFLATED,compresslevel=4)
def archive(target,tab,prefix,lock=True):
    meta=dict(label=prefix,files={},executables=[])
    with zipfile.ZipFile(target,'x') as z:
        for k,p in sorted(tab.items()):
            data=p.read_bytes()
            assert not re.search(rb'-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----|github_pat_[0-9A-Za-z_]{30}|ghp_[0-9A-Za-z]{35}|(?<![a-zA-Z0-9+/])AKIA[0-9A-Z]{16}(?![a-zA-Z0-9+/])',data),k
            exe=k.startswith('node_modules/') and bool(p.stat().st_mode&0o111)
            if exe:meta['executables'].append(k)
            meta['files'][k]=sha(data)
            store_file(z,prefix+'/'+k,data,exe)
        if lock:store_file(z,prefix+'/bundle.json',write_json(meta))
    with zipfile.ZipFile(target) as z:
        assert z.testzip()==None and len(set(z.namelist()))==len(z.namelist())==len(tab)+int(lock)
        assert all(sha(z.read(prefix+'/'+k))==d for k,d in meta['files'].items())
        if lock:assert json.loads(z.read(prefix+'/bundle.json'))==meta
    info=dict(filename=target.name,bytes=target.stat().st_size,sha256=h(target),entries=len(tab)+int(lock),memberListSHA256=sha(write_json(meta)))
    print(info,flush=True);return info
def pack(v,a,s,app):
    out=v/'delivery';b=v/'front';w=v/'seat';f=v/'four';tab={}
    for t,p,n in [('seat',w,870),('front',b,870),('Four',f/'Four',857)]:
        tree(tab,t+'/coach/',p/'coach',('node_modules',))
        assert sum(k.startswith(t+'/coach/')for k in tab)==n
        add(tab,t+'/flags.json',p/'flags.json')
    assert h(s/'bundle.json')=='a58fb6cbecfb661c4cea92cbe97cee9fad99f69587183769d2829af4cc97668e'
    modules=0;lock=j(s/'bundle.json')
    for k,d in lock['hashes'].items():
        if not k.startswith('source/coach/node_modules/'):continue
        p=s/k;assert h(p)==d
        add(tab,k.removeprefix('source/coach/'),p)
        assert bool(p.stat().st_mode&0o111)==(k in lock['executables'])
        modules+=1
    assert modules==3234
    for k in ['inputs','ref','webA/runner']:tree(tab,k+'/',f/k)
    assert sum(k.startswith('webA/runner/web/') for k in tab)==101
    for k in ['compile.py','profile.py']:add(tab,'tools/'+k,a/k)
    add(tab,'tools/build128.py',s/'historical/build128.py')
    for k in ['front.json','delta.json']:add(tab,'expected/'+k,v/'up'/k)
    for k in ['host.json','recovery.json','front-actual.json','seat-actual.json','four.json']:add(tab,'expected/'+k,a/k)
    z=v/'delta/WindStars-454818c-Delta-Only'
    add(tab,'expected/assets.json',z/'assets.json')
    for k in ['plan.json','02-front.patch','03-seat.patch']:add(tab,'provenance/'+k,z/k)
    for k in ['front','seat']:
        for r in ['observed.json','manifest.json','runner/play.mjs','runner/Play-High.cmd']:
            add(tab,'expected/'+k+'/'+r,v/k/'web1'/r)
    add(tab,'expected/isolated-play.mjs',app/'play.mjs')
    add(tab,'PLAY.zh-CN.txt',app/'PLAY.zh-CN.txt')
    add(tab,'rebuild.py',a/'rebuild.py')
    add(tab,'README.zh-CN.txt',v/'kit-instructions.txt')
    name='WindStars-Mirror-K-454818c-Offline-Private-20261231'
    info=archive(out/(name+'.zip'),tab,name)
    info.update(seatSource=870,frontSource=870,fourReference=857,dependencies=modules,static=70,webReference=101,runtime=17,playerData=False)
    (v/'kit-archive.json').write_bytes(write_json(info))
if __name__=='__main__':pack(*(Path(k).resolve() for k in sys.argv[1:]))
