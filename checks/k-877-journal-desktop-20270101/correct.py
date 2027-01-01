"""Companion CPU check on the actual recovered file only. No browser, profile or raw save is copied."""
import os,sys,json,hashlib,subprocess,time,shutil
from pathlib import Path
assert __debug__
if not __debug__:raise SystemExit('assertions required')
os.umask(0o077)
here=Path(__file__).resolve().parent
hist,fixtures,base,app,dom,work=(Path(os.path.abspath(k))for k in sys.argv[1:7])
def h(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def j(p):return json.loads(p.read_bytes())
def records(p):return [json.loads(x)for x in p.read_bytes().splitlines()]
def once(s,a,b):
 assert s.count(a)==1
 return s.replace(a,b)
def real(p):assert p.exists()and not p.is_symlink()and p.resolve()==p and p.stat().st_uid==os.getuid()
assert dom==Path('/tmp')/'ws-877-journal-desktop-20270101'/'bridge'and work.parent==dom.parent
assert work.name=='corrected'and not work.exists()
real(dom);real(fixtures);real(hist)
assert h(hist/'native.mjs')=='eb3b66f0a05fa16ad754e649f5240972d22a5405bd8ac3ec66c99e8b8fe01ffc'
# Only reuse the static fixture, never the prior slot or input log.
assert h(fixtures/'pin.json')=='12750f48bc78d8bb59f52c83d07b30ca6ebd6634deb22daeccbd0be9d78f3cf0'
pin=j(fixtures/'pin.json');info=j(here/'launcher.json')
assert pin['source']==info['source']and pin['manifest']==info['web']and h(app/'web'/pin['index'])==pin['indexSHA']
assert h(app/'play.mjs')==info['launcher']
assert (app/'web'/pin['index']).read_text().count('J.menu(zl("wayList"),T,()=>{zt(),_.select(),xl.close()})')==1
for name in ('dom.json','env.mjs','lists.mjs'):assert h(fixtures/name)==pin[name.split('.')[0]]
proof=j(dom/'processes.json')
assert proof['closedAll']and proof['web']==pin['manifest']and proof['source']==pin['source']
for stage in proof['stages'][1:]:assert stage['exit']==0 and stage['sha']==h(dom/(stage['stage']+'.jsonl'))
def original(side):
 d=dom/(side+'-download')/'Downloads/WindStars/Desktop-DryBank-P1'
 real(d)
 fs=list(d.glob('WindStars-save-*.json'));assert len(fs)==1
 real(fs[0]);assert h(fs[0])==proof['afterSourceClose']['file']
 return fs[0]
file=original('target')
assert file.read_bytes()==original('source').read_bytes()
assert len(file.read_bytes())==782 and h(file)=='c8babfa6363f5ac2ac3183551a1942b28aa9512bf9e63fe372a0412d3c1c47af'
def stamp(p):return (p.stat().st_ino,p.stat().st_mtime_ns,h(p))
before=[stamp(original(k))for k in ['source','target']]
failed=work.parent/'cpu'
assert h(failed/'revisit.jsonl')=='abad4b220d8f486610459f9deb06abc58d8816620cfe5e01be26f59c4edc2308'
assert records(failed/'revisit.jsonl')[-1]['event']=='failure'
source=(hist/'native.mjs').read_text().split('async function play(){')[0]
source=once(source,"['A1','A2','B1','B2','B3']","['pick','revisit']")
source=once(source,"const old=mode.startsWith('A'),cold=mode.endsWith('2'),upgrade=mode==='B3'","const old=false")
source+=(here/'cpu-guidance.mjs').read_text()
for ban in ['setItem(','.clear(','.removeItem(','isTrusted:true','setTranslation','game.warp','setNextKinematic','setClock','world.step(','setEnabled(','.restore(','JSON.stringify(envelope','book.data','setInputFiles','KeyM','site-3','setTimeout(']:assert ban not in source,ban
work.mkdir()
driver=work/'driver.mjs'
driver.write_text(source)
subprocess.run(['node','--check',driver],check=True)
libs=base/'node_modules'
db=work/'anonymous.sqlite'
pin['driver']=h(driver)
controller=dict(firstFailure=h(failed/'revisit.jsonl'),prior=h(hist/'native.mjs'),tail=h(here/'cpu-guidance.mjs'),fixture=h(fixtures/'pin.json'),combined=h(driver),
 source=pin['source'],web=pin['manifest'],identicalFile=h(file),cpuOnly=True,simulatedFilePicker=True,realDiskFile=True,realWebGL=False,stages=[])
def update():(work/'cpu.json').write_text(json.dumps(controller,indent=1)+'\n')
for mode in ('pick','revisit'):
 assert (db.exists()==(mode=='revisit'))and not db.is_symlink()
 assert int(next(line.split()[1]for line in Path('/proc/meminfo').read_text().splitlines()if line.startswith('MemAvailable:')))>4096*1024
 assert shutil.disk_usage(work).free>300*1048576
 directory=work/mode;directory.mkdir()
 (directory/'dom.json').write_bytes((fixtures/'dom.json').read_bytes())
 (directory/'pin.json').write_text(json.dumps(pin)+'\n')
 if mode=='revisit':
  values=records(work/'pick.jsonl')
  assert values[-1]['event']=='exit'and values[-1]['reloads']==1
  closed=next(x for x in values if x.get('label')=='closed')
  (directory/'prior.json').write_text(json.dumps({'backupHash':closed['backupHash']}))
 env=dict(PATH=os.environ['PATH'],HOME=str(directory),TMPDIR=str(directory),LANG='C.UTF-8',NODE_PATH=str(libs),GOMAXPROCS='1',NODE_ENV='production',UV_THREADPOOL_SIZE='2',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1',RAYON_NUM_THREADS='1')
 def verify():assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,env=env,text=True).strip()=='OK 101 '+pin['manifest']
 verify()
 trace=work/(mode+'.jsonl')
 part=dict(mode=mode,newStorage=not db.exists(),deadlineS=170)
 controller['stages'].append(part);update()
 print(mode,'starting',flush=True)
 now=time.monotonic()
 with (directory/'stderr').open('xb')as out:
  rc=subprocess.run(['timeout','--kill-after=10s','170s','nice','-n','12','ionice','-c3','node','--experimental-webstorage','--localstorage-file='+str(db),'--max-old-space-size=3100','--v8-pool-size=1',driver,directory,libs/'three',fixtures,trace,app,mode,file],cwd=directory,env=env,stdout=out,stderr=subprocess.STDOUT).returncode
 part.update(exit=rc,elapsedS=round(time.monotonic()-now,3))
 if trace.exists():
  rows=records(trace)
  part.update(records=len(rows),last=rows[-1]['event'],n=rows[-1]['n'],sha=h(trace))
 update()
 print(mode,rc,part.get('n'),part.get('last'),flush=True)
 if rc:raise SystemExit(rc)
 assert rows[-1]['event']=='exit'and not rows[-1]['errors']
 assert db.is_file()and db.stat().st_size>0
 verify()
 assert before==[stamp(original(k))for k in ['source','target']]
 part.update(diskExportsUnchanged=True)
 update()
