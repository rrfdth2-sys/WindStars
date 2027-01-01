"""Build only the tiny, default-off private launcher, with no game tree or recovery inputs in the output."""
import hashlib,json,sys,os,subprocess,zipfile
from pathlib import Path
if not __debug__:raise RuntimeError('require assertions')
os.umask(0o077)
here=Path(__file__).resolve().parent
app,delta,work=map(lambda p:Path(p).resolve(),sys.argv[1:])
assert not work.exists() and not work.is_relative_to(app)
load=lambda name:json.loads((here/(name+'.json')).read_bytes())
sha=lambda b:hashlib.sha256(b).hexdigest()
proof=load('integrity')
assert proof['before']==proof['after'] and len(proof['rejects'])==10 and proof['equalFiles']==100
assert subprocess.check_output(['node',here/'check.mjs',app,delta])==(here/'integrity.json').read_bytes()
assert load('contract')['observer']==sha((here/'meter.mjs').read_bytes())
d=delta.read_bytes()
assert len(d)==4901 and sha(d)=='3dd828ad2a86f81e35a348ceebae6d60aac37774643da459bdb9bcd42e0ca2c6'
name='Terrain.delta.json'
files={name:d,'terrain.mjs':(here/'terrain.mjs').read_bytes(),'meter.mjs':(here/'meter.mjs').read_bytes()}
def cmd(name,ops):
    lines=['@echo off','setlocal DisableDelayedExpansion','if "%~1"=="" goto help','if not "%~2"=="" goto help']
    for script,op in ops:
        lines.extend(['node "%~dp0'+script+'" "%~f1" '+op,'if errorlevel 1 goto fail'])
    if name=='01-Verify':lines.extend(['echo Both local entries verified. No game was started.','pause'])
    lines.extend(['exit /b 0',':help','echo Drag ONE original DryBank 876 game folder containing play.mjs onto this file.',
        ':fail','pause','exit /b 1'])
    files[name+'.cmd']=('\r\n'.join(lines)+'\r\n').encode('ascii')
cmd('01-Verify',[('terrain.mjs','--verify'),('terrain.mjs','--verify-terrain "%~dp0Terrain.delta.json"')])
for label,script in [('02-Stock','terrain.mjs'),('03-Terrain','terrain.mjs'),('Time-A-Stock','meter.mjs'),('Time-B-Terrain','meter.mjs')]:
    cmd(label,[(script,'--stock' if label.endswith('Stock') else '--terrain "%~dp0Terrain.delta.json"')])
files['README.zh-CN.txt']=(here/'DEVICE.zh-CN.txt').read_text().replace('\n','\r\n').encode('utf-8-sig')
files['SHA256SUMS']=''.join(sha(b)+'  '+k+'\n'for k,b in sorted(files.items())).encode('ascii')
assert len(files)==10
work.mkdir()
bundle=work/'DryBank-876-Terrain-QA-20270101.zip'
with zipfile.ZipFile(bundle,'x',zipfile.ZIP_DEFLATED)as z:
    for k,b in sorted(files.items()):
        info=zipfile.ZipInfo(k,(2027,1,1,0,0,0))
        info.compress_type=zipfile.ZIP_DEFLATED
        info.external_attr=0o600<<16
        z.writestr(info,b)
stage=work/'QA folder + 测试'
stage.mkdir()
with zipfile.ZipFile(bundle)as z:
    assert z.testzip() is None and sorted(z.namelist())==sorted(files)
    for k in files:
        assert z.read(k)==files[k]
        (stage/k).write_bytes(z.read(k))
for enabled in (False,True):
    args=['--verify-terrain',stage/name] if enabled else []
    check=json.loads(subprocess.check_output(['node',stage/'terrain.mjs',app,*args],cwd=stage))
    assert check=={**proof['terrain' if enabled else 'base'],'servedEntries':0}
assert bundle.stat().st_size<20000
print(json.dumps({'name':bundle.name,'sha256':sha(bundle.read_bytes()),'size':bundle.stat().st_size,
    'files':{k:sha(v)for k,v in sorted(files.items())},'cliChecksBoth':True,'runtimeTreeIncluded':False,
    'windowsCmd':'NOT RUN','webGL':'NOT RUN','status':'HOLD / QA only'},indent=1))
