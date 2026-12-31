"""Replay the recovered D source. Inputs must already be private, local and pinned.
Usage: python3 -B build.py source reference recipe observe.mjs FRESH_DIRECTORY
No prebuilt HTML/bundles are used as build inputs.
"""
from pathlib import Path
import hashlib,json,os,subprocess,sys,shutil
if not __debug__:raise RuntimeError("Python assertions required")
os.umask(0o077)
def sha(b):return hashlib.sha256(b).hexdigest()
def h(p):return sha(p.read_bytes())
def j(p):return json.loads(p.read_bytes())
def save(p,x):
    with p.open("x") as f:json.dump(x,f,indent=2,ensure_ascii=False);f.write('\n')
def inventory(root):
    m=hashlib.sha256();rows=[]
    for p in sorted((x for x in root.rglob('*') if 'node_modules' not in x.relative_to(root).parts and x.is_file()),key=lambda x:x.relative_to(root).as_posix()):
        assert not p.is_symlink()
        k=p.relative_to(root).as_posix();b=p.read_bytes();m.update(k.encode()+b'\0'+b+b'\0')
        rows.append(dict(name=k,bytes=len(b),sha256=sha(b)))
    return m.hexdigest(),rows
def put(p,q):
    assert p.is_file() and not p.is_symlink() and not q.exists()
    q.parent.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(p,q)
def env(out):
    return dict(PATH=os.environ["PATH"],HOME=str(out),LANG="C.UTF-8",GOMAXPROCS="2",OPENBLAS_NUM_THREADS="1",OMP_NUM_THREADS="1")
def environment(root,out,pkg,src,flags):
    disk=src/'inputs/field-habitat-v1/districts.json';flora=src/'inputs/flora.json'
    assert h(disk)=='5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4'
    assert h(flora)=='6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c'
    venv={**env(out),**flags,'WS_M04_69':'1','NODE_ENV':'production','WS_M02_DISTRICTS':str(disk),
      'WS_M02_DISTRICT_SHA256':h(disk),'WS_M02_PUBLIC':str(out/'public'),'WS_PRIVATE_C03_MODEL':str(pkg/'web/liora.glb'),
      'WS_U01_FLORA_INSTANCES':str(flora),'WS_U01_FLORA_SHA256':h(flora),
      'WS_U01_RETURN_COLD':h(pkg/'web/v01f/return-closed.json'),'WS_M02_SHAFT_PIN':h(pkg/'web/v01f/ridge-tide-site.json'),
      'WS_U01_RETURN_MOUTH_PILOT':'lap'}
    for k in 'M02_UNIFIED M02_DUAL M02_THROUGH U01_JOINT U01_G U01_REGIONAL U01_NORTH U01_SIGHT U01_V2_COPY U01_G_MANUAL_LIFT U01_G_S43'.split():venv['WS_'+k]='1'
    assert not list(root.glob('.env*'))
    return venv
def start(root,out,pkg,src):
    out.mkdir(exist_ok=False)
    assert h(pkg/'web.manifest.json')=='1a5fb7e36a3aa8503f0ff1af2db5cba9ce900fa02b7c45e38bee1a73de10b85e'
    assert h(src/'recipe.json')=='ddb196216162d709f2f1c582aaf5440b42f73c7e8ad45ac09856a6d355d5d519'
    assert subprocess.check_output(['node','--version'],env=env(out)).strip()==b'v24.24.0'
    recipe=j(src/'recipe.json')
    for name,v in recipe['versions'].items():assert j(root/'node_modules'/name/'package.json')['version']==v,name
    for name,v in recipe['pinnedThree'].items():assert h(root/'node_modules/three'/name)==v
    orig=j(pkg/'web.manifest.json')
    fixed=[i for i in orig if not i['name'].startswith('assets/') and i['name']!='index.html']
    assert len(fixed)==70 and len(orig)==101
    for m in fixed:
        p=pkg/'web'/m['name'];assert h(p)==m['sha256'];put(p,out/'public'/m['name'])
    return recipe,orig,fixed
def main(source,pkg,src,observer,out):
    root=source/'coach';recipe,orig,fixed=start(root,out,pkg,src)
    s,rows=inventory(root)
    assert s=='103010a000a17d357c240f6bba68414efe27bf473e230861b9af0ddae68a8488' and len(rows)==852
    assert h(observer)=='ec261255cd8d724178e87f848675fe942e2f41f8bc2385918b13e09862ec041a'
    flags=recipe['flags'];assert len(flags)==34 and all(v=='1' for v in flags.values())
    proof=json.loads((root/'tools/m04-69.mjs').read_text().split('const proof=')[1].split('\nfunction attachRidge')[0])
    for k,v in proof['files'].items():assert h(root/k)==v,k
    save(out/'source.manifest.json',rows);save(out/'flags.json',flags)
    venv=environment(root,out,pkg,src,flags)
    subprocess.run(['node','node_modules/typescript/bin/tsc','--noEmit','--pretty','false'],cwd=root,env=env(out),check=True)
    subprocess.run(['node',str(observer),str(out),str(out/'flags.json'),'A'],cwd=root,env=venv,check=True)
    obs=j(out/'observed.json')
    assert obs['flags']==flags and obs['config']==h(root/'vite.m02-world.config.ts')
    assert obs['mainVisits']==obs['m04Plugins']==1 and obs['storageTests']==30 and obs['rejectedBeforeRead']==6
    assert obs['reachable']==obs['chunks']==29
    for m in fixed:put(pkg/'web'/m['name'],out/'web'/m['name'])
    _,files=inventory(out/'web')
    assert files==orig,[(i['name'],i['sha256']) for i in files if i not in orig]
    digest=sha(json.dumps(files,separators=(',',':')).encode())
    assert digest=='6306e2c92ceeb58afcafb48e907a004604f6ceb8d1e72b531671c0e893af7d56'
    save(out/'web.manifest.json',files)
    for k in ['Start-WindStars.cmd','play.mjs']:put(pkg/k,out/k)
    assert h(out/'play.mjs')=='3309d2f752e70a01d0d1be2a591ef3dbe0addb8d7d5ed44ac2c976a595deea2c'
    shutil.copytree(pkg/'runtime',out/'runtime')
    validate=subprocess.check_output(['node','play.mjs','--verify'],cwd=out,env=env(out)).decode().strip()
    assert validate=='OK 101 '+digest
    assert inventory(root)==(s,rows)
    report=dict(stage='D852 baseline recompile only',source=s,files=len(rows),dependencies=recipe['versions'],node='24.24.0',
      sourceChecks=len(proof['files']),observer=h(observer),flags=len(flags),fixed=len(fixed),htmlAndChunks=31,
      web=digest,referenceMatches=len(files),tsc='PASS',launcher=validate,
      observation={k:obs[k] for k in ['mainVisits','m04Plugins','reachable','storageTests','rejectedBeforeRead']},
      runtime='NOT RUN at this stage',Android='NOT RUN',newTrackMeters=0)
    save(out/'stage1.json',report);print(validate)
if __name__=='__main__':main(*(Path(x).resolve() for x in sys.argv[1:]))
