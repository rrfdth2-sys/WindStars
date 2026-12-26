"""Derive an offline package from the pinned 69 staging scripts and a clean 72 production build."""
from pathlib import Path
import hashlib,subprocess,os,sys,json,zipfile
assert __debug__ and len(sys.argv)==5,'python3 package.py STAGE69 WORK72 NEW_STAGE NEW_ZIP'
os.umask(0o077)
base,work,out,target=[Path(p).resolve() for p in sys.argv[1:]]
assert not target.exists()
def hash_of(b):return hashlib.sha256(b).hexdigest()
def pin(f,h):
    data=f.read_bytes()
    assert hash_of(data)==h,f.name
    return data
def write(f,b):
    if isinstance(b,str):b=b.encode()
    with f.open('xb') as a:a.write(b)
def link(src,dst):
    assert src.is_file() and not src.is_symlink()
    dst.parent.mkdir(parents=True,exist_ok=True)
    os.link(src,dst)
old=json.loads(pin(base/'package-proof.json','7992b51511683dc5fcc3431be41d5f70e276019240130b6c999a55931356956d'))
data={k:pin(base/k,h) for k,h in {**old['tools'],'play.mjs':old['launcherSHA']}.items()}
meta=json.loads((work/'web-coach.json').read_bytes())
web='bde0e6f569601be6164cf39578c14a5366b01a53299fc12ac4786003ea210332'
source='c00e9c8e2dae55065ae75fa74569572ba42495416d79825c020c863b0a35baf0'
assert meta['source']==source and meta['id']=='WindStars-R8-72' and meta['status']=='PASS_BUILD'
assert meta['manifest']==dict(files=100,bytes=28072164,sha256=web)
assert meta['staticIdentical']==70 and meta['worldSourceIdentical'] and meta['graph']==28
recipe=json.loads(pin(work/'recipe.json',meta['recipe']))
assert recipe['flags']==meta['allowList']=={**json.loads((base/'web-coach.json').read_bytes())['allowList'],'VITE_WS_PRIVATE_P0_TRIP_72':'1'}
assert recipe['baseWeb']['sha256']==old['build'] and recipe['patches'][-1]['sha256']=='341e1cf8e996fea61dfbb07adbeebb80c72bf5524bcfea2a3bf12f88059ca951'
assert recipe['mode']=='on' and len(recipe['flags'])==35
assert meta['scope']==30 and meta['entry']['refusedBeforeRead']==6 and meta['typecheck']
assert meta['allowList']['VITE_WS_PRIVATE_P0_WARM59']==meta['allowList']['VITE_WS_PRIVATE_P0_S43_62']=='1'
out.mkdir()
root=out/meta['id']
root.mkdir()
play=data['play.mjs'].decode().replace('R8-69','R8-72').replace(old['build'],web)
assert "join(parent,'WindStars','R8-72','Profile')" in play and 'enable-angle-features' not in play
data['play.mjs']=play.encode()
data['Start-WindStars.cmd']=data['Start-WindStars.cmd'].replace(b'R8-69',b'R8-72')
for k in ['dash.mjs','retest.mjs']:
    s=data[k].decode().replace('R8-69','R8-72').replace('R8-65','R8-69')
    s=s.replace("'69'","'72'").replace("'65'","'69'")
    s=s.replace(old['launcherSHA'],hash_of(data['play.mjs'])).replace(old['build'],web)
    s=s.replace('78b9ad4ab19c476942c7f3f77e6e0d4daf6fa5ff7978bb62a35db7ace4f185be',old['launcherSHA'])
    s=s.replace('d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406',old['build'])
    s=s.replace("if(version==='69'||!record.khr)","if(!record.khr)")
    assert "old?'69':'72'" in s and old['launcherSHA'] in s and hash_of(data['play.mjs']) in s
    data[k]=s.encode()
guide=data['START-HERE.txt'].decode().replace('R8-69','R8-72').replace('R8-65','R8-69').replace(old['build'],web)
guide=guide.replace('只增加银岭客车停稳开门时的局部物理保护。','核验正常客车封门、行驶及回站时的实体门槛和近区碰撞。')
guide=guide.replace('仅在银岭核验通过的静止客车开门时维持近区求解。封门发车、姿态异常或凭据不完整会恢复全量，可能变慢。','身份、范围、速度、占用、锁销或车厢几何异常时恢复全量求解。紧急停车后保持锁门，请用重置车次重新加载。')
guide=guide.replace('同站短测请直接选择「起身」，按提示下车。走离踏板后点击「收起踏板」。可切换观景模式。','选择「驶往东端」。到站后请点「返回银岭」，停稳解锁才能起身。可切换观景模式。')
assert 'R8-72' in guide and 'R8-69' in guide and 'R8-65' not in guide and '驶往东端' in guide
data['START-HERE.txt']=guide.encode()
for name,b in data.items():
    write(out/name,b)
    link(out/name,root/name)
for key,name in [('web-coach.json','web.json'),('web-coach.receipt.json','web.receipt.json'),('web.manifest.json','web.manifest.json')]:
    link(work/key,root/name)
for key in ['web-coach.json','web.manifest.json']:link(work/key,out/key)
for folder,dest in [(work/'web-coach',root/'web'),(base/'WindStars-R8-69/runtime',root/'runtime')]:
    for f in folder.rglob('*'):
        if f.is_file():link(f,dest/f.relative_to(folder))
def run(*args):return subprocess.check_output(args,cwd=out).decode().strip()
for f in root.glob('*.mjs'):run('node','--check',f)
assert run('node',root/'play.mjs','--verify')=='OK 100 '+web
pack=pin(base/'pack.py','92d39f442b30a661a4378eb86bf4d949ff9f998c4b7ae570cf09f6b198a4ef69').decode()
check=pin(base/'check-package.py','fb9289de5e8f058878f913a5e757013aa5fefeba5a829474c40713bfc999e53d').decode()
write(out/'pack.py',pack.replace('R8-69','R8-72').replace('87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f',source))
write(out/'check-package.py',check.replace('28063063','28072164'))
proof=json.loads(run(sys.executable,out/'pack.py',work,target))
assert proof['files']==129 and proof['web']==100 and proof['runtime']==17 and proof['runtimeSHA']==old['runtimeSHA']
proof['launcherSHA']=hash_of(data['play.mjs'])
proof['tools']={k:hash_of(data[k]) for k in old['tools']}
write(out/'package-proof.json',json.dumps(proof,indent=2)+'\n')
print(run(sys.executable,out/'check-package.py',target))
with zipfile.ZipFile(target) as z:
    assert set(z.namelist())=={p.relative_to(out).as_posix() for p in root.rglob('*') if p.is_file()}
    for k in z.namelist():assert z.read(k)==(out/k).read_bytes()
print('PASS',proof['launcherSHA'],web)
