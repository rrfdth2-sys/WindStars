"""Package checked desktop Web locally. Supply two identical builds and the original launcher kit.
No external access. Never package the build tree, browser profile, saves, checks or diagnostics.
"""
from pathlib import Path
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
from hashlib import sha256
from tempfile import TemporaryDirectory
import json,os,subprocess,sys
if not __debug__:raise RuntimeError('requires assertions')
os.umask(0o077)
A,B,kit,previous,out=map(lambda x:Path(x).resolve(),sys.argv[1:6])
name='WindStars-R8-96-Unified-D-Web-Candidate'
profile='R8-96-Unified-D-Candidate'
web='c16f9b67457dad59685f276dfc8d808086eacafcf01af9d2230f3d2b188ce83a'
engine='a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99'
old='1c683e91ae54856b1be498bf55a78f8f81bdbdf0e41b8ae08d40abb94a042dfe'
def sha(b):return sha256(b).hexdigest()
def read(p,h=None):
 assert p.is_file() and not p.is_symlink()
 b=p.read_bytes()
 if h:assert sha(b)==h
 return b
def checked(p,h):return read(p,h).decode('utf-8-sig')
def encode(o):return (json.dumps(o,indent=2,ensure_ascii=False)+'\n').encode()
def put(p,b):
 with p.open('xb')as f:f.write(b)
def files(d):
 assert d.is_dir() and not d.is_symlink()
 a=sorted(d.rglob('*'))
 assert not any(i.is_symlink()for i in a)
 return {p.relative_to(d).as_posix():read(p)for p in a if not p.is_dir()}
def manifest(data):
 return [dict(name=k,bytes=len(b),sha256=sha(b))for k,b in sorted(data.items())]
def hashlist(table):return sha(json.dumps(table,ensure_ascii=False,separators=(',',':')).encode())
def verify(root,ok=True,fail=None):
 t=subprocess.run(['node','play.mjs','--verify'],cwd=root,capture_output=True,text=True,timeout=30)
 if ok:assert t.returncode==0 and t.stdout.strip()=='OK 101 '+web and not t.stderr
 else:assert t.returncode!=0 and fail in t.stderr
 return t.stdout.strip() if ok else t.returncode
assert A!=B and out.is_dir()
assert sha(read(previous))==old
bld=read(A/'build.json','31bd2430111debcb6f868239d9e0744c235bad1833aa7846d18d975d6c03a23a')
assert bld==read(B/'build.json')
z=json.loads(bld)
assert z['tsc'] and z['flags']==36 and z['effective']==53 and z['fixed']==70 and z['observed']['reachable']==29 and z['observed']['rejectedBeforeRead']==6
assert z['observed']['mode']=='B' and z['web']=={'files':101,'bytes':28205582,'sha256':web}
w=files(A/'web');r=files(A/'runtime')
assert w==files(B/'web') and r==files(B/'runtime')==files(kit/'runtime')
assert len(w)==101 and len(r)==17 and hashlist(manifest(w))==web and hashlist(manifest(r))==engine
assert sum(f['sha256']==z['model'] for f in manifest(w))==1
assert all(not any(x in p.lower()for x in ['..','\\',':','.map','/profile','leveldb','/save.'])for p in [*w,*r])
assert read(A/'play.mjs')==read(B/'play.mjs')
stock=checked(A/'play.mjs',z['launcher'])
assert stock.count('R8-69-Unified-D')==1 and stock.count('R8-69')==4
play=stock.replace('R8-69-Unified-D',profile).replace('R8-69','R8-96 Candidate')
assert play.replace(profile,'R8-69-Unified-D').replace('R8-96 Candidate','R8-69')==stock
assert "return join(parent,'WindStars','"+profile+"','Profile');" in play
cmd=read(kit/'Start-WindStars.cmd','6ef82c9f0cd7f95e2c18e8e116307a3599b03b35697802bf99117cdd44e7d398').replace(b'R8-69',b'R8-96 Candidate')
assert b'node.exe "%~dp0play.mjs" --high\r\n' in cmd
memo=checked(kit/'START-HERE.txt','d6bb01102988b2aec5265042fab1fea7a92dd2d35902ff9b37cf65ddd4995197').replace('\r\n','\n')
memo=memo.replace('R8-69 统一试玩 D','R8-96 统一试玩 D 候选版（未发布）').replace('保留原 69 和正式版本。','原 R8-69 统一试玩 D 包请单独保留。')
memo=memo.replace('R8-69-Unified-D',profile).replace('不要复制、导入或手动替换浏览器资料。','macOS 在 ~/Library/Application Support/WindStars/'+profile+'/Profile，Linux 在 ~/.local/share/WindStars/'+profile+'/Profile。不要复制、导入或手动替换浏览器资料。')
memo=memo.replace('封门发车在原 69 上有恢复全量碰撞保护的记录，可能显著变慢。','请先发车，到东端停稳后选返程，回站开门再起身。候选版对已知车厢分区处理，遇到未知挂件仍保留全量保护。下坡时会短时启用附近碰撞，可能有帧耗波动。')
memo=memo.replace('请直接启动原 R8-69。','请直接在原 R8-69 统一试玩 D 原目录中启动 Start-WindStars.cmd，其他桌面系统用原目录的 node play.mjs --high。两个版本各自保存。')
memo=memo.replace('这是桌面预览，','此候选尚未发布。云端仅在 Linux 软件渲染环境验证了游戏内容，Windows、macOS、实体 GPU 和 Android 未验证。这是桌面预览，')
memo=memo.replace('6306e2c92ceeb58afcafb48e907a004604f6ceb8d1e72b531671c0e893af7d56',web)
assert profile in memo and web in memo and 'R8-69-Unified-D' not in memo and '6306e2' not in memo
receipt=dict(name=name,state='UNPUBLISHED_PRIVATE_TEST_ONLY',profile=profile,source=z['source'],build=sha(bld),
 web=z['web'],model=z['model'],runtime=dict(files=17,sha256=engine),launcher=sha(play.encode()),
 launcherChanges='Only candidate labels and independent profile. Game files and runtime unchanged from the checked production build.',
 rollback='Close this window and launch the original R8-69 D from its own directory. No profile import.',
 tested='Linux offline Chromium SwiftShader, high game setting 480x300. No Windows, macOS, physical GPU, Android or device FPS verification.')
