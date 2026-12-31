"""Optional once-only Chromium launch from a byte-checked private archive.
Reuses the pinned browser observer and touch controls. Only one new marker.
Usage: python3 -B smoke.py DOWNLOADED_ZIP CHROMIUM NEW_LOG_DIRECTORY
"""
from pathlib import Path
import sys,subprocess,json,shutil,os,time,fcntl,tempfile,zipfile
from rebuild import title,current,prior,web,source,put,enc,h,sha,read
assert __debug__
os.umask(0o077)
home=Path(__file__).resolve().parent
prev=home.parent/prior
def driver():
 old=prev/'touch-dive.mjs'
 assert h(old)=='c5674d5ceb271f7965f4c3f6cea128f2a5410feedcf510fcc216a4ae47073e50'
 s=old.read_text()
 s=s.replace("path.join(work,'CloudBrook-Private','play.mjs')","path.join(work,'play.mjs')")
 s=s.replace("path.join(work,'production.json')","path.join(work,'Recovery','inventory.json')")
 s=s.replace('CloudBrook offline entry','DryBank verified ZIP root')
 a=s.index(' for(const [i,id,xyz]of')
 b=s.index(' await shut()',a)
 s=s[:a]+""" await map()
 const tab=await visitTab('L-1')
 const key='windstars.base.network.prism'
 assert(tab.list.some(x=>x[0]===key&&x[1].includes('折光矿厅')&&x[2]))
 await tap('[id="'+key+'"]')
 const landed=await landing('prism',v=>v.level.includes('L-1')&&Math.hypot(v.p[0]+110,v.p[1]+9.688,v.p[2]+94)<.30)
 const saved=await store('arrived')
 retain(start,saved,['visits'])
 assert(saved.info.level==='L-1')
 const stopped=await goNorth('prism',36,.20,.15)
 mark('walked-prism',{n:stopped.n,from:landed.p,to:stopped.p,dxz:gap(landed.p,stopped.p),layer:stopped.level,foot:foot(stopped)})
 assert(stopped.level.includes('L-1')&&gap(landed.p,stopped.p)<2)
 const done=await store('done')
 retain(start,done,['visits'])
 assert(done.info.visited.length===1&&done.info.visited[0]===hash(key).slice(0,16))
""" +s[b:]
 assert not any(x in s for x in ('dispatchEvent(','.click(','.setItem(','.removeItem(','.clear(','.addInitScript(','.route(','setInputFiles','screenshot(','launchPersistentContext','setStorage','Storage.set','game.warp','setCurrentTime('))
 return s.encode()
def main():
 archive,binary,out=[Path(i).resolve()for i in sys.argv[1:]]
 assert not out.exists() and archive.is_file()and not archive.is_relative_to(out)
 meta=read(home/'archive.json')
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
    put(app,k[len(title)+1:],z.read(k))
  manifest=read(app/'Recovery/inventory.json')
  assert h(app/'Recovery/inventory.json')==meta['archiveManifest']
  assert all(h(app/k)==v for k,v in manifest['player'].items())
  assert len(manifest['player'])==120
  ticket.update(launcher=h(app/'play.mjs'),openedAtRoot=True,playerFiles=120)
  assert ticket['launcher']=='24ac29280b68077f01d4e621daecaa17e1d00527f40514b65349ecbab313cb50'
  target=w/'play-prism.mjs';target.write_bytes(data)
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
   with open(out/'transcript.log','xb')as f:
    rc=subprocess.run(['timeout','--signal=TERM','--kill-after=12s','340s','nice','-n','12','ionice','-c3','taskset','-c','0-5','node',target,app,binary,w/'test-only'],stdout=f,stderr=subprocess.STDOUT).returncode
   ticket['elapsedS']=round(time.monotonic()-a,3)
  ticket['lockReleased']=True
  if (w/'test-only/receipt.json').is_file():
   raw=(w/'test-only/receipt.json').read_bytes()
   (out/'receipt.json').write_bytes(raw)
  assert h(archive)==meta['sha256'] and all(h(app/k)==v for k,v in manifest['player'].items())
  ticket['unchanged']=True
  end('Review hold' if rc else 'Completed, check receipt.',rc)
if __name__=='__main__':main()
