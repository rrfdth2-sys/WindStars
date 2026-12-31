"""Make a second entry from an unmodified, verified CloudBrook-Private and the 31 observer outputs."""
import os,sys,hashlib,json,subprocess
from pathlib import Path
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
stock,d=map(lambda q:Path(q).resolve(),sys.argv[1:])
run=d/'app'
run.mkdir()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
def mount(folder,dest):
 for p in sorted(folder.rglob('*')):
  assert not p.is_symlink()
  if p.is_dir():continue
  f=dest/p.relative_to(folder);f.parent.mkdir(exist_ok=True,parents=True)
  if p.stat().st_dev==dest.stat().st_dev:os.link(p,f)
  else:f.write_bytes(p.read_bytes())
def new(f,v):
 with (run/f).open('xb')as out:out.write(v)
origin='df1be56ee50f45b8656c6f781482c472be0a85fb7af144b202ec68acb158e72e'
assert sha(stock/'play.mjs')=='9b253ca6be0a06f9103151fb4a3fd347fc44bd819c2a81d2ce52f1fc73577974'
assert sha(stock/'Play-High.cmd')=='b167ded1f322e20495853313f5f96ff5bcc02f341b4d65d6847e310fa33dcc62'
assert len([p for p in stock.rglob('*')if p.is_file()])==120
manifest=json.loads((d/'build/trace-build.json').read_text())
assert manifest['raw']==origin and manifest['mode']=='build'
mount(stock,run)
(run/'trace').mkdir()
mount(d/'build/web',run/'trace')
src=(stock/'play.mjs').read_text()
def replace(a,b):
 global src
 assert src.count(a)==1,a
 src=src.replace(a,b)
src="import {validate as stock} from './play.mjs';\nimport {handleTrace} from './save-trace.mjs';\n"+src
replace('// Private desktop launcher for the exact Mirror K Cloud Brook Private 20261231 production Web directory.','// Private CloudBrook 876 measurement entry. The stock launcher is independent.')
replace(origin,manifest['observed'])
replace("const web=inventory(join(root,'web'));","""const fixed=stock().filter(x=>original(x.name));
  const extra=inventory(join(root,'trace'));
  assert(fixed.length===70&&extra.length===31&&extra.every(x=>!original(x.name)));
  const web=fixed.concat(extra).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);""")
replace('export function validate(){',"""const original=name=>name!=='index.html'&&!name.startsWith('assets/');
export function validate(){""")
replace('read(join(web,f.name))',"read(join(original(f.name)?web:join(root,'trace'),f.name))")
replace('R8-63-127K-Mirror-CloudBrook-20261231','R8-63-CloudBrook-Frame-876-20261231')
replace("serviceWorkers:'block',offline:true,","serviceWorkers:'block',offline:true,acceptDownloads:true,")
replace('    const fail=message=>',"""    const exports=test?join(test.directory,'exports'):join(homedir(),'Downloads','WindStars');
    page.on('download',file=>{void handleTrace(page,file,exports).catch(()=>console.warn('未能保存，请复制页面中的 JSON。'))});
    const fail=message=>""")
src=src.replace('Mirror K Cloud Brook Private 20261231','CloudBrook 876 Trace')
new('save-trace.mjs',(here/'save-trace.mjs').read_bytes())
new('trace.mjs',src.encode())
new('Play-Trace.cmd',b'@echo off\r\ncd /d "%~dp0" || exit /b 1\r\nnode trace.mjs --high\r\nif errorlevel 1 pause\r\n')
for k,v in [('play',origin),('trace',manifest['observed'])]:
 assert subprocess.check_output(['node',k+'.mjs','--verify'],cwd=run,text=True).strip()=='OK 101 '+v
assert not any(b'__wsF' in p.read_bytes()for p in (run/'web/assets').glob('*.js'))
assert any(b'__wsF' in p.read_bytes()for p in (run/'trace/assets').glob('*.js'))
print('Verified both entries',manifest['observed'],sha(run/'trace.mjs'))
