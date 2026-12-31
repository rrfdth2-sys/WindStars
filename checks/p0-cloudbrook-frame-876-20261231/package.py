"""Build or independently verify the private two-entry Windows package. Never imports user profiles."""
import os,sys,json,subprocess,zipfile,hashlib,stat
from pathlib import Path,PurePosixPath
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
name='WindStars-CloudBrook-876-Trace-Private-20261231'
key='f7d3949eae1bb9028b2b41117a4ec4445441afe2aacf1a4b9f28a4b57454fae3'
base='df1be56ee50f45b8656c6f781482c472be0a85fb7af144b202ec68acb158e72e'
trial='aade8792df3757ac7a3f66cb8e0491c335f3654b866ff53488359317aa43cf92'
official=b'R8-63-127K-Mirror-CloudBrook-20261231'
control=b'R8-63-CloudBrook-Frame-876-Control-20261231'
trace=b'R8-63-CloudBrook-Frame-876-20261231'
sha=lambda b:hashlib.sha256(b).hexdigest()
def inventory(path):
 return {f.relative_to(path).as_posix():f.read_bytes() for f in path.rglob('*') if f.is_file()and not f.is_symlink()}
def clean(k):
 p=PurePosixPath(k)
 assert p.as_posix()==k and not p.is_absolute()and not {'.','..','Profile','Default','node_modules'}&set(p.parts)
 assert ':'not in k and '\\'not in k
 return p
def produce(h,z):
 assert sha(z.read_bytes())==key
 app=inventory(h/'app')
 with zipfile.ZipFile(z)as f:
  prefix=z.stem+'/CloudBrook-Private/'
  stock={k[len(prefix):]:f.read(k)for k in f.namelist()if k.startswith(prefix)}
 assert len(stock)==120 and all(app[k]==v for k,v in stock.items())
 assert sha(app['trace.mjs'])=='1762617b440eb40d03496ac6ef69b79afbf7b8afc94da708846a2860bfd29dcd'
 assert app['play.mjs'].count(official)==1 and trace in app['trace.mjs']and official not in app['trace.mjs']
 assert len(app)==154
 ctrl=app['play.mjs'].replace(official,control)
 cmd=app.pop('Play-Trace.cmd').replace(b'%~dp0"',b'%~dp0app"')
 standard=app.pop('Play-High.cmd')
 files={'app/'+k:v for k,v in app.items()}
 files.update({'app/control.mjs':ctrl,'Play-Trace.cmd':cmd,'Play-Clean.cmd':cmd.replace(b'trace.mjs',b'control.mjs'),
 'Check-Record.cmd':b'@echo off\r\nif "%~1"=="" (echo Drag a trace JSON file onto this command. & pause & exit /b 1)\r\nnode "%~dp0kit\\check-report.mjs" "%~f1"\r\npause\r\n',
 'START.zh-CN.txt':(here/'START.zh-CN.txt').read_text().replace('\n','\r\n').encode('utf-8-sig'),
 'kit/stock-command.txt':standard})
 for k in ['frame-core.mjs','overlay.mjs','save-trace.mjs','build.py','assemble.py','package.py','check-report.mjs','START.zh-CN.txt','RECOVER.zh-CN.md']:
  files['kit/'+k]=(here/k).read_bytes()
 assert files['app/save-trace.mjs']==files['kit/save-trace.mjs']
 info=dict(stockZipSha256=key,controlManifest=base,traceManifest=trial,recordedBuild=json.loads((h/'build/trace-build.json').read_bytes()),
  hashes={k:sha(v)for k,v in sorted(files.items())})
 files['kit/files.json']=(json.dumps(info,indent=1)+'\n').encode()
 dest=h/(name+'.zip')
 with zipfile.ZipFile(dest,'x')as f:
  for k,v in sorted(files.items()):
   clean(k)
   i=zipfile.ZipInfo(name+'/'+k,(2026,12,31,13,0,0))
   i.external_attr=0o600<<16
   f.writestr(i,v,compress_type=zipfile.ZIP_DEFLATED,compresslevel=6)
 print(dest.name,dest.stat().st_size,sha(dest.read_bytes()))
def check(z,folder):
 folder.mkdir()
 assert z.stem==name
 with zipfile.ZipFile(z)as a:
  seen=set()
  for i in a.infolist():
   k=i.filename
   assert k.startswith(name+'/')and k.lower()not in seen and not stat.S_ISLNK(i.external_attr>>16)
   seen.add(k.lower())
   f=folder/clean(k)
   f.parent.mkdir(exist_ok=True,parents=True)
   with f.open('xb')as w:w.write(a.read(i))
 top=folder/name
 files=inventory(top)
 meta=json.loads(files.pop('kit/files.json'))
 assert meta['hashes']=={k:sha(v)for k,v in files.items()}
 assert meta['stockZipSha256']==key and meta['controlManifest']==base and meta['traceManifest']==trial
 assert files['app/control.mjs'].replace(control,official)==files['app/play.mjs']
 assert files['app/control.mjs']!=files['app/play.mjs']and trace in files['app/trace.mjs']
 assert sha(files['app/play.mjs'])=='9b253ca6be0a06f9103151fb4a3fd347fc44bd819c2a81d2ce52f1fc73577974'
 assert sha(files['app/trace.mjs'])=='1762617b440eb40d03496ac6ef69b79afbf7b8afc94da708846a2860bfd29dcd'
 assert b'node trace.mjs --high' in files['Play-Trace.cmd']and b'node control.mjs --high'in files['Play-Clean.cmd']
 assert all(b'cd /d "%~dp0app"'in files[k]for k in ('Play-Trace.cmd','Play-Clean.cmd'))
 for k in ('Play-Trace.cmd','Play-Clean.cmd','Check-Record.cmd'):
  assert b'\n'not in files[k].replace(b'\r\n',b'')
 assert not any(b'__wsF'in b or b'windstars.cloudbrook.frame.v1'in b for k,b in files.items()if k.startswith('app/web/'))
 assert sum(b'windstars.cloudbrook.frame.v1'in b for k,b in files.items()if k.startswith('app/trace/'))==1
 tests={}
 for label,want in [('play',base),('control',base),('trace',trial)]:
  result=subprocess.check_output(['node',label+'.mjs','--verify'],text=True,cwd=top/'app').strip()
  assert result=='OK 101 '+want
  tests[label]=result
 for k in files:
  if k.startswith('kit/')and k.endswith('.mjs'):subprocess.run(['node','--check',k],cwd=top,check=True)
 assert len(files)+1==len(seen)
 proof=dict(name=z.name,size=z.stat().st_size,sha256=sha(z.read_bytes()),members=len(seen),pins=meta['recordedBuild'],
  matchingStockFiles=120,stockLauncherMovedToText=True,cleanDifferentOnlyByProfile=True,traceOwnProfile=True,
  cleanNewHooks=0,validations=tests,manifestHash=sha((top/'kit/files.json').read_bytes()))
 (folder/'verified.json').write_text(json.dumps(proof,indent=1)+'\n')
 print(json.dumps(proof))
if __name__=='__main__':
 assert len(sys.argv)==4 and sys.argv[1]in ('create','check')
 (produce if sys.argv[1]=='create'else check)(*(Path(k).resolve()for k in sys.argv[2:]))
