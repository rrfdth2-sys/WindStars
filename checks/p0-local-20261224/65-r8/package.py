"""Checksummed R8-62 launcher, exact 65 web, separate QA tools. No second asset copy."""
from pathlib import Path
import hashlib,subprocess,os,sys,json,zipfile
assert __debug__ and len(sys.argv) in (5,6,7),'python3 package.py STAGE62 CHECKS63 WORK65 NEW_STAGE [--finish [NEW_ZIP]]'
os.umask(0o077)
base,original,work,stage=[Path(p).resolve() for p in sys.argv[1:5]]
here=Path(__file__).resolve().parent
finish=len(sys.argv)>5
if finish:assert sys.argv[5]=='--finish'
else:stage.mkdir()
def sha(b):return hashlib.sha256(b).hexdigest()
def pinned(p,h):
    b=p.read_bytes()
    assert sha(b)==h,p.name
    return b
def once(s,k,v):
    assert s.count(k)==1,k
    return s.replace(k,v)
def save(name,data):
    if isinstance(data,str):data=data.encode()
    f=stage/name
    if f.exists():assert f.read_bytes()==data,name
    else:
        with f.open('xb') as o:o.write(data)
def link(f,to):
    assert f.is_file() and not f.is_symlink()
    to.parent.mkdir(parents=True,exist_ok=True)
    if to.exists():assert to.samefile(f)
    else:os.link(f,to)
def run(*args):return subprocess.check_output(args,cwd=stage).decode().strip()
def previous(name,h):
    return pinned(base/name,h).decode().replace('R8-62','R8-65')
old='6f2223615d19f01edcb743856b0f5e839c0a575d4c82ff1b991b9e7346570707'
oldsrc='a65aaf3c1a03b7e15e2e14ac7092f2194235ae903b382141e3f19d849bbed931'
web='d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406'
meta=json.loads((work/'web-coach.json').read_bytes())
recipe=json.loads(pinned(work/'recipe.json',meta['recipe']))
assert recipe['baseWeb']['sha256']==old and recipe['baseSource']==oldsrc
assert meta['id']==recipe['id']=='WindStars-R8-65' and meta['source']==recipe['result']['sha256']=='e7e760101cc69290c3f646a91bc1e2a87b6508b70a48a72b2c2396f2835f9e3d'
assert meta['manifest']==dict(files=100,bytes=28055334,sha256=web)
assert meta['status']=='PASS_BUILD' and meta['staticIdentical']==70 and meta['worldSourceIdentical']
assert meta['allowList']==recipe['flags'] and len(meta['allowList'])==33 and meta['graph']==28
assert meta['owners']['p0-warm59']==meta['owners']['p0-terrain59']==1
for k in ['S43_62','WARM59','TERRAIN59','FORGE_58']:assert recipe['flags']['VITE_WS_PRIVATE_P0_'+k]=='1'
root=stage/meta['id']
if not finish:root.mkdir()
for source,target in [(work/'web-coach',root/'web'),(base/'WindStars-R8-62/runtime',root/'runtime')]:
    for f in source.rglob('*'):
        if f.is_file():link(f,target/f.relative_to(source))
for name,dest in [('web-coach.json','web.json'),('web-coach.receipt.json','web.receipt.json')]:
    link(work/name,root/dest)
save('web-coach.json',(work/'web-coach.json').read_bytes())
save('web.manifest.json',pinned(work/'web.manifest.json',web))
play=previous('play.mjs','8ae22b0bbce6292341ffaca78d46b478eeb32b9602977d749f7c7a987f7097a0')
play=once(once(play,old,web),'web.length,99','web.length,100')
assert "join(parent,'WindStars','R8-65','Profile')" in play and 'enable-angle-features' not in play
assert sha(play.encode())=='78b9ad4ab19c476942c7f3f77e6e0d4daf6fa5ff7978bb62a35db7ace4f185be'
save('play.mjs',play)
cmd=previous('Start-WindStars.cmd','7bccfb91a0c42ea4a90be83974cde62656d43a9d840d302e1bfa67aafcaca94c')
assert '--high' in cmd and '\r\n' in cmd
save('Start-WindStars.cmd',cmd)
guide=previous('START-HERE.txt','128aa97bf925f61112fa212b88fc3e4e0714d585b9ba4810cd734f822c422322')
guide=guide[:guide.index('本版在')]+'''本版保留 62 的道岔停靠复用、58.1 的运动保护和 59 的地表分区绘制，加入 61-R 的首转程序准备。
浏览器提供 KHR_parallel_shader_compile 时才会分批准备，缺少扩展则沿用 62 绘制路径。
没有强制启用浏览器实验选项。旧版 59 预热和 60 静态休眠均未启用。
这是独立复测包。持续低帧、客车开门后的全量保护和反射逐像素核验仍未通过发布门槛。
请保留原 R8-62。两个版本各用独立资料目录。回退时关闭本包再开原版，不复制资料或存档。
'''+guide[guide.index('先完整解压'):]
guide=once(guide,old,web)
guide=once(guide,'找车\n','''可选的同机复测
  正常游玩只用 Start-WindStars.cmd。复测前退出游戏和其他测量窗口。
  双击 Check-First-Turn.cmd 可在单独的临时资料目录跑中画质 12 点冷、热两圈。
  将原 R8-62 中包含 play.mjs 的文件夹拖到该命令上可单独测原版。
  高画质用 node retest.mjs 2 detail，短测前三点用 node retest.mjs 2 prefix。
  双击 Check-Q2.cmd 以高画质按 Q，步行返回起点附近再按 Q。原版同样可拖入。
  此项使用正常移动按键，不重置或传送。根据报告检查起点偏差、活动数、模拟步数与程序增量。
  两项测量均不读取玩家存档。只保留 turn- 或 dash- 开头的 JSON，不分享浏览器目录。
  KHR 未提供或未启用队列时记录回退。CPU 提交和帧间隔无法反映真实屏幕呈现时间。

找车
''')
save('START-HERE.txt',guide)
for name in ['Start-WindStars.cmd','play.mjs','web.manifest.json','START-HERE.txt']:link(stage/name,root/name)
for name,h in {'probe.mjs':'b317cf11f47eae374f8ae809b76d42109082f7d9e6664eb09f2b8964f9e14fad',
               'report.mjs':'ddf2b24dc78bd112413265ccf4ba7b02ccb8b3a22662c6f69e3db3dbd6e7d9f1'}.items():
    save(name,pinned(original/name,h))
