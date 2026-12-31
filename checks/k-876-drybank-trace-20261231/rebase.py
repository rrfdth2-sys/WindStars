"""DryBank-only source handoff. No Android packaging, device, network or player storage.
python3 -Bu rebase.py DRYBANK_ZIP TRACE_SOURCE_ZIP NEW_OUTPUT [--qa]
All input paths must be supplied explicitly. Requires Linux x86_64, Node 24.24, Git, Python 3.12.
"""
from pathlib import Path,PurePosixPath
import hashlib,io,sys,os,json,subprocess,zipfile,tempfile,shutil,re,platform
if not __debug__:raise RuntimeError('enable assertions')
os.umask(0o077)
here=Path(__file__).resolve().parent
DRY='45ecc5a4fc16d823e3a4f71c67a9f10356fd06cd56e97d6656484553a489b7ef'
TRACE='922c891a845f636218adb0ea1cc31f4186557b7c935e7e02b9e240e2fc715c4f'
ROOT='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
WEB='574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee'
PATCH='3ebc5c6b2a7bea8d5483734e8d301195d01b81ca5831a72a947df2192381d91f'
BANK='b59f9e34d01a99b5dae8d2bf9181a7105fb18b01527f4177d7e2d4c7a28b1d1c'
FIXED='b2997732e85a4262860b20f54244222073d1f97d52fcbb3eb4178c9ba604e091'
SETTINGS='93ffd64a18bb4acece1d0fad05c87780ea06636131bd0db242c9667d2330bcb2'
PREV='9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3'
BUILD='876.DryBank.Trace.1'
ID='art.windstars.drybank876.trace1'
DNAME='WindStars-K876-DryBank-Private-20261231/'
TNAME='WindStars-CloudBrook-876-Android-Trace-Source-HOLD-20261231/'
sha=lambda b:hashlib.sha256(b).hexdigest()
read=lambda p:json.loads(p.read_bytes())
def h(p):
 with p.open('rb')as f:return hashlib.file_digest(f,'sha256').hexdigest()
def safe(k):
 f=PurePosixPath(k)
 assert f.parts and not f.is_absolute()and str(f)==k and '\\'not in k and ':'not in k
 assert not set(f.parts)&{'..','.git','.ssh','Default','Profile','__pycache__'}
 assert not re.search(r'(?i)\.(apk|aab|dex|keystore|key|jks|pem|p12|pfx)$',k)
 return f
def put(p,data):
 p.parent.mkdir(exist_ok=True,parents=True)
 with p.open('xb')as f:f.write(data)
def emit(p,v):put(p,(json.dumps(v,indent=1,sort_keys=True,ensure_ascii=False)+'\n').encode())
def by(p):return {x.relative_to(p).as_posix():x.read_bytes()for x in p.rglob('*')if x.is_file()}
def hashes(t):return {k:sha(v)for k,v in sorted(t.items())}
def dig(t):
 d=hashlib.sha256()
 for k,v in sorted(t.items()):d.update(k.encode()+b'\0'+v+b'\0')
 return d.hexdigest()
def manifest(t):
 return sha(json.dumps([dict(name=k,bytes=len(v),sha256=sha(v))for k,v in sorted(t.items())],ensure_ascii=False,separators=(',',':')).encode())
