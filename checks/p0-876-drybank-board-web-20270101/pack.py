"""Write the private startup increment only after the real browser gate. Never write in or over the app."""
import hashlib,json,sys,os,subprocess,zipfile
from pathlib import Path
if not __debug__:raise RuntimeError('assertions disabled')
os.umask(0o077)
here=Path(__file__).resolve().parent
app,delta,work=map(lambda p:Path(p).resolve(),sys.argv[1:])
assert not work.exists() and not work.is_relative_to(app)
report=json.loads((here/'summary.json').read_bytes())
assert report['web']=='RUN' and all(report['gates'].values())
subprocess.run([sys.executable,'-B',here/'route.py'],check=True,stdout=subprocess.PIPE)
assert len(report['shots'])==2 and report['cache']['passed']
assert len(json.loads((here/'route.json').read_bytes())['toggles'])==2
sha=lambda b:hashlib.sha256(b).hexdigest()
d=delta.read_bytes()
assert len(d)==9553 and sha(d)=='a520f31194cf2bab3d704835b53ab80ef7c6fda4fdfc04d66c1278da02dd1a7e'
work.mkdir()
name='DryBank-876.private-delta.json'
files={name:d,'board.mjs':(here/'board.mjs').read_bytes()}
for script in ['witness.mjs','probe.mjs']:files[script]=(here/script).read_bytes()
for side,operation in [('Stock','--stock'),('Boards','--boards "%~dp0'+name+'"'),('Check','"%~dp0'+name+'"')]:
    cmd=['@echo off','setlocal DisableDelayedExpansion','if "%~1"=="" goto help',
      'node "%~dp0'+('witness.mjs'if side=='Check'else'board.mjs')+'" "%~f1" '+operation,'if errorlevel 1 goto fail','exit /b 0',':help',
      'echo Drag the original DryBank 876 folder containing play.mjs onto this file.',':fail','pause','exit /b 1']
    files['Preview-'+side+'.cmd']=('\r\n'.join(cmd)+'\r\n').encode('ascii')
files['README.zh-CN.txt']=('''DryBank 876 私有 QA 启动增量
仅适配原 DryBank 876，清单 574e2a40，主模块 0bfea5e2。不要叠加其他试件。\n需要已解压的原目录、Node.js 24（云端校验为 24.24.0）和已安装的 Chrome 或 Edge。
把这个小包解压到另一个新目录。不要覆盖原包的任何文件。
要试原版，把含有 play.mjs、runtime、web 的原目录拖到 Preview-Stock.cmd。
要试预计算版本，退出前一窗口后，把相同目录拖到 Preview-Boards.cmd。
如需核对实际命中，可用同样方式拖到 Preview-Check.cmd。HIT 表示六项命中，ORIGINAL SEARCH 表示回退，UNVERIFIED 表示证据不全。检查模式增加观测开销。\n三种方式都以原高档启动，使用系统临时目录下互相独立的新测试档，不读取原用户档。
桌面浏览器可能在系统临时目录保留本次独立测试档。原启动器仍按原样启动。退出预览并改回原入口就能撤回本次试验。
仅作独立研发验证，生产保持关闭。桌面批处理和设备实测尚未完成。\n云端浏览器已看到六项命中、辉晶洞窟近牌 HUD 的开关响应。停留点在牌背侧，正面文字仍待验。
校验失败即停止。实际运行时若输入不一致，会走原挂点搜索。
加载候选字节不能单独证明设备命中。不要用这个包诊断手机帧率。
''').replace('\n','\r\n').encode('utf-8-sig')
bundle=work/'DryBank-876-Boards-QA.zip'
with zipfile.ZipFile(bundle,'x',zipfile.ZIP_DEFLATED) as z:
    for k,b in sorted(files.items()):
        info=zipfile.ZipInfo(k,(2027,1,1,0,0,0))
        info.compress_type=zipfile.ZIP_DEFLATED
        info.external_attr=0o600<<16
        z.writestr(info,b)
stage=work/'verify'
stage.mkdir()
with zipfile.ZipFile(bundle)as z:
    assert z.testzip() is None and sorted(z.namelist())==sorted(files)
    for k in files:
        assert z.read(k)==files[k]
        (stage/k).write_bytes(z.read(k))
for enabled in (False,True):
    args=['--verify-boards',stage/name] if enabled else []
    check=json.loads(subprocess.check_output(['node',stage/'board.mjs',app,*args],cwd=stage))
    ref=json.loads((here/'integrity.json').read_bytes())['boards' if enabled else 'base']
    assert check=={**ref,'servedEntries':0}
print(json.dumps({'sha256':sha(bundle.read_bytes()),'size':bundle.stat().st_size,'files':{k:sha(v)for k,v in files.items()},
    'cliChecksBoth':True,'windowsCmd':'NOT RUN','originalAppUntouched':True},indent=1))
