"""Derive a separate optional P1 UI launcher. Never edit the input or rebuild the world."""
from pathlib import Path
import hashlib,sys,json,os,subprocess
if not __debug__:raise SystemExit('enable assertions')
os.umask(0o077)
here=Path(__file__).resolve().parent
base,prev,out=map(lambda p:Path(p).resolve(),sys.argv[1:])
assert not out.exists()and not out.is_relative_to(base)and out.name=='P1-Driving-QA'
def sha(b):return hashlib.sha256(b).hexdigest()
def h(p):return sha(p.read_bytes())
def js(v):return json.dumps(v,separators=(',',':'),ensure_ascii=False)
assert h(prev/'SHA256SUMS')=='3cad8e2e4f25bad992ae4afeec78108c37645587e3b0bb07210cfdbcaaf967b9'
for line in (prev/'SHA256SUMS').read_text().splitlines():
 digest,n=line.split()
 assert h(prev/n)==digest
id=json.loads((prev/'identity.json').read_bytes())
summary=json.loads((prev/'summary.json').read_bytes())
plan=json.loads((prev/'build.json').read_bytes())
source=json.loads((prev/'source.json').read_bytes())
assert plan['candidateSource']==source['after']==summary['source']=='906370fc1e32ea02dfb4cc3952fe2e159cd37da4e4099956779bed46de560c95'
assert plan['after']==summary['offlineWeb']=='61871e5a08240f0b2014306e0e886a54e9c8dc8874f5b91cf5b6464734653d3e'
assert source['bothPaths']and source['reverse']and plan['jsChanges']==0
pins={**id['app']['add'],'Play-High.cmd':'b167ded1f322e20495853313f5f96ff5bcc02f341b4d65d6847e310fa33dcc62','play.mjs':'24ac29280b68077f01d4e621daecaa17e1d00527f40514b65349ecbab313cb50'}
for k,v in pins.items():
 assert (base/k).is_file() and not (base/k).is_symlink()and h(base/k)==v
assert subprocess.check_output(['node','desktop.mjs','--verify'],cwd=base,text=True).strip()=='OK 101 '+plan['before']
cmd="@echo off\r\nsetlocal\r\ncd /d \"%~dp0\" || exit /b 1\r\nnode driving.mjs --high\r\nif errorlevel 1 (\r\n  echo Driving QA stopped. Check the original DryBank and Desktop P1 files.\r\n  pause\r\n  exit /b 1\r\n)\r\n".encode('ascii')
profile='R8-63-127K-DryBank-P1-Driving-QA-20270101'
orig=(base/'desktop.mjs').read_text(encoding='utf-8')
assert orig.count('function desktopBrowser(){')==1
mime=orig[orig.index('const mime='):orig.index('export function inventory(')]
body=orig[orig.index('function desktopBrowser(){'):]
def change(old,new):
 global body
 assert body.count(old)==1,old
 body=body.replace(old,new)
change("import('./desktop-save.mjs')","import(pathToFileURL(join(root,'desktop-save.mjs')))")
change("createRequire(import.meta.url)","createRequire(pathToFileURL(join(root,'desktop.mjs')))")
change("return join(parent,'WindStars','R8-63-127K-DryBank-Desktop-P1-20270101','Profile');","return join(parent,'WindStars',profileName,'Profile');")
change("""  const profile=test?join(test.directory,'Profile'):profileDir();
  const fresh=!existsSync(join(profile,'Default'));
  mkdirSync(profile,{recursive:true,mode:0o700});
  assert(lstatSync(profile).isDirectory(),'请使用本版专用浏览器目录');""","""  const profile=profileDir();
  if(test)assert.equal(resolve(test.directory),dirname(profile),'测试目录必须是隔离的 QA 目录');
  for(const p of [dirname(dirname(profile)),dirname(profile),profile]){
    if(existsSync(p))assert(lstatSync(p).isDirectory(),'请勿链接或复用旧版本目录');
    else mkdirSync(p,{recursive:true,mode:0o700});
  }
  const fresh=!existsSync(join(profile,'Default'));""")
change('WindStars DryBank Desktop P1 ·','WindStars P1 Driving QA ·')
change('另一个 DryBank Desktop P1','另一个 P1 Driving QA')
css=(prev/'p1-driving.css').read_bytes()
assert sha(css)==source['append']=='42966cf0280665831c68cdbcff17983f2ffbcc98d1153c78da5ace4981f4107b'
template=(here/'overlay.mjs.in').read_text(encoding='utf-8')+mime+body
for k,v in dict(PINS=js(pins),PROFILE=profile,WEB=plan['after'],P1=plan['before'],FILE=plan['changed'],CMD=sha(cmd),ADD=sha(css),BASECSS=plan['originalCSS'],NEWCSS=plan['candidateCSS']).items():
 token='@'+k+'@'
 assert template.count(token)==1
 template=template.replace(token,v)
assert template.count('@SELF@')==1
launcher=template.replace('@SELF@',sha(template.replace('@SELF@','0'*64).encode())).encode()
assert b"const profile=profileDir();" in launcher
assert b"R8-63-127K-DryBank-Desktop-P1-20270101" not in launcher
files={'Play-Driving-QA.cmd':cmd,'driving.mjs':launcher,'p1-driving.css':css}
out.mkdir(mode=0o700,parents=True)
for k,b in files.items():
 with(out/k).open('xb') as f:f.write(b)
print(json.dumps(dict(inputCommit='f65e95d091451416b9b9bdbb9967b773e93957aa',profile=profile,guarded=pins,added={k:dict(bytes=len(v),sha256=sha(v))for k,v in files.items()},
 sourceBefore=source['before'],sourceAfter=source['after'],stockWeb=id['app']['verify']['play.mjs'].split()[-1],p1=plan['before'],web=plan['after'],art=plan['art'],css=plan['changed'],cssBefore=plan['originalCSS'],cssAfter=plan['candidateCSS'],sourcePatch=source['patch'],dryZip=id['app']['archive'],p1Zip=id['p1'],chromium=id['binary']),indent=1))
