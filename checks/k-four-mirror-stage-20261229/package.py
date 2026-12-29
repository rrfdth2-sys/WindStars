"""Create an owner-only local preview from the exact tested runner. No network."""
import hashlib,json,os,stat,subprocess,sys,zipfile
from pathlib import Path
from tempfile import TemporaryDirectory
if not __debug__:raise RuntimeError('assertions required')
here=Path(__file__).resolve().parent
old,build,dest=map(lambda s:Path(s).resolve(),sys.argv[1:])
runner=build/'runner';stage=json.loads((here/'stage.json').read_bytes())
assert not dest.exists() and not any(dest.is_relative_to(x)for x in [old,build,here])
assert json.loads((build.parent/'stage.json').read_bytes())==stage
subprocess.run([sys.executable,'-B',here/'verify.py'],cwd=here,check=True)
gate=json.loads((here/'gate.json').read_bytes())
assert gate['status']=='PASS short Web only'and gate['manifest']==stage['manifest']
def H(b):return hashlib.sha256(b).hexdigest()
def pin(p):return H(p.read_bytes())
def tree(p):
 d={}
 for f in sorted(p.rglob('*')):
  assert not f.is_symlink()
  if f.is_file():d[f.relative_to(p).as_posix()]=f.read_bytes()
 return d
def compact(v):return json.dumps(v,ensure_ascii=False,separators=(',',':')).encode()
def catalog(d):return [dict(name=k,bytes=len(v),sha256=H(v))for k,v in sorted(d.items())]
def verify(p,manifest):
 assert subprocess.check_output(['node','play.mjs','--verify'],cwd=p,text=True).strip()=='OK 101 '+manifest
assert pin(old/'PLAY.zh-CN.md')=='15229a6b8817cce501fa04f3caa47493e7e3d3b6696f92f9cfaff0fb03d6f396'
assert pin(old/'README.zh-CN.txt')=='f5015844aec804ae2788c9940d3dd822b36c0530b1b2c9a01d5615fd58a6ee79'
assert pin(old/'play.mjs')=='647b797d0bbc33dfe15cd4480c93fc97de7715c207150233fbe2c34b4179c749'
verify(old,stage['originalWeb'])
verify(runner,stage['manifest'])
web=tree(runner/'web');rt=tree(runner/'runtime')
assert len(web)==101 and H(compact(catalog(web)))==stage['manifest']
assert len(rt)==17 and H(compact(catalog(rt)))==stage['runtime']
assert json.loads((build/'manifest.json').read_bytes())==catalog(web)
assert rt==tree(old/'runtime')
files=tree(runner)
assert len(files)==120 and set(k for k in files if not k.startswith(('web/','runtime/')))=={'Play-High.cmd','play.mjs'}
assert H(files['play.mjs'])==stage['launcher']and H(files['Play-High.cmd'])==stage['cmd']
assert files['Play-High.cmd']==(old/'Play-High.cmd').read_bytes()
assert b'node play.mjs --high' in files['Play-High.cmd']and stage['profile'].encode()in files['play.mjs']
assert b'R8-63-127K-Four-World-Private' not in files['play.mjs']
for f,v in {'M02-66-walk.svg':'25329d75b7232dcf2a8ff1cdf740759e3c20ba1237957906b95edb4a5da92e38','M02-67-journey.svg':'d76e12ad4c155a0ee61e34cfb25ff3309422dd0a183069c5099d190a6c47edd5'}.items():
 files[f]=(old/f).read_bytes();assert H(files[f])==v
files['web.manifest.json']=compact(catalog(web))
receipt=dict(edition='WindStars R8-63 127K Four Mirror K Preview',kind='Owner-only unsigned complete world Web preview',
 base=stage['baseRef'],triad=stage['upstream'],inputs=stage['upstreamInputs'],slopeSource=stage['addedFrom'],slopeDiffs=stage['diffs'],
 sourceSHA256=stage['source'],sourceFiles=860,guarded=87,webSHA256=stage['manifest'],webFiles=101,originalAssets=70,
 runtimeSHA256=stage['runtime'],runtimeFiles=17,launcher=stage['launcher'],command=stage['cmd'],highCommand='node play.mjs --high',
 profile='WindStars/'+stage['profile']+'/Profile',isolation='No saved data or test fixtures in this archive.',
 evidence=pin(here/'gate.json'),scope='Two independent Web touch checks. No joined journey, Android, Windows, dynamic clearance or hardware FPS claim.',
 retained=gate['retained'])
