"""Stage the checksum-locked 61 launcher. No archive unless an explicit NEW_ZIP is supplied."""
import os,sys,json,hashlib,subprocess,zipfile
from pathlib import Path
assert __debug__ and len(sys.argv) in (4,5),'python3 package.py STAGE61 WORK STAGE [NEW_ZIP]'
os.umask(0o077)
old,work,stage=map(lambda p:Path(p).resolve(),sys.argv[1:4])
def digest(data):return hashlib.sha256(data).hexdigest()
def original(name,sha):
    b=(old/name).read_bytes()
    assert digest(b)==sha,name
    return b.decode()
def out(name,data):
    raw=data.encode() if isinstance(data,str) else data
    if len(sys.argv)==4:
        with (stage/name).open('xb') as f:f.write(raw)
    else:assert (stage/name).read_bytes()==raw,name
def once(s,k,v):
    assert s.count(k)==1,k
    return s.replace(k,v)
def version(s):return s.replace('R8-61','R8-61-R')
if len(sys.argv)==4:stage.mkdir()
old_web='8f3adf48df6422f40712a63c67a6c534116b2094d343194d0ff261708391c78e'
old_src='7c966296ece92e10d10aa9848f03febe1f2df0dbaa57f54c7e8a9d9c3c777d21'
meta=json.loads((work/'web-coach.json').read_bytes())
recipe=json.loads((work/'recipe.json').read_bytes())
assert digest((work/'recipe.json').read_bytes())==meta['recipe']
assert recipe['previous']['source']==old_src and recipe['previous']['web']==old_web
assert meta['source']==recipe['result']['sha256'] and meta['status']=='PASS_BUILD'
assert meta['id']=='WindStars-R8-61-R' and recipe['id']==meta['id']
assert meta['allowList']==recipe['flags'] and len(meta['allowList'])==32
for flag in ('FORGE_58','TERRAIN59','WARM59'):assert meta['allowList']['VITE_WS_PRIVATE_P0_'+flag]=='1'
assert meta['owners']['p0-warm59']==meta['owners']['p0-terrain59']==1 and meta['graph']==27
assert meta['manifest']['files']==99 and meta['staticIdentical']==70
web=meta['manifest']['sha256']
assert digest((work/'web.manifest.json').read_bytes())==web
for name in ('web.manifest.json','web-coach.json'):out(name,(work/name).read_bytes())
play=version(original('play.mjs','7728bddf72d9c5d562b7d6821b8f2e66db957d6bd34cd013c87d54be8eafe2ef'))
play=once(once(play,old_web,web),'web.length,98','web.length,99')
assert "join(parent,'WindStars','R8-61-R','Profile')" in play and 'enable-angle-features' not in play
out('play.mjs',play)
cmd=version(original('Start-WindStars.cmd','3ffe1fd22e05aa4c406e459d48f646f964098512444c54282654d7d3d027ba4e'))
assert '--high' in cmd and '\r\n' in cmd
out('Start-WindStars.cmd',cmd)
guide=version(original('START-HERE.txt','b7235fc44f9fb9958bf26505512b4bcdf89d9c310a772d7e26516c424e1dc3ba'))
guide=once(guide,old_web,web)
guide=once(guide,'未加入 59 预热实验或 60 非 Forge 静态休眠。保留 57.1 安装目录，两个版本各自存档。',
'''此包仅供同机复测首次转镜。保留 61 安装目录，两版分开存档。
浏览器支持 KHR_parallel_shader_compile 时，草原出生区会按视角分批准备材质。
浏览器未提供扩展时沿用 61 原绘制路径。启动器不会强制打开浏览器实验选项。
保留着色器报错检查、光照、反射和阴影。没有引入额外的物理改动。
回退时关闭本包，再打开原版即可。请勿混用目录或复制个人存档。''')
guide=once(guide,'找车\n','''单独复测首转（可选）
  双击 Check-First-Turn.cmd，在独立临时资料目录用本机浏览器无头跑中画质的 12 个角度两圈。
  需要对照时，把原 R8-61 内含 play.mjs 的文件夹拖到此复测命令文件上，可单独测原版。
  在本目录执行 node retest.mjs 2 detail 可改为高画质，node retest.mjs 1 rush 用于刚就绪就转。
  复测使用 1280×720、1 倍，关闭自适应、晃动、模糊和时钟流动。请勿开着另一版同时测试。
  等待命令窗口显示报告路径。只取 turn- 开头的 JSON 文件，勿发送浏览器资料或存档。
  未检测到 KHR 时会记录原绘制路径。数据是游戏回调与 CPU 计时，不代表显示器的呈现时间。

找车
''')
out('START-HERE.txt',guide)
tools=('Check-First-Turn.cmd','retest.mjs','probe.mjs','report.mjs')
for name in tools:
    data=(Path(__file__).resolve().parent/name).read_bytes()
    if name.endswith('.cmd'):data=data.replace(b'\r\n',b'\n').replace(b'\n',b'\r\n')
    out(name,data)
