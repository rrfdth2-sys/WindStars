"""Package one self-contained offline Web directory. Preserve the tested P1 save transport exactly."""
import json,hashlib,shutil,os,subprocess,sys
from pathlib import Path
if not __debug__:raise SystemExit('assertions required')
os.umask(0o077)
root,base,dest=map(lambda x:Path(x).resolve(),sys.argv[1:])
assert not dest.exists()and not dest.is_relative_to(base)and not base.is_relative_to(dest)
def sha(b):return hashlib.sha256(b).hexdigest()
def read(p):return json.loads(p.read_bytes())
def h(p):return sha(p.read_bytes())
def verify(path,key):assert path.is_file()and not path.is_symlink()and h(path)==key
def put(k,b):
 with(dest/k).open('xb')as f:f.write(b)
def files(p):return {v.relative_to(p).as_posix():h(v)for v in sorted(p.rglob('*'))if v.is_file()}
p=read(root/'build.json')
assert p['source']=='0d63fb280655f4cac9121263348ceba125bb8c8e6b4596a9f05242f5ed1a525a'
assert p['entries']==101 and p['identicalAssets']==70 and p['typecheck']and p['storage']==30 and p['rejected']==6 and not p['flagsAdded']
prior=base/'P1-Driving-QA/driving.mjs';launcher=base/'play.mjs';port=base/'desktop-save.mjs'
verify(prior,'29bdbec79f71ab60aca610fd65a9e0e2cd6fec1cee60b48ea852510b86ff13d9')
verify(launcher,'24ac29280b68077f01d4e621daecaa17e1d00527f40514b65349ecbab313cb50')
verify(port,'c2e2060d3b51c515646df989dd33cdfabebb79e1b985f8553903de08ce81305e')
assert subprocess.check_output(['node',str(prior),'--verify'],text=True).strip()=='OK 101 61871e5a08240f0b2014306e0e886a54e9c8dc8874f5b91cf5b6464734653d3e'
run=root/'production/runner';dest.mkdir(mode=0o700)
for part in ('web','runtime'):
 shutil.copytree(run/part,dest/part)
 assert files(run/part)==files(dest/part)
assert files(dest/'runtime')==files(base/'runtime')
cmd=b'@echo off\r\nsetlocal\r\ncd /d "%~dp0" || exit /b 1\r\nnode play.mjs --high\r\nif errorlevel 1 (\r\n  echo WindStars could not start. Check Node, Edge or Chrome, and the extracted files.\r\n  pause\r\n  exit /b 1\r\n)\r\n'
put('Play-High.cmd',cmd);put('desktop-save.mjs',port.read_bytes())
profile='R8-63-127K-DryBank-Integrated-20270101'
head=launcher.read_text().split('function desktopBrowser(){')[0]
head=head.replace('Mirror K Cloud Brook Private 20261231','DryBank Integrated 20270101').replace('574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee',p['manifest'])
head=head.replace("  return web;", """  for(const [name,expectedHash] of Object.entries(required)){
    const p=join(root,name),s=lstatSync(p);
    assert(s.isFile()&&!s.isSymbolicLink()&&hash(read(p))===expectedHash,'请完整解压本版 '+name);
  }
  assert.equal(hash(read(fileURLToPath(import.meta.url)).toString().replace(fingerprint,'0'.repeat(64))),fingerprint,'启动器校验失败');
  return web;""")
head+='const profileName='+json.dumps(profile)+';\nconst required='+json.dumps({'Play-High.cmd':sha(cmd),'desktop-save.mjs':h(port)},separators=(',',':'))+';\n'
head+="const fingerprint='"+'0'*64+"';\n"
tail=prior.read_text()
tail=tail[tail.index('function desktopBrowser(){'):]
for a,b in [
 ("const {files,patched}=desktopAssets(),web=join(root,'web');","const files=validate(),web=join(root,'web');"),
 ("createRequire(pathToFileURL(join(root,'desktop.mjs')))","createRequire(import.meta.url)"),
 ("patched.get(f.name)??read(join(web,f.name))","read(join(web,f.name))"),
 ("测试目录必须是隔离的 QA 目录","测试目录必须独立"),
 ("WindStars P1 Driving QA","WindStars DryBank 完整预览"),
 ("另一个 P1 Driving QA","另一个 WindStars 完整预览")]:
 assert tail.count(a)==1,a
 tail=tail.replace(a,b)
script=head+tail
assert script.count('0'*64)==1 and all(u not in script for u in ['patched.', 'desktop-update','p1-driving.css','desktop.mjs','desktopAssets','P1-Driving-QA'])
script=script.replace('0'*64,sha(script.encode()))
put('play.mjs',script.encode())
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=dest,text=True).strip()=='OK 101 '+p['manifest']
assert len(files(dest))==121
assert all((dest/'web'/e['name']).stat().st_size==e['bytes'] and h(dest/'web'/e['name'])==e['sha256'] for e in read(root/'production/manifest.json'))
assert h(dest/'desktop-save.mjs')==h(port)
print(json.dumps(dict(web=p['manifest'],source=p['source'],profile=profile,launcher=h(dest/'play.mjs'),cmd=sha(cmd),port=h(port),directFiles=121,webFiles=101,art=70,runtime=17,css=p['css'],index=p['index'],memoryOverlay=False,qaArchive='6bdf95e59194e58b904df7e1d4355356fa6d8f6b3cadf911c34e581199a955af',chromium='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'),indent=1))
