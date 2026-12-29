"""Run under ONE externally acquired nonblocking browser lock. No retries."""
import sys,subprocess,os,json,hashlib,shutil
from pathlib import Path
if not __debug__:raise RuntimeError('assertions required')
here=Path(__file__).resolve().parent
runner,base,browser,directory=map(lambda x:Path(x).resolve(),sys.argv[1:])
def pin(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p):return json.loads(p.read_bytes())
def files(home):
 folder=home/'Downloads/WindStars'
 if not folder.exists():return []
 return [dict(name=hashlib.sha256(f.name.encode()).hexdigest(),file=pin(f))for f in sorted(folder.iterdir())if f.is_file()and not f.is_symlink()]
def memory():return int(next(row.split()[1]for row in Path('/proc/meminfo').read_text().splitlines()if row.startswith('MemAvailable:')))*1024
def checkpoint():target.write_text(json.dumps(log,ensure_ascii=False,indent=2)+'\n')
target=directory/'sessions.json'
assert not target.exists()
build=read(here/'build.json')
assert pin(runner/'Play-High.cmd')==build['cmd']and pin(runner/'play.mjs')==build['launcher']
assert (runner/'Play-High.cmd').read_text().splitlines()[-1]=='node play.mjs --high'
assert (runner/'play.mjs').read_text().count('test?.directory??homedir()')==1
assert Path('/usr/bin/chromium').is_file()
assert all(not (directory/f'home-{k}').exists()for k in 'AB')
assert not any((directory/(k+'.json')).exists()for k in ['A','B','restart'])
log=dict(status='HOLD',manifest=build['manifest'],driver=pin(here/'driver.mjs'),script=pin(Path(__file__)),nonblocking=True,runs=[],oldSaveDataRead=False)
checkpoint()
aFolder=directory/'home-A'
bFolder=directory/'home-B'
for mode,home in [('A',aFolder),('B',bFolder),('restart',bFolder)]:
 r=dict(mode=mode,freeBytes=shutil.disk_usage(directory).free,availableMemory=memory())
 log['runs'].append(r);checkpoint()
 if r['freeBytes']<700*1024**2 or r['availableMemory']<2*1024**3:
  r['skip']='not enough resources';checkpoint();sys.exit(72)
 if mode!='restart':
  home.mkdir(mode=0o700)
  (home/'tmp').mkdir(mode=0o700)
 if mode=='B':
  # Unrelated pre-existing synthetic file. It is never selected or written by the app.
  sibling=home/'Downloads/WindStars/WindStars-save-00000000000000000000000000000000.json'
  sibling.parent.mkdir(parents=True);sibling.write_bytes(b'private synthetic sibling\n')
  original=pin(sibling)
 if mode!='A':assert files(aFolder)==log['runs'][0]['afterExit'] and pin(sibling)==original
 r['priorFiles']=files(home)
 assert mode!='restart'or r['priorFiles']==log['runs'][1]['afterExit']
 env=dict(PATH=os.environ['PATH'],LANG='C.UTF-8',HOME=str(home),TMPDIR=str(home/'tmp'),
   XDG_CONFIG_HOME=str(home/'.config'),XDG_CACHE_HOME=str(home/'.cache'),XDG_DATA_HOME=str(home/'.local/share'),
   WS_DATA=str(directory),WS_SOURCE=str(base),WS_MODE=mode,WS_BROWSER=str(browser),GOMAXPROCS='1',UV_THREADPOOL_SIZE='2')
 print('BEGIN APPLICATION',mode,flush=True)
 job=subprocess.run(['node','--import',str(here/'driver.mjs'),'play.mjs','--high'],cwd=runner,env=env)
 # At this point the launcher process has exited. No temporary artifact is used for import.
 r['exit']=job.returncode;r['afterExit']=files(home);checkpoint()
 assert job.returncode==0,mode
 evidence=read(directory/(mode+'.json'))
 assert evidence['status']=='CLOSED'and evidence['contextClosed']and evidence['pageClosed']and evidence['durable']
 assert evidence['files']==evidence['filesAtClose']==r['afterExit']
 assert len(evidence['exports'])==len(r['afterExit'])-len(r['priorFiles'])
 assert all(s in r['afterExit']for s in r['priorFiles'])
 for x in evidence['exports']:assert dict(name=x['nameTag'],file=x['file'])in r['afterExit']
 if mode!='A':assert pin(sibling)==original and files(aFolder)==log['runs'][0]['afterExit']
 r['verifiedAfterExit']=True;r['evidence']=pin(directory/(mode+'.json'));checkpoint()
 print('PERSISTED AFTER PROCESS',mode,len(r['afterExit']),flush=True)
log['status']='PASS'
log['verify']=subprocess.check_output(['node','play.mjs','--verify'],cwd=runner,text=True).strip()
assert log['verify']=='OK 101 '+build['manifest']
checkpoint()
print('ROUNDTRIP DONE',flush=True)
