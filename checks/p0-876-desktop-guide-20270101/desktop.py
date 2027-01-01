"""Two locked desktop builds. All source edits, transient dependency metadata and outputs are in a fresh tree."""
from pathlib import Path
import sys,os,json,hashlib,re,subprocess,shutil
if not __debug__:raise RuntimeError('enable assertions')
os.umask(0o077)
here=Path(__file__).resolve().parent
other=here.parent/'p0-876-android-guide-20270101'
h=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert h(other/'target.py')=='f92434fe0c985a485baa985e52f95cadb0f947b04063f50715257679984bf935'
sys.path.insert(0,str(other))
from target import sha,write,put,files,dig,manifest,apply,BASE,SEED,CONTRACT,CHANGED,LIB,HELP
read=lambda p:json.loads(p.read_bytes())
terrain,dev,delta,out=[Path(a).absolute()for a in sys.argv[1:]]
assert not out.exists() and not out.is_symlink() and out.parent.is_dir()
assert not any(out.resolve().is_relative_to(x.resolve())for x in [terrain,dev])
assert h(delta)=='cd89b068e4d68874455d90ecfad138fa72623b01b307cc06ea71f44f74facc9c'
assert h(terrain/'launcher.json')=='82746521874993007b40cb6cc1a75f8240df03fed4f4c7711ce238d8e3060c56'
assert h(terrain/'files.json')=='5bd72a5832ad18b521ff1334e0a6ac3292bc6c7e3422991fd8e85965010eda79'
assert h(dev/'SHA256SUMS')=='32da9a8a3c165830942ed0890b7beaca89894ec4060f6914d32a7b5ef55176f1'
base=terrain/'source/coach'
parent=terrain/'WindStars-DryBank-Complete-Terrain-20270101'
app=read(terrain/'launcher.json')
assert app['source']==BASE and app['web']=='0422212c037701cba183826049e1f759498144af41b561bfd7d8882b89f4dd56'
original=files(base,True);prior=files(parent)
assert dig(original)==BASE and len(original)==876 and len(prior)==121
assert {k:sha(b)for k,b in prior.items()}==read(terrain/'files.json')
assert manifest(files(parent/'web'))==app['web']
kit=dev/'kit';libs=terrain/'node_modules';builder=kit/'tools/build128.py'
assert h(builder)=='6e7d609d5973b0c2f2be51ea4a70f2582a4aaf4d53795c57ae3696d3276de224'
def inputs():
    hashes={}
    for line in (dev/'SHA256SUMS').read_text().splitlines():
        expected,k=line.split('  ',1)
        if not k.startswith('kit/'):continue
        p=libs/k[len('kit/node_modules/'):] if k.startswith('kit/node_modules/')else dev/k
        assert p.is_file()and not p.is_symlink()and h(p)==expected,k
        hashes[k]=expected
    assert len([k for k in hashes if k.startswith('kit/node_modules/')])==3234
    return len(hashes)
