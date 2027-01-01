"""Stage just the delivery Web tree in a private temporary RAM directory shared by one sequential run."""
import json,os,sys,hashlib,subprocess,zipfile,tempfile,shutil,time
from pathlib import Path
if not __debug__:raise RuntimeError("assertions required")
os.umask(0o077)
base=Path(__file__).resolve().parent
archive,helpers,three,out=map(lambda v:Path(v).resolve(),sys.argv[1:5])
modes=sys.argv[5] if len(sys.argv)>5 else 'A'
assert modes in ('A','B','ABA','BAB','BA')
early=sys.argv[6:]==['--first']
assert early or not sys.argv[6:]
stamp=json.loads((base/'source.json').read_bytes())
with archive.open('rb')as f:assert hashlib.file_digest(f,'sha256').hexdigest()==stamp['archive']
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha((helpers/'host.py').read_bytes())=='0637817062ac7033c36ecce90ae61fb3669b8329d6aaeb8dae9d8a3b4c61a5ff'
assert sha((helpers/'qa-trace.json').read_bytes())=='d3a2552b81f988b3af7aa51c5d3482ea279f980d8b1fd7e61f8b73419d51f033'
assert shutil.disk_usage('/tmp').free>128*1024*1024
out.mkdir(exist_ok=False)
with tempfile.TemporaryDirectory(dir='/tmp',prefix='ws-land876-')as folder:
    tmp=Path(folder)
    assert tmp.stat().st_mode&0o077==0
    pref='WindStars-K876-DryBank-Private-20261231/web/'
    paths=[]
    with zipfile.ZipFile(archive)as z:
        for k in sorted(z.namelist()):
            if not k.startswith(pref)or k.endswith('/'):continue
            name=k[len(pref):]
            p=tmp/'web'/name
            assert p.resolve().is_relative_to(tmp/'web')
            data=z.read(k)
            paths.append(dict(name=name,bytes=len(data),sha256=sha(data)))
            p.parent.mkdir(parents=True,exist_ok=True)
            with p.open('xb')as f:f.write(data)
    assert len(paths)==101 and sha(json.dumps(paths,ensure_ascii=False,separators=(',',':')).encode())==stamp['web']
    dom=tmp/'description'
    r=subprocess.run([sys.executable,'-B',helpers/'host.py',tmp,dom],check=True,capture_output=True)
    assert json.loads(r.stdout)['tags']==177
    (dom/'dom.json').rename(tmp/'dom.json')
    info=dict(web=stamp['web'],files=len(paths),bytes=sum(f['bytes']for f in paths),modes=modes,
              runner=sha((base/'boot.mjs').read_bytes()),proof=sha((base/'physical.mjs').read_bytes()),
              overlay=sha((base/'overlay.mjs').read_bytes()),dom=sha((tmp/'dom.json').read_bytes()),runs=[])
    if early: info['early']=sha((base/'turn.mjs').read_bytes())
    runner=base/('turn.mjs'if early else 'boot.mjs')
    for j,mode in enumerate(modes):
        name=mode+str(j+1)
        print('entry',name,flush=True)
        start=time.monotonic()
        p=subprocess.run(['node','--max-old-space-size=3120','--v8-pool-size=1',runner,tmp,three,helpers,out/(name+'.json'),mode],timeout=125)
        info['runs'].append([name,p.returncode,round(time.monotonic()-start,3)])
        if p.returncode:break
info['temporaryRetired']=not tmp.exists()
(out/'session.json').write_text(json.dumps(info,indent=1)+'\n')
print(json.dumps(info),flush=True)
assert p.returncode==0