retest=pinned(original/'retest.mjs','aa29badb05ca62865afb4f0bd413bd91db0e5f257f5a3d773bd3b7ab00f5b587').decode()
retest=once(once(retest,'7728bddf72d9c5d562b7d6821b8f2e66db957d6bd34cd013c87d54be8eafe2ef',
 '8ae22b0bbce6292341ffaca78d46b478eeb32b9602977d749f7c7a987f7097a0'),'dd10abf7ddd9e5bd7f415b66179b2e4ceb68a4da68f7ab8828eb7d86581e73c5',sha(play.encode()))
retest=once(retest.replace('R8-61-R','R8-65').replace('R8-61 directory','R8-62 directory'),"old?'61':'61-R'","old?'62':'65'")
save('retest.mjs',retest)
def windows(data):return data.replace(b'\r\n',b'\n').replace(b'\n',b'\r\n')
save('Check-First-Turn.cmd',windows(pinned(original/'Check-First-Turn.cmd','3beabce97cf875c51a03cea5569c144f10e7207821e0e687c6cd0adc276191fe')))
tools=('Check-First-Turn.cmd','retest.mjs','probe.mjs','report.mjs')
if finish:
    tools+=('Check-Q2.cmd','dash.mjs')
    save('Check-Q2.cmd',windows((here/'Check-Q2.cmd').read_bytes()))
    save('dash.mjs',(here/'dash.mjs').read_bytes())
for name in tools:link(stage/name,root/name)
assert run('node',root/'play.mjs','--verify')=='OK 100 '+web
print('PASS launcher',web)
if not finish:sys.exit()
assert len([f for f in root.rglob('*') if f.is_file()])==129
pack=previous('pack.py','1658e477b1207c68ee9a5677df773df9fa84bf1ffba7c324da27a338b747bb6a')
pack=once(once(pack,'len(game)==99','len(game)==100'),oldsrc,meta['source'])
pack=once(pack,"paths['web.receipt.json']=receipt","paths.update({k:here/k for k in "+repr(tools)+"})\npaths['web.receipt.json']=receipt")
save('pack.py',pack)
check=previous('check-package.py','6f8b5fd40836c1fabd7109ea9a2718fecad0fc851d1f546cfd60e9f595786f47')
check=once(once(check,'28050861',str(meta['manifest']['bytes'])),"proof['files']==122","proof['files']==129")
check=once(check,"'web.receipt.json','web.json'}","'web.receipt.json','web.json',*"+repr(tools)+"}")
check=once(check,"'play.mjs','web.manifest.json']:","'play.mjs','web.manifest.json',*"+repr(tools)+"]:")
assert check.count('==99')==2
save('check-package.py',check.replace('==99','==100'))
if len(sys.argv)==7:
    target=Path(sys.argv[6]).resolve()
    assert not target.exists()
    proof=json.loads(run(sys.executable,stage/'pack.py',work,target))
    assert proof['files']==129 and proof['web']==100 and proof['runtime']==17
    proof['launcherSHA']=sha(play.encode())
    proof['tools']={k:sha((stage/k).read_bytes()) for k in (*tools,'Start-WindStars.cmd','START-HERE.txt')}
    save('package-proof.json',json.dumps(proof,indent=2)+'\n')
    print(run(sys.executable,stage/'check-package.py',target))
    with zipfile.ZipFile(target) as z:
        for name in z.namelist():assert z.read(name)==(stage/name).read_bytes()
    print('PASS every archive member matches the verified stage',proof['bytes'],proof['sha256'])