pack=version(original('pack.py','0ccfa4fea17130b9d579c1a0ea5545504069ad2c79d88603dfb8cce76bf1883d'))
pack=once(once(pack,'len(game)==98','len(game)==99'),old_src,meta['source'])
pack=once(pack,"paths['web.receipt.json']=receipt","paths.update({k:here/k for k in "+repr(tools)+"})\npaths['web.receipt.json']=receipt")
out('pack.py',pack)
check=original('check-package.py','517fc429afcd9938cb7e7e9abd35892b04323cacce578948cb87adae9441a91d')
check=once(once(check,'28047213',str(meta['manifest']['bytes'])),"proof['files']==121","proof['files']==126")
check=once(check,"'web.receipt.json','web.json'}","'web.receipt.json','web.json',*"+repr(tools)+"}")
check=once(check,"'play.mjs','web.manifest.json']:","'play.mjs','web.manifest.json',*"+repr(tools)+"]:")
assert check.count('==98')==2
out('check-package.py',check.replace('==98','==99'))
root=stage/meta['id']
if len(sys.argv)==4:
    root.mkdir()
    def link(src,dest):
        assert src.is_file() and not src.is_symlink()
        dest.parent.mkdir(parents=True,exist_ok=True)
        os.link(src,dest)
    for src,dest in [(work/'web-coach',root/'web'),(old/'WindStars-R8-61'/'runtime',root/'runtime')]:
        for p in src.rglob('*'):
            if p.is_file():link(p,dest/p.relative_to(src))
    for name in ('START-HERE.txt','Start-WindStars.cmd','play.mjs','web.manifest.json',*tools):link(stage/name,root/name)
    link(work/'web-coach.json',root/'web.json')
    link(work/'web-coach.receipt.json',root/'web.receipt.json')
def run(*args):return subprocess.check_output(args,cwd=stage).decode().strip()
assert len([p for p in root.rglob('*') if p.is_file()])==126
assert run('node',root/'play.mjs','--verify')=='OK 99 '+web
print('PASS launcher',web)
if len(sys.argv)==5:
    target=Path(sys.argv[4]).resolve()
    assert not target.exists()
    proof=json.loads(run(sys.executable,stage/'pack.py',work,target))
    assert proof['files']==126 and proof['web']==99 and proof['runtime']==17
    for key,val in [('launcherSHA',play),('cmdSHA',cmd),('guideSHA',guide)]:proof[key]=digest(val.encode())
    proof['tools']={k:digest((stage/k).read_bytes()) for k in tools}
    with (stage/'package-proof.json').open('x') as f:f.write(json.dumps(proof,indent=2)+'\n')
    print(run(sys.executable,stage/'check-package.py',target))
    with zipfile.ZipFile(target) as z:
        for name in z.namelist():
            assert z.read(name)==(stage/name).read_bytes()
    print('PASS all members match tested directory',proof)
