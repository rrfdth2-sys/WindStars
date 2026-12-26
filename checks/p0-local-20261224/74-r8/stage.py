"""Derive an offline package from the pinned 69 staging scripts and a clean 74 production build."""
from pathlib import Path
import hashlib,subprocess,os,sys,json,zipfile
assert __debug__ and len(sys.argv)==4,'python3 package.py STAGE69 WORK74 NEW_STAGE'
os.umask(0o077)
base,work,out=[Path(p).resolve() for p in sys.argv[1:]]
assert not out.exists()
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
web='ba6c4e6a1a4d994852d76faacaa1f4b32c944d1bada472ce795e64340bfb315c'
source='a55c115c8e6ac52acb87299bdbe30b0145c6a5838a547cbe60f3321b6bf1619a'
assert meta['source']==source and meta['id']=='WindStars-R8-74' and meta['status']=='PASS_BUILD'
assert meta['manifest']==dict(files=100,bytes=28064853,sha256=web)
assert meta['staticIdentical']==70 and meta['worldSourceIdentical'] and meta['graph']==28
recipe=json.loads(pin(work/'recipe.json',meta['recipe']))
assert recipe['flags']==meta['allowList']=={**json.loads((base/'web-coach.json').read_bytes())['allowList'],'VITE_WS_PRIVATE_P0_STATIC_74':'1'}
assert recipe['baseWeb']['sha256']==old['build'] and recipe['patches'][-1]['sha256']=='48a75cc34f7e17f0d19788524d98e1856b6d349c9bd5e1c419e85c690821687b'
assert recipe['mode']=='on' and len(recipe['flags'])==35
assert meta['scope']==30 and meta['entry']['refusedBeforeRead']==6 and meta['typecheck']
assert meta['allowList']['VITE_WS_PRIVATE_P0_WARM59']==meta['allowList']['VITE_WS_PRIVATE_P0_S43_62']=='1'
out.mkdir()
root=out/meta['id']
root.mkdir()
play=data['play.mjs'].decode().replace('R8-69','R8-74').replace(old['build'],web)
assert "join(parent,'WindStars','R8-74','Profile')" in play and 'enable-angle-features' not in play
data['play.mjs']=play.encode()
data['Start-WindStars.cmd']=data['Start-WindStars.cmd'].replace(b'R8-69',b'R8-74')
for k in ['dash.mjs','retest.mjs']:
    s=data[k].decode().replace('R8-69','R8-74').replace('R8-65','R8-69')
    s=s.replace("'69'","'74'").replace("'65'","'69'")
    s=s.replace(old['launcherSHA'],hash_of(data['play.mjs'])).replace(old['build'],web)
    s=s.replace('78b9ad4ab19c476942c7f3f77e6e0d4daf6fa5ff7978bb62a35db7ace4f185be',old['launcherSHA'])
    s=s.replace('d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406',old['build'])
    s=s.replace("if(version==='69'||!record.khr)","if(!record.khr)")
    assert "old?'69':'74'" in s and old['launcherSHA'] in s and hash_of(data['play.mjs']) in s
    data[k]=s.encode()
data={k:data[k] for k in ['play.mjs','Start-WindStars.cmd','dash.mjs','Check-Q2.cmd']}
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
proof=dict(build=web,launcherSHA=hash_of(data['play.mjs']),dash=hash_of(data['dash.mjs']),runtimeSHA=old['runtimeSHA'],web=100,verified=True,base=old['build'])
write(out/'package-proof.json',json.dumps(proof,indent=2)+'\n')
print(json.dumps(proof))