entries={'web/'+k:v for k,v in w.items()}|{'runtime/'+k:v for k,v in r.items()}|{
 'play.mjs':play.encode(),'Start-WindStars.cmd':cmd,'START-HERE.txt':memo.replace('\n','\r\n').encode('utf-8-sig'),
 'web.manifest.json':encode(manifest(w)),'web.receipt.json':encode(receipt)}
assert len(entries)==len({i.casefold()for i in entries})==123
archive=out/(name+'.zip')
with ZipFile(archive,'x')as f:
 for path,blob in sorted(entries.items()):
  zi=ZipInfo(name+'/'+path,(2026,12,27,0,0,0));zi.create_system=3;zi.external_attr=0o100644<<16
  f.writestr(zi,blob,compress_type=ZIP_DEFLATED,compresslevel=9)
with TemporaryDirectory(dir=out/'private',prefix='check-extracted-')as temp:
 root=Path(temp)/name
 with ZipFile(archive)as f:
  assert f.testzip()is None and f.namelist()==[name+'/'+k for k in sorted(entries)]
  assert all(i.external_attr>>16==0o100644 and not i.flag_bits&1 for i in f.infolist())
  for k,b in entries.items():assert f.read(name+'/'+k)==b
  f.extractall(temp)
 assert files(root)==entries and json.loads(read(root/'web.manifest.json'))==manifest(files(root/'web'))
 before=verify(root)
 negative=[]
 for rel,why in [('web/index.html','游戏文件不完整或来自不同版本'),('runtime/index.js','本地浏览器启动组件校验失败')]:
  p=root/rel;original=read(p)
  try:
   p.write_bytes(bytes([original[0]^1])+original[1:]);negative.append([rel,verify(root,False,why)])
  finally:p.write_bytes(original)
 extra=root/'web/extra.txt'
 put(extra,b'test')
 try:negative.append(['additional file',verify(root,False,'请先完整解压游戏目录')])
 finally:extra.unlink()
 assert verify(root)==before and files(root)==entries
assert sha(read(previous))==old
az=sha(read(archive));side=out/(archive.name+'.sha256')
put(side,(az+'  '+archive.name+'\n').encode())
subprocess.run(['sha256sum','--check',side.name],cwd=out,capture_output=True,check=True)
print(encode(dict(**receipt,archive=name+'.zip',bytes=archive.stat().st_size,sha256=az,sidecar=sha(read(side)),
 members=123,crc=True,allBytesRoundTrip=True,inventory=hashlist(manifest(entries)),originalD=old,
 independentBuildExact=True,nonGameFiles=5,verifiedBeforeAndAfterMutations=before,negativeRejections=negative)).decode(),end='')
