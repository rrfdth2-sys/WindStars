"""One non-blocking lease. Run the exact DryBank release entry from the specified private ZIP.
python3 -B once.py DRYBANK_ZIP EXISTING_CHROMIUM NEW_PRIVATE_DIRECTORY
"""
from pathlib import Path
import sys,subprocess,json,shutil,os,time,fcntl,tempfile,zipfile,hashlib
assert __debug__
os.umask(0o077)
home=Path(__file__).resolve().parent
prev=home.parent/'k-876-regions-20261231'
ref=home.parent/'k-876-drybank-20261231'
assert hashlib.sha256((ref/'rebuild.py').read_bytes()).hexdigest()=='4d0b02ee2690cca24dadeb1c7aa7613f1339b89288a0f26b8334a62e24eeeb9a'
sys.path.insert(0,str(ref))
from rebuild import title,web,source,put,enc,h,sha,read
def driver():
 old=prev/'touch-dive.mjs'
 assert h(old)=='c5674d5ceb271f7965f4c3f6cea128f2a5410feedcf510fcc216a4ae47073e50'
 s=(home/'visit.mjs').read_text()
 assert not any(x in s for x in ('dispatchEvent(','.click(','.setItem(','.removeItem(','.clear(','.addInitScript(','.route(','setInputFiles','screenshot(','launchPersistentContext','setStorage','Storage.set','game.warp','setCurrentTime('))
 return s.encode()
def main():
 archive,binary,out=[Path(i).resolve()for i in sys.argv[1:]]
 assert not out.exists() and archive.is_file()and not archive.is_relative_to(out)
 meta=read(ref/'archive.json')
 assert meta['sha256']=='45ecc5a4fc16d823e3a4f71c67a9f10356fd06cd56e97d6656484553a489b7ef'
 assert h(archive)==meta['sha256'] and archive.stat().st_size==meta['bytes']
 assert h(binary)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
 assert meta['source']==source and meta['manifest']==web
 data=driver()
 out.mkdir()
 ticket=dict(archive=meta['sha256'],source=source,web=web,chromium=h(binary),driver=sha(data),exclusive=False,attempts=0,started=False,observer=h(prev/'touch-dive.mjs'))
 def save():(out/'lease.json').write_bytes(enc(ticket))
 def end(reason,code):
  ticket.update(result=reason,exit=code);save();print(reason,flush=True);raise SystemExit(code)
 with tempfile.TemporaryDirectory(prefix='ws-bank-player-')as work:
  w=Path(work);app=w/title;app.mkdir()
  assert shutil.disk_usage(w).free>300*1024**2
  with zipfile.ZipFile(archive)as z:
   assert len(set(z.namelist()))==len(z.namelist())==meta['files']
   for k in z.namelist():
    assert k.startswith(title+'/')
    rel=k[len(title)+1:]
    if not rel.startswith('Recovery/')or rel=='Recovery/inventory.json':put(app,rel,z.read(k))
  manifest=read(app/'Recovery/inventory.json')
  assert h(app/'Recovery/inventory.json')==meta['archiveManifest']
  assert all(h(app/k)==v for k,v in manifest['player'].items())
  assert len(manifest['player'])==120
  ticket.update(launcher=h(app/'play.mjs'),openedAtRoot=True,playerFiles=120)
  assert ticket['launcher']=='24ac29280b68077f01d4e621daecaa17e1d00527f40514b65349ecbab313cb50'
  target=w/'visit.mjs';target.write_bytes(data)
  subprocess.run(['node','--check',target],cwd=w,check=True)
  assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()=='OK 101 '+web
  ticket['freeMiB']=int(next(l.split()[1]for l in Path('/proc/meminfo').read_text().splitlines()if l.startswith('MemAvailable:')))//1024
  ticket['diskMiB']=shutil.disk_usage(w).free//1024**2
  save()
  if ticket['freeMiB']<4096 or ticket['diskMiB']<580:end('Resource limit. NOT RUN.',72)
  with open('/tmp/windstars-render-serial.lock','a')as lock:
   ticket['attempts']=1
   try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
   except BlockingIOError:end('Renderer busy. NOT RUN.',73)
   ticket['exclusive']=True;save()
   tasks=subprocess.check_output(['ps','-eo','comm=,state='],text=True)
   if any(t.split()[0].lower() in ('chrome','chromium','headless_shell','chrome-headless','chrome-headless-shell','blender','firefox','xvfb') and t.split()[-1]!='Z'for t in tasks.splitlines()if t.strip()):end('Active renderer. NOT RUN.',74)
   ticket['started']=True;save()
   a=time.monotonic()
   # The new browser profile stays in the temp directory. Save redacted stream independently.
   os.environ['WS_EVIDENCE']=str(out/'stream.json')
   with open(out/'transcript.log','xb')as f:
    rc=subprocess.run(['timeout','--signal=TERM','--kill-after=12s','1220s','nice','-n','12','ionice','-c3','taskset','-c','0-5','node',target,app,binary,w/'test-only'],stdout=f,stderr=subprocess.STDOUT).returncode
   ticket['elapsedS']=round(time.monotonic()-a,3)
  ticket['lockReleased']=True
  if (w/'test-only/receipt.json').is_file():
   raw=(w/'test-only/receipt.json').read_bytes()
   (out/'receipt.json').write_bytes(raw)
  assert h(archive)==meta['sha256'] and all(h(app/k)==v for k,v in manifest['player'].items())
  ticket['unchanged']=True
  end('Review hold' if rc else 'Completed, check receipt.',rc)
if __name__=='__main__':main()