kitCount=inputs()
assert h(terrain/'source/flags.json')=='c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1'
assert h(terrain/'production/observed.json')=='93ffd64a18bb4acece1d0fad05c87780ea06636131bd0db242c9667d2330bcb2'
observed=read(terrain/'production/observed.json')
assert shutil.disk_usage(out.parent).free>150*1048576
out.mkdir()
env=dict(HOME=str(out),PATH=os.environ['PATH'],TMPDIR=str(out),LANG='C.UTF-8',GIT_CONFIG_NOSYSTEM='1',PYTHONDONTWRITEBYTECODE='1')
def run(*cmd,cwd=out):
    x=subprocess.run(cmd,cwd=cwd,env=env,timeout=240,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
    if x.returncode:print(x.stdout[-1150:]);raise RuntimeError('return '+str(x.returncode))
    return x.stdout.strip()
def pins(v):return json.loads(v['tools/m04-69.mjs'].split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])['files']
initial=pins(original)
assert len(initial)==102 and all(sha(original[k])==v for k,v in initial.items())
def build(name,patch,target):
    dest=out/name;dest.mkdir()
    game=dest/'source';src=game/'coach';built=dest/'production'
    tree=apply(original,patch.read_bytes(),dest)
    assert dig(tree)==target and len(tree)==878
    assert sorted(k for k in tree if tree[k]!=original.get(k))==CHANGED
    locks=pins(tree)
    assert sorted(k for k in initial if initial[k]!=locks[k])==['src/exploration/wayfinding.ts','src/main.ts']
    assert len(locks)==len(initial)and all(sha(tree[k])==v for k,v in locks.items())
    for k,v in tree.items():put(src/k,v)
    put(game/'flags.json',(terrain/'source/flags.json').read_bytes())
    modules=src/'node_modules';modules.mkdir()
    for p in libs.iterdir():
        if not p.name.startswith('.vite'):(modules/p.name).symlink_to(p,target_is_directory=p.is_dir())
    print('input',name,target,'patch',h(patch),flush=True)
    run(sys.executable,'-B',builder,kit/'Four',game,kit/'inputs',terrain/'public',kit/'ref',kit/'webA/runner',built)
    data=read(built/'proof.json');obs=read(built/'observed.json')
    assert data['source']==target and data['sourceFiles']==878 and not data['flagsAdded']
    assert data['pins']==102 and data['typecheck'] and data['effective']==57
    assert data['storage']==30 and data['rejected']==6 and data['identicalAssets']==70 and data['entries']==101
    assert obs.keys()==observed.keys() and [k for k in obs if obs[k]!=observed[k]]==['transformedMain']
    assert obs['transformedMain']=='d268dbc124ba438538e918c63009840a80b2f5da7dec7d7d993fedc860802c07'
    assert obs['chunks']==obs['reachable']==29
    web=built/'runner/web'
    t=files(web)
    assert manifest(t)==data['manifest']and h(web/app['css'])==sha(prior['web/'+app['css']])
    assert {f'web/{k}':v for k,v in t.items()if not k.startswith('assets/')and k!='index.html'}.items()<=prior.items()
    index,=[k for k in t if k.startswith('assets/index-')and k.endswith('.js')]
    js=t[index]
    assert CONTRACT.encode()in js and (b'PENDING_MOUNTS'in js)==(name=='seed')
    assert all(k not in js for k in [b'D876-A05',b'windstars.drybank876.trace',b'CPUOnly',b'globalThis.__snap=',b'globalThis.__boot='])
    assert files(src,True)==tree
    result={k:data[k]for k in ['source','sourceFiles','pins','effective','storage','rejected','entries','identicalAssets','typecheck','runtime','flagsAdded','manifest','verified','elapsedS']}
    result.update(index=index,indexSHA=sha(js),css=app['css'],cssSHA=h(web/app['css']),observer=h(built/'observed.json'),transformedMain=obs['transformedMain'],chunks=obs['chunks'],reachable=obs['reachable'],direct=True,changes={k:sha(tree[k])for k in CHANGED},originalsUnchanged=873,rollbackProof=True)
    write(dest/'build.json',result)
    print('built',name,data['manifest'],flush=True)
    return web,result
ws,s=build('seed',delta,SEED)
def inspect(name,web,info,*extra):
    p=out/name
    print(run(sys.executable,'-B',other/'target.py',name,base,delta,web,info['manifest'],p,*extra),flush=True)
    return read(p/'target.json')
seed=inspect('seal',ws,s)
wf,b=build('final',out/'seal/guide.patch',seed['expectedFinal'])
proof=inspect('check',wf,b,out/'seal/mounts.table')
assert proof['actualSource']==proof['expectedFinal']==seed['expectedFinal']
assert proof['patch']==seed['patch'] and proof['table']==seed['table']
assert (out/'seal/guide.patch').read_bytes()==(out/'check/guide.patch').read_bytes()
assert (out/'seal/mounts.table').read_bytes()==(out/'check/mounts.table').read_bytes()
assert proof['table'].encode()in (wf/b['index']).read_bytes()
player=out/'WindStars-DryBank-Terrain-Guide-QA'
player.mkdir()
for folder in ['runtime','web']:shutil.copytree(wf.parent/folder,player/folder,copy_function=os.link)
for k in ['Play-High.cmd','desktop-save.mjs']:put(player/k,prior[k])
pname='R8-63-127K-DryBank-DesktopGuide-QA-20270101'
raw=prior['play.mjs'].decode()
oldfp=re.search("const fingerprint='([0-9a-f]{64})';",raw)[1]
assert raw.count(app['profile'])==raw.count(app['web'])==raw.count(oldfp)==1 and sha(raw.replace(oldfp,'0'*64).encode())==oldfp
new=raw.replace(app['profile'],pname).replace(app['web'],b['manifest']).replace(oldfp,'0'*64)
assert new.count('0'*64)==1
fp=sha(new.encode())
new=new.replace('0'*64,fp)
assert new.replace(pname,app['profile']).replace(fp,oldfp).replace(b['manifest'],app['web'])==raw
put(player/'play.mjs',new.encode())
assert run('node','play.mjs','--verify',cwd=player)=='OK 101 '+b['manifest']
current=files(player)
assert len(current)==121 and all(current[k]==v for k,v in prior.items()if k!='play.mjs'and not k.startswith('web/'))
status=app|dict(source=b['source'],web=b['manifest'],index=b['index'],launcher=sha(new.encode()),profile=pname)
write(out/'launcher.json',status)
write(out/'files.json',{k:sha(v)for k,v in current.items()})
assert files(parent)==prior and files(base,True)==original and inputs()==kitCount
print('Verified desktop target',b['source'],b['manifest'],status['launcher'],kitCount,flush=True)
