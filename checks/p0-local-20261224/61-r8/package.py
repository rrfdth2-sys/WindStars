"""Re-use the exact 57.1 launcher, packaging rules and post-pack checker in a new private stage."""
import json, hashlib, sys, os, subprocess, zipfile, shutil
from pathlib import Path
assert __debug__ and len(sys.argv)==5, 'python3 package.py CHECKS57 WORK NEW_STAGE NEW_ZIP (assertions enabled)'
os.umask(0o077)
archive,work,out,target=map(lambda p:Path(p).resolve(),sys.argv[1:])
assert not out.exists() and not target.exists()
out.mkdir()
def sha(b):return hashlib.sha256(b).hexdigest()
def pinned(name,digest):
    data=(archive/name).read_bytes()
    assert sha(data)==digest, name
    return data.decode()
def save(name,body):
    with (out/name).open('xb') as f:f.write(body.encode() if isinstance(body,str) else body)
def one(body,key,value):
    assert body.count(key)==1,key
    return body.replace(key,value)
src='7c966296ece92e10d10aa9848f03febe1f2df0dbaa57f54c7e8a9d9c3c777d21'
web='8f3adf48df6422f40712a63c67a6c534116b2094d343194d0ff261708391c78e'
old='115666963551236a7ffcf549cc7da03f54802e892ca47fbf45fcd213817fca9a'
proof=json.loads((work/'web-coach.json').read_bytes())
assert proof['manifest']==dict(files=98,bytes=28047213,sha256=web)
assert proof['source']==src and proof['id']=='WindStars-R8-61'
assert len(proof['allowList'])==31 and proof['owners']['p0-terrain59']==1
assert proof['allowList']['VITE_WS_PRIVATE_P0_FORGE_58']==proof['allowList']['VITE_WS_PRIVATE_P0_TERRAIN59']=='1'
assert 'VITE_WS_PRIVATE_P0_WARM59' not in proof['allowList']
assert sha((work/'web.manifest.json').read_bytes())==web
for name in ('web.manifest.json','web-coach.json'):save(name,(work/name).read_bytes())
def version(body):return body.replace('R8-57.1','R8-61')
play=version(pinned('play.mjs','1bc6f76424121688dff19a79670571be386fe4ab2276b12750e6d751276b2eae'))
play=one(one(play,old,web),'web.length,97','web.length,98')
assert "join(parent,'WindStars','R8-61','Profile')" in play and '57.1' not in play
save('play.mjs',play)
cmd=version(pinned('Start-WindStars.cmd','c77a120b1b8fda2524887c60933bf158958426ad7f7ea0cd7571f09085683c52'))
assert '\r\n' in cmd and ' --high' in cmd
save('Start-WindStars.cmd',cmd)
guide=version(pinned('START-HERE.txt','639a477e3931081e1b0634aeb6f4d98dcb4542241246d52ed3a9d022b4724394'))
guide=one(guide,old,web)
guide=one(guide,'先完整解压到自己的文件夹。','本版默认开启 58.1 玩家运动期间的 Forge 分区碰撞和 59 地表与回返结构分区绘制。\n未加入 59 预热实验或 60 非 Forge 静态休眠。保留 57.1 安装目录，两个版本各自存档。\n先完整解压到新的文件夹。')
guide=one(guide,'飞行、主动突进或客车开门可能触发全量碰撞回退，性能可能受影响。','客车开门或未验证的物理变化仍会触发全量碰撞保护，可能变慢。首次转镜仍可能卡顿。')
guide=one(guide,'未验证 Windows 实机、RX 7700S、GT Pro、Android 或真人存档。','本包不承诺特定设备帧率。')
save('START-HERE.txt',guide)
pack=version(pinned('pack.py','cbdca5c7662a801f80208dfeac56d7f934f7798a6c56ee41af81be95151659f6'))
pack=one(one(pack,'len(game)==97','len(game)==98'),'83ab8ce0e2baeba8e9354da1c91fc58e047a38ee39cafa93eb9aee9488ba7061',src)
save('pack.py',pack)
check=pinned('check-package.py','c6c0b312d220c120ae1ad7f6c419805a27d2b6860a6b5a878cfc9cde2a95ad8d')
check=one(one(check,'28034021','28047213'),"proof['files']==120","proof['files']==121")
assert check.count('==97')==2
save('check-package.py',check.replace('==97','==98'))
sub=lambda *args:subprocess.check_output(args,cwd=out)
raw=sub(sys.executable,out/'pack.py',work,target)
result=json.loads(raw)
assert result['files']==121 and result['web']==98 and result['runtime']==17
result['launcherSHA']=sha(play.encode())
result['cmdSHA']=sha(cmd.encode())
result['guideSHA']=sha(guide.encode())
save('package-proof.json',json.dumps(result,indent=2)+'\n')
print(sub(sys.executable,out/'check-package.py',target).decode(),end='')
# Verify extraction while avoiding another copy of the original production Web.
# Each Web member was compared byte-for-byte against work by the packer.
root=out/proof['id'];root.mkdir()
with zipfile.ZipFile(target) as z:
    for name in z.namelist():
        rel=name.split('/',1)[1]
        if rel.startswith('web/'):
            path=root/rel;path.parent.mkdir(exist_ok=True,parents=True)
            os.link(work/'web-coach'/rel[4:],path)
        else:z.extract(name,out)
assert len([f for f in root.rglob('*') if f.is_file()])==121
check=sub('node',root/'play.mjs','--verify').decode().strip()
assert check=='OK 98 '+web
print(check)
print(json.dumps(result,indent=2))
