"""Recover only stages 2 and 3. Private ZIP inputs and a fresh destination."""
from pathlib import Path
import hashlib,subprocess,json,sys,zipfile,os,importlib.util,shutil
if not __debug__:raise RuntimeError("assertions required")
os.umask(0o077)
h=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
read=lambda p: json.loads(p.read_bytes())
def unpack(archive,expected,n,folder,name):
    assert not folder.exists() and h(archive)==expected
    with zipfile.ZipFile(archive) as z:
        assert z.testzip()==None and len(z.namelist())==len(set(z.namelist()))==n
        for i in z.infolist():
            assert i.filename.startswith(name+'/') and '..' not in Path(i.filename).parts and '\\' not in i.filename and ':' not in i.filename
            assert (i.external_attr>>16)&0o170000!=0o120000
        z.extractall(folder)
    return folder/name
def restore(source,delta,dest):
    kit=unpack(source,'69fe680176b17da747951c5c1ed54273384cc5cddac0015df4f40c69a6ffaafe',4211,dest/'kit','WindStars-Mirror-K-870-Source-20261231-Private')
    d=unpack(delta,'d31bc797e7a27c3400b99688c434b01d98f08c2baa578142b0f8281015b8f8a4',10,dest/'delta','WindStars-454818c-Delta-Only')
    assert h(kit/'bundle.json')=='a58fb6cbecfb661c4cea92cbe97cee9fad99f69587183769d2829af4cc97668e'
    assert h(d/'plan.json')=='61e72c3621fa74eeaedc53d9098e9b22746ee41e8388e1f52143a96496b05aa5'
    assert h(d/'recover.py')=='63c977ff7d2058d8f9f5ac6f58d930a043f8a305b774c53ae9c8fb35f0ed76eb'
    subprocess.run([sys.executable,'-B','verify870.py'],cwd=kit,check=True)
    spec=importlib.util.spec_from_file_location('recover',d/'recover.py')
    rc=importlib.util.module_from_spec(spec);spec.loader.exec_module(rc)
    m,art=rc.config()
    orig=kit/'source/coach'
    assert rc.inspect_source(orig,m)[0]==1 and h(kit/'source/flags.json')==m['flags']
    expected=read(kit/'bundle.json')
    for k in expected['executables']:
        f=kit/k
        assert k.startswith('source/coach/node_modules/') and h(f)==expected['hashes'][k]
        f.chmod(f.stat().st_mode|0o100)
    src=orig
    reports=[]
    for i,name in [(2,'front'),(3,'seat')]:
        working=dest/name;working.mkdir()
        dst=working/'coach'; s=m['stages'][i]
        rc.restore(src,dst,m,s['id'])
        prev,old=rc.inspect_source(src,m);new,now=rc.inspect_source(dst,m)
        assert prev==i-1 and new==i
        changed=sorted(k for k in old.keys()|now.keys() if old.get(k)!=now.get(k))
        assert changed==sorted(s['changes'])
        for k in changed:assert dict(before=rc.sha(old[k]),after=rc.sha(now[k]))==s['changes'][k]
        assert h(kit/'source/flags.json')==m['flags']
        shutil.copyfile(kit/'source/flags.json',working/'flags.json')
        (dst/'node_modules').symlink_to(orig/'node_modules',target_is_directory=True)
        reports.append(dict(commit=s['id'],source=rc.digest(now),files=len(now),pins=s['pins'],patch=s['sha256'],changed=changed,reverseAndReplay=True))
        src=dst
    assert rc.inspect_source(orig,m)[0]==1 and rc.inspect_source(dest/'front/coach',m)[0]==2
    r=dict(archives=[h(source),h(delta)],original=m['stages'][1]['tree'],unchanged=True,firstPatchApplied=False,stages=reports,
           flagFile=m['flags'],flagCount=len(read(kit/'source/flags.json')),assets=len(art),newTrackM=0,scope='Source recovery only')
    with (dest/'recovery.json').open('x') as f:json.dump(r,f,indent=2);f.write('\n')
    print('PASS source 3771d1c > e9b6591 > 454818c')
if __name__=='__main__':restore(*(Path(x).resolve() for x in sys.argv[1:]))