files['web.receipt.json']=(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n').encode()
raw=(old/'README.zh-CN.txt').read_text(encoding='utf-8-sig')
raw=raw.split('从哪里玩起')[0]
raw=raw.replace('127K Four','127K Four Mirror K').replace('Windows / Web 独立待验版','Windows / Web 私人预览').replace('2026-12-28','2026-12-29')
raw=raw.replace('WindStarsFour','WindStarsMirrorK').replace(stage['originalWeb'],stage['manifest'])
raw+=r"""从哪里玩起
──────────
在风语草原按 M 打开星图，点「步行导航」。草原旁可以先找流灯茶棚，
也可以走到镜月湖东岸的花树和莲灯旁，开始「双鲤衔月」。在西灯旁站稳，
把两条鲤鱼都放进画面，在星图里选一盏灯。等纸鲤游到月顶，再循花岸回
东灯收下小记。小记只保留在本次游戏中。若已有游记正在指路，先结束它。

WASD 移动，左 Ctrl 慢走，按住鼠标右键拖动转镜，F 交互，Esc 设置。
首次启动选择高画质，保留原有自适应设置，以后沿用本版偏好。
右上角是设置。性能记录按钮是可选诊断，正常游玩不用点。
想换乘矿车或探索折光矿厅，请看同目录的 PLAY.zh-CN.md。

进度与回退
──────────
本版使用独立的 Windows 浏览器资料目录
%LOCALAPPDATA%\WindStars\PROFILE_NAME\Profile

从新进度开始。不要复制旧版资料目录或依赖本地网页的文件导出。本版
保留原存档逻辑，无安卓桥接时，点导出仍可能提示「安卓导出尚未就绪」。
离开游戏前请先在安全地面站稳，打开设置后关闭，退出游戏窗口，等终端
结束。请勿依赖行车或井内恢复。回退时关闭本版，再从原目录启动旧版。
重新解压本版到不同文件夹，同一 Windows 用户仍沿用上述本版资料目录。

本次范围
──────────
云端高画质网页分别检查了草原起步、地图和设置、银岭站台召客车及急停、
镜月湖朱鲤小记。这些短测起点相互独立。未在用户电脑或 Android 上运行，
未测硬件帧率、完整同局联程、行车动态净空或本组合坡沿长路线。
已核对星图收录。瞬时湖岸提示只核对了内容和位置，未确认淡入后的可读时长。
坡沿修补保留短暂离地和跳回硬着陆风险。请绕开挡架和封闭引线。
本包仅供私人试玩，未签发，不含 APK。
"""
raw=raw.replace('PROFILE_NAME',stage['profile'])
assert stage['manifest']in raw and stage['profile']in raw and stage['originalWeb']not in raw
files['README.zh-CN.txt']=raw.replace('\n','\r\n').encode('utf-8-sig')
play=(old/'PLAY.zh-CN.md').read_text().split('## 本次实测范围')[0]
play=play.replace('# 127K Four 试玩路线','# 127K Four Mirror K 试玩路线').replace('## 风语草原与流灯古镇',"""## 镜月湖 · 双鲤衔月

在花岸东侧的莲灯旁按 M，点「步行导航」中的「沿花岸看双鲤」。沿岸往西，走近西灯，松开移动。朝月环看，让两条纸鲤都入镜。出现「已看清双鲤」后再打开步行导航，选择「朱鲤追霞」或「青鲤逐浪」。等到指引变成「回东灯收小记」再出发。

回到东灯身旁站稳。重新打开步行导航，可见「已收录」。继续放灯可以换另一条鲤鱼。小记只留在本次游玩中。中途可从地图选择「结束双鲤指引」。

## 风语草原与流灯古镇""")
play+='''## 本次预览范围

这次在云端网页的两个新资料目录中分别实点了起步、地图、设置、银岭召客车与急停，以及镜月湖朱鲤路线。合成新档仅用于验证，未随包提供。上面的客车往返、步行换乘及矿车路线沿用历史操作资料，未在本组合中整体重跑。原版私有网页曾走到再召车与急停，原生两趟另有记录，不能拼成当前版本的完整联程。

沉星阶道坡顶的局部修补旨在减少松杆后卡步。使用该修补的旧版独立短测可继续行走，底层每步接地仍未通过。跳回时可能重落地。测试未覆盖 Windows 实机、Android、硬件帧率及动态净空。
'''
files['PLAY.zh-CN.md']=play.encode()
files['SHA256SUMS']=''.join(f'{H(v)}  {k}\n'for k,v in sorted(files.items())).encode()
assert len(files)==127 and all(not any(q in k.lower()for q in ('profile','node_modules','.local.json','.ts','.map','.pem','.env','fixture','savebook'))for k in files)
label='WindStars-R8-63-127K-Four-Mirror-K-Preview'
dest.mkdir(mode=0o700)
archive=dest/(label+'.zip')
with zipfile.ZipFile(archive,'x')as z:
 for k,v in sorted(files.items()):
  info=zipfile.ZipInfo(label+'/'+k,(2026,12,29,0,0,0));info.create_system=3;info.external_attr=(stat.S_IFREG|0o600)<<16
  z.writestr(info,v,compress_type=zipfile.ZIP_DEFLATED,compresslevel=6)
with TemporaryDirectory(dir=dest)as temp:
 with zipfile.ZipFile(archive)as z:
  assert len(z.infolist())==len(files)==len(set(z.namelist())) and z.testzip()is None
  assert z.namelist()==[label+'/'+k for k in sorted(files)]
  z.extractall(temp)
 folder=Path(temp)/label
 assert tree(folder)==files
 verify(folder,stage['manifest'])
 subprocess.run(['sha256sum','--quiet','-c','SHA256SUMS'],cwd=folder,check=True)
 assert tree(folder)==files
verify(old,stage['originalWeb'])
result=dict(filename=archive.name,bytes=archive.stat().st_size,sha256=pin(archive),memberCount=len(files),checkedBySHA256SUMS=len(files)-1,
 manifest=stage['manifest'],entryVerifiedAfterExtract=True,originalVerifiedAgain=True,originalProfileUnchanged=True,runtime=stage['runtime'],cmd=stage['cmd'],launcher=stage['launcher'],profile=stage['profile'],sanitizedGate=pin(here/'gate.json'),fullWebFiles=101,originalAssets=70,runtimeFiles=17,gate=gate['status'])
(dest/'receipt.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(result))
