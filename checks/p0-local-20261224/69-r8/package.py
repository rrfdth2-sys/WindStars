"""Derive an offline package from the pinned 65 staging scripts and a clean 69 production build."""
from pathlib import Path
import hashlib,subprocess,os,sys,json,zipfile
assert __debug__ and len(sys.argv)==5,'python3 package.py STAGE65 WORK69 NEW_STAGE NEW_ZIP'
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
old=json.loads(pin(base/'package-proof.json','c7803e33421f5107748ee8947771b64d8efdd71b91ad304b9255e791e5b07f35'))
data={k:pin(base/k,h) for k,h in {**old['tools'],'play.mjs':old['launcherSHA']}.items()}
meta=json.loads((work/'web-coach.json').read_bytes())
web='809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a'
source='87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f'
assert meta['source']==source and meta['id']=='WindStars-R8-69' and meta['status']=='PASS_BUILD'
assert meta['manifest']==dict(files=100,bytes=28063063,sha256=web)
assert meta['staticIdentical']==70 and meta['worldSourceIdentical'] and meta['graph']==28
recipe=json.loads(pin(work/'recipe.json',meta['recipe']))
assert recipe['flags']==meta['allowList']=={**json.loads((base/'web-coach.json').read_bytes())['allowList'],'VITE_WS_PRIVATE_P0_COACH_67':'1'}
assert recipe['baseWeb']['sha256']==old['build'] and recipe['patches'][-1]['sha256']=='bb78742aa9aa0ce8288de63d4ec8e1f19a8e977f411d57f71f2da787bc70cc8f'
assert recipe['mode']=='on' and len(recipe['flags'])==34
assert meta['scope']==30 and meta['entry']['refusedBeforeRead']==6 and meta['typecheck']
assert meta['allowList']['VITE_WS_PRIVATE_P0_WARM59']==meta['allowList']['VITE_WS_PRIVATE_P0_S43_62']=='1'
out.mkdir()
root=out/meta['id']
root.mkdir()
play=data['play.mjs'].decode().replace('R8-65','R8-69').replace(old['build'],web)
assert "join(parent,'WindStars','R8-69','Profile')" in play and 'enable-angle-features' not in play
data['play.mjs']=play.encode()
data['Start-WindStars.cmd']=data['Start-WindStars.cmd'].replace(b'R8-65',b'R8-69')
for k in ['dash.mjs','retest.mjs']:
    s=data[k].decode().replace('R8-65','R8-69').replace('R8-62','R8-65')
    s=s.replace("'65'","'69'").replace("'62'","'65'")
    s=s.replace(old['launcherSHA'],hash_of(data['play.mjs'])).replace(old['build'],web)
    s=s.replace('8ae22b0bbce6292341ffaca78d46b478eeb32b9602977d749f7c7a987f7097a0',old['launcherSHA'])
    s=s.replace('6f2223615d19f01edcb743856b0f5e839c0a575d4c82ff1b991b9e7346570707',old['build'])
    assert "old?'65':'69'" in s and old['launcherSHA'] in s and hash_of(data['play.mjs']) in s
    data[k]=s.encode()
guide=data['START-HERE.txt'].decode().replace('R8-65','R8-69').replace('R8-62','R8-65').replace(old['build'],web)
guide=guide.replace('本版保留 62 的道岔停靠复用、58.1 的运动保护和 59 的地表分区绘制，加入 61-R 的首转程序准备。',
'''本版保留 R8-65 的全部设置和 61-R 的首转程序准备。只增加银岭客车停稳开门时的局部物理保护。
门板和车轮沿用路径动画。机车、车厢地板、14 件内装和踏板仍有独立碰撞，座椅沿用原控制器。''')
guide=guide.replace('持续低帧、客车开门后的全量保护和反射逐像素核验仍未通过发布门槛。','持续帧时、硬件表现及严格反射检查仍待验收。')
guide=guide.replace('客车开门或未验证的物理变化仍会触发全量碰撞保护，可能变慢。','仅在银岭核验通过的静止客车开门时维持近区求解。封门发车、姿态异常或凭据不完整会恢复全量，可能变慢。')
guide=guide.replace('  3. 客车停稳后开门放板，走进过道，到后排窗座落座。可切换观景模式。','''  3. 客车停稳后点击「开门放踏板」，依提示走进过道，到后排窗座旁点击「靠窗落座」。
     同站短测请直接选择「起身」，按提示下车。走离踏板后点击「收起踏板」。可切换观景模式。''')
assert 'R8-69' in guide and 'R8-65' in guide and 'R8-62' not in guide and '客车开门或' not in guide
data['START-HERE.txt']=guide.encode()
for name,b in data.items():
    write(out/name,b)
    link(out/name,root/name)
for key,name in [('web-coach.json','web.json'),('web-coach.receipt.json','web.receipt.json'),('web.manifest.json','web.manifest.json')]:
    link(work/key,root/name)
for key in ['web-coach.json','web.manifest.json']:link(work/key,out/key)
for folder,dest in [(work/'web-coach',root/'web'),(base/'WindStars-R8-65/runtime',root/'runtime')]:
    for f in folder.rglob('*'):
        if f.is_file():link(f,dest/f.relative_to(folder))
def run(*args):return subprocess.check_output(args,cwd=out).decode().strip()
for f in root.glob('*.mjs'):run('node','--check',f)
assert run('node',root/'play.mjs','--verify')=='OK 100 '+web
pack=pin(base/'pack.py','684900e88b84726a3a17e21630688704ea7c1ebc84d23125284d58df22dee604').decode()
check=pin(base/'check-package.py','4c15a6d6cc4a7794d5a3fa5550a3ef60f0384dfc7234ef3b4e2957d17bebf173').decode()
write(out/'pack.py',pack.replace('R8-65','R8-69').replace('e7e760101cc69290c3f646a91bc1e2a87b6508b70a48a72b2c2396f2835f9e3d',source))
write(out/'check-package.py',check.replace('28055334','28063063'))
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