def env(w):
 return dict(PATH=os.environ['PATH'],HOME=str(w),LANG='C.UTF-8',PYTHONDONTWRITEBYTECODE='1',TMPDIR=str(w),GIT_CONFIG_NOSYSTEM='1',
   GOMAXPROCS='1',OMP_NUM_THREADS='1',RAYON_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1',UV_THREADPOOL_SIZE='1')
def call(w,*cmd):
 return subprocess.check_output(cmd,cwd=w,env=env(w),text=True).strip()
def apply(w,p,*args,ok=True):
 r=subprocess.run(['git','apply','--no-index','--whitespace=error',*args,'-'],cwd=w,input=p,capture_output=True,env=env(w))
 assert (r.returncode==0)==ok,r.stderr.decode()[:240]
def extract(z,top,dir):
 assert len(set(z.namelist()))==len(z.namelist())
 for k in z.namelist():
  assert k.startswith(top)
  put(dir/safe(k[len(top):]),z.read(k))
def inventory(root,filename):
 lines=(root/filename).read_text().splitlines()
 for line in lines:
  v,k=line.split('  ',1)
  assert h(root/safe(k))==v,k
 return len(lines)
def original(w,up,output):
 assert h(up)==TRACE and up.stat().st_size==131481
 a=w/'up'
 with zipfile.ZipFile(up)as z:extract(z,TNAME,a)
 k=a/'kit'
 assert h(a/'CONTENTS.sha256')=='e363023dfc24fb9fbc7a060446454d29b84efcf305ac12d0c2d63504ff72cdda'
 assert inventory(a,'CONTENTS.sha256')==47
 assert h(k/'SHA256SUMS')=='9a2fa299540db10f56fc96bb20e04ba81d5a44299946eca36d8489ce9822bba9'
 inventory(k,'SHA256SUMS')
 host=w/'host'
 call(w,sys.executable,'-B',k/'prepare.py',a/'original',a/'old/mobile.patch',host)
 assert by(host/'android')==by(a/'candidate/android')
 assert read(host/'restore.json')==read(k/'restore.json')
 observer=w/'observer'
 before=by(a/'observer');pins=read(k/'overlay.json')
 assert hashes(before)==pins['prior']
 shutil.copytree(a/'observer',observer)
 prev=(k/'recorder.patch').read_bytes()
 assert sha(prev)==pins['patch']
 apply(observer,prev,'--check');apply(observer,prev)
 apply(observer,prev,'--check',ok=False)
 apply(observer,prev,'-R');assert by(observer)==before
 apply(observer,prev)
 put(observer/'android-port.mjs',(k/'android-port.mjs').read_bytes())
 assert hashes(by(observer))==pins['modified'] and by(observer)==by(a/'candidate/overlay')
 t=output/'trace'
 for rel in ['candidate/android','candidate/overlay']:
  shutil.copytree(a/rel,t/rel)
 for name in ('assets.py','compile-check.py','callbacks.py','ui.mjs','check-report.mjs','wire.mjs','prepare.py','android-port.mjs','PortRig.java','ui.json','callbacks.json','mobile-native.mjs'):
  put(t/'kit'/name,(k/name).read_bytes())
 put(t/'qa/env.mjs',(a/'qa/env.mjs').read_bytes())
 old=by(t)
 patch=(here/'drybank.patch').read_bytes()
 assert sha(patch)==PATCH and h(here/'delta.json')=='390340d918ec34bacca56897741df3648c0611511bfe3aae22f0a8a98d04c61c'
 apply(t,patch,'--check');apply(t,patch);new=by(t)
 delta={k:[sha(old[k]),sha(new[k])]for k in old if new[k]!=old[k]}
 assert old.keys()==new.keys() and delta==read(here/'delta.json') and len(delta)==12
 apply(t,patch,'--check',ok=False)
 apply(t,patch,'-R','--check');apply(t,patch,'-R');assert by(t)==old
 apply(t,patch);assert by(t)==new
 android=by(t/'candidate/android');overlay=by(t/'candidate/overlay')
 assert overlay['android-port.mjs']==old['candidate/overlay/android-port.mjs']==new['kit/android-port.mjs']
 assert android['res/drawable/star.xml']==old['candidate/android/res/drawable/star.xml']
 assert android['Game.java'].replace(BUILD.encode(),b'876.CloudBrook.Trace.1')==old['candidate/android/Game.java']
 emit(t/'candidate/restore.json',dict(candidate=dig(android),old=dig(by(a/'candidate/android')),reversible=True,patch=PATCH))
 return t,dict(oldHost=dig(by(a/'candidate/android')),newHost=dig(android),oldOverlay=dig(by(a/'candidate/overlay')),newOverlay=dig(overlay),
  overlayFiles=hashes(overlay),hostFiles=hashes(android),replayedObserver=True,replayedHost=True,duplicateRefused=True,exactReverse=True,reapplied=True,
  patch=PATCH,changed=sorted(delta),bridgeTransportUnchanged=True,version=BUILD,package=ID)
def drybank(w,p):
 assert h(p)==DRY and p.stat().st_size==104604866
 kit=w/'kit';u=w/'job';app=u/'CloudBrook-Private'
 b=u/'brook'
 with zipfile.ZipFile(p)as z:
  assert len(set(z.namelist()))==len(z.namelist())==129
  get=lambda k:z.read(DNAME+k)
  inv=json.loads(get('Recovery/inventory.json'))
  assert sha(get('Recovery/inventory.json'))=='d28dcfa4c84b57f398882aeda02d3c0c255a9ad3c0c790b19bf081b65e3f2713'
  assert inv['source']==ROOT and inv['manifest']==WEB and inv['originalSource']==PREV
  assert len(inv['player'])==120 and sha(get('SHA256SUMS'))=='7dda60761f27398b632ba9a851b33ef38ef0cbae1f63c880481294ff2720a959'
  for line in get('SHA256SUMS').decode().splitlines():
   v,k=line.split('  ',1)
   assert sha(get(k))==v
   if k in inv['player']:put(app/safe(k),get(k))
  assert call(app,'node','play.mjs','--verify')=='OK 101 '+WEB
  live=by(app/'web');fixed={k:v for k,v in live.items()if k!='index.html'and not k.startswith('assets/')}
  assert len(fixed)==70 and manifest(fixed)==FIXED
  for k in fixed:
   f=u/'public'/k;f.parent.mkdir(exist_ok=True,parents=True)
   os.link(app/'web'/k,f)
  with zipfile.ZipFile(io.BytesIO(get('Recovery/DryBank-Inputs.zip')))as src,zipfile.ZipFile(io.BytesIO(get('Recovery/Offline-Inputs.zip')))as orig:
   oi=json.loads(src.read('original/index.json'))
   old={k[16:]:orig.read(k)for k in oi['inner']if k.startswith('candidate/coach/')}
   new={k[16:]:src.read(k)for k in inv['kit']if k.startswith('candidate/coach/')}
   assert dig(old)==PREV and dig(new)==ROOT and len(new)==876 and old.keys()==new.keys()
   change='src/perf-travel.ts'
   assert [k for k in old if new[k]!=old[k]]==[change] and sha(new[change])==BANK
   assert sha(old[change])=='fd99de5f0670c0cf439074a00d2404fdbf644d1a1c59e66e95b17bca17a18d92'
   assert sha(new['src/core/files.ts'])=='f4b2591b3b490e12f8a126d6cf8ba20e2638daa2274cacd5b6c7cb8936bc30c8'
   assert sha(new['src/core/m02-save-scope.ts'])=='4a56a093bff470525b0577de36cd799d0e1598c1d78fc8bb05d04d6cb5cfffc9'
   for k,v in new.items():put(b/'coach'/safe(k),v)
   bank=get('Recovery/dive.patch')
   assert sha(bank)=='41b5ed3fdbdfb728cf74521b93c86d1e8396696051616298a7e10aef006de873'
   apply(b/'coach',bank,'--check',ok=False)
   apply(b/'coach',bank,'-R');assert by(b/'coach')==old
   apply(b/'coach',bank);assert by(b/'coach')==new
   put(b/'flags.json',src.read('candidate/flags.json'))
   for f in ('observed.json','manifest.json'):put(b/'web1'/f,src.read('expected/'+f))
   prod=json.loads(src.read('expected/production.json'))
   assert prod['pins']==102 and prod['typecheck'] and prod['effective']==57 and prod['identicalAssets']==70
   assert h(b/'web1/observed.json')==SETTINGS and h(b/'flags.json')=='c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1'
   assert h(app/'play.mjs')==prod['isolatedLauncher']=='24ac29280b68077f01d4e621daecaa17e1d00527f40514b65349ecbab313cb50'
   put(kit/'bundle.json',orig.read('base/bundle.json'))
   assert h(kit/'bundle.json')=='9f52f0d2337e5ae5964b4e8d75533c1f8a7f1e8c351f82379d77c3d1c1132d9a'
   pins=read(kit/'bundle.json')['files']
   assert len(pins)==5984
   for k,v in pins.items():
    key='base/'+k
    if key in oi['shared']:
     name=inv['originalReuse'][oi['shared'][key]]
     blob=(app/safe(name)).read_bytes()
    else:blob=orig.read(key)
    assert sha(blob)==v,k
    if k.startswith(('inputs/','ref/','node_modules/')) or k=='tools/build128.py':
     put(kit/safe(k),blob)
     if k.endswith('/bin/esbuild'):(kit/k).chmod(0o700)
   assert sum(k.startswith('node_modules/')for k in pins)==3234
   (u/'node_modules').symlink_to(kit/'node_modules',target_is_directory=True)
   proof=dict(source=ROOT,web=WEB,launcher=h(app/'play.mjs'),files=876,productionFiles=101,config=SETTINGS,reusedDependencies=3234,checkedBundle=5984,
    onlyChangeFromCloudBrook=change,bank=sha(bank),patchedFile=BANK,exactBackAndForth=True,publicFiles=len(fixed),publicManifest=FIXED,
    locks=prod['pins'],flags=prod['effective'],overlapWithProbe=[],noGameSourceChange=True)
   return kit,u,proof
def stage(w,kit,job,output,mode):
 trace=output/'trace';plug=trace/'candidate/overlay'
 runner=w/'staged';runner.mkdir(exist_ok=True)
 call(w,sys.executable,'-B',plug/'build.py',kit,job,runner,mode)
 raw=runner/mode
 receipt=read(raw/'trace-build.json')
 js=by(raw/'web')
 if mode=='build':
  assert len(js)==31
  fixed=by(job/'public')
  assert set(fixed).isdisjoint(js)
  js.update(fixed)
 assert len(js)==101 and manifest(js)==receipt['observed'] and receipt['mode']==mode
 assert receipt['raw']==WEB and receipt['source']==ROOT and receipt['proof']==SETTINGS
 assert receipt['flags']==57 and receipt['fixed']==70
 assert h(raw/'observed.json')==SETTINGS
 flags=read(raw/'observed.json')['effective']
 assert flags['VITE_WS_PRIVATE_FULL_PERF']==flags['VITE_WS_PRIVATE_P0_BENCH55']=='1'
 scripts=b'\n'.join(v for k,v in js.items() if k.endswith('.js'))
 for marker in ('windstars.drybank876.trace1.','windstars-frame-v1','D876-A01','windstars.cloudbrook.frame.v1','ws-frame-land','.drybank876-trace1',
   'windstars.drybank876.trace1.m02-unified-yard.park.v1','windstars-export-v1',ROOT,'DryBank-876'):
  assert marker.encode()in scripts,marker
 for marker in ('windstars.mirror-perf.127k.','ws-frame-receipt','.mirror-perf-127k','WindStars-Frame-','windstars.cloudbrook876.trace1.','.cloudbrook876-trace1','C876-A01',PREV):
  assert marker.encode()not in scripts,marker
 if mode=='build':
  assert not any(s in scripts for s in (b'armLanding:',b'CPUOnly',b'__snap=',b'__boot='))
  assets=json.loads(call(w,sys.executable,'-B',trace/'kit/assets.py',job,raw))
  assert assets['fixedManifest']==FIXED and assets['assetFiles']==101 and assets['manifest']==receipt['observed'] and assets['travel']==BANK
  emit(output/'assets.json',assets)
 else:assert b'CPUOnly'in scripts
 assert dig(by(job/'brook/coach'))==ROOT
 target=output/'diagnostic'/mode
 for k in ['dom.json','package.json','trace-build.json','observed.json']:put(target/k,(raw/k).read_bytes())
 for k,blob in js.items():
  dest=target/'web'/safe(k)
  if mode=='native' and not k.startswith('assets/')and k!='index.html':
   donor=output/'diagnostic/build/web'/k
   assert donor.read_bytes()==blob
   dest.parent.mkdir(exist_ok=True,parents=True);os.link(donor,dest)
  else:put(dest,blob)
 assert by(target/'web')==js
 emit(output/(mode+'.json'),receipt)
 print('Web assets only',mode,receipt['observed'],flush=True)
 return receipt
def main():
 assert platform.system()=='Linux' and platform.machine()=='x86_64'
 assert len(sys.argv)==4 or sys.argv[4:]==['--qa']
 dry,trace,output=[Path(k).resolve()for k in sys.argv[1:4]]
 assert not output.exists()and output.parent.is_dir()
 with tempfile.TemporaryDirectory(prefix='ws-dry-trace-')as tmp:
  w=Path(tmp)
  assert shutil.disk_usage(w).free>950*1024**2 and not os.statvfs(w).f_flag&os.ST_NOEXEC
  assert call(w,'node','-v')=='v24.24.0'
  assert h(trace)==TRACE and h(dry)==DRY
  output.mkdir(mode=0o700)
  t,proof=original(w,trace,output)
  kit,job,info=drybank(w,dry)
  plugin=(t/'candidate/overlay/overlay.mjs').read_text()
  files=re.findall(r"^ '([^']+)':'([a-f0-9]{64})'",plugin,re.M)
  assert len(files)==7 and all(h(job/'brook/coach/src'/k)==digest for k,digest in files)
  info['instrumented']=dict(files)
  assert 'perf-travel.ts'not in info['instrumented']
  info.update(drybankZip=DRY,traceZip=TRACE,upstreamAndroid='2b13ed35da114268ecc9b569a229fe8566586240',upstreamRecorder='daf878889d3f5b1e05b7306fe8511be6045c13df',
   drybankTag='692fa1d6ac7d09ae0341f8dae4adf3def902e9fe',rebase=proof,apk=False)
  emit(output/'source.json',info)
  print('Pinned DryBank, isolated host and reversible overlay OK',ROOT,flush=True)
  try:
   for mode in (['build','native']if len(sys.argv)==5 else ['build']):stage(w,kit,job,output,mode)
  except Exception:
   for log in w.glob('staged/*/compile.log'):
    print(log.read_text()[-1200:],file=sys.stderr)
   raise
  assert h(dry)==DRY and h(trace)==TRACE
  assert dig(by(job/'brook/coach'))==ROOT and manifest(by(job/'CloudBrook-Private/web'))==WEB
  print('Inputs intact. No Android package.',flush=True)
if __name__=='__main__':main()
