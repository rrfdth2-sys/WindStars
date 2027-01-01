"""Rebuild the 877 A06 Android source project offline. No desktop compilation, Gradle, device, package or signing."""
import os,sys,hashlib,json,zipfile,io,subprocess,platform,shutil,re,xml.etree.ElementTree as ET
from pathlib import Path,PurePosixPath
if not __debug__:raise SystemExit('Assertions required')
os.umask(0o077)
HERE=Path(__file__).resolve().parent
BASE='0d63fb280655f4cac9121263348ceba125bb8c8e6b4596a9f05242f5ed1a525a'
LAND='e1974c08bdba785d4a2599d4f8e4ab5016b7f95a7024aced96cec6887e9bc947'
NOTES='2c70af1782e3f8b29d75767b9ff8cb3a83ae0d2c189b2fd5dc6d90936ab0e38e'
SOURCE='c0fb5bfd4628709bbc3461ce0abe12157bc0927561c21bfab7c96801d4a0831d'
WEB='b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1'
OBS='0aaa0f748ad326faf82644ce2ef3f0074cd78020d8245466a09812ab3d692827'
ART='b2997732e85a4262860b20f54244222073d1f97d52fcbb3eb4178c9ba604e091'
PATCH='40af87feab61ebfb83f2853d708c7886a2a9c7522ab0afafe6b7831ef42262d5'
APP='art.windstars.drybank877.trace6'
VER='877.DryBank.Journal.Straight.Trace.6'
REC='D877-A06'
LABEL='DryBank-877-Journal-Straight'
ASSETS='app/src/main/assets/'
JAVA='app/src/main/java/art/windstars/realm/'
INPUTS=[
 ('WindStars-DryBank-Terrain-Offline-20270101',88385107,'2be7ef59d08e98e380ddba5b25ad4e45cd8571169f61c16c84e169d89b729a6d',16),
 ('WindStars-Journal-Straight-Offline-Delta-20270101',60537,'4c8eb276bed8660b116de1f675469bd8fa8964d5724cceed7f7027f6d4046435',19),
 ('WindStars-DryBank-Terrain-Android-Source-A04-A05',152084,'db482fd47c58e550907715b19bf18d65fb15983d37737bda3b1c11f3aaea2824',67)]
INNER='WindStars-DryBank-Integrated-Offline-20270101'
def sha(b):return hashlib.sha256(b).hexdigest()
def h(p):return sha(p.read_bytes())
def load(p):return json.loads(p.read_bytes())
def compact(o):return json.dumps(o,separators=(',',':'),ensure_ascii=False).encode()
def put(p,b):
 p.parent.mkdir(parents=True,exist_ok=True)
 with p.open('xb')as f:f.write(b)
def save(p,x):put(p,(json.dumps(x,ensure_ascii=False,sort_keys=True,indent=1)+'\n').encode())
def safe(k):
 p=PurePosixPath(k)
 assert p.parts and p.as_posix()==k and not p.is_absolute() and '..'not in p.parts and not re.search(r'[\\:\x00-\x1f]',k)
 return k
def tree(root):
 assert root.is_dir() and not root.is_symlink()
 result={}
 for p in root.rglob('*'):
  assert not p.is_symlink(),p.name
  if p.is_file():result[safe(p.relative_to(root).as_posix())]=p.read_bytes()
 return result
def digest(data):
 d=hashlib.sha256()
 for k,b in sorted(data.items()):d.update(k.encode()+b'\0'+b+b'\0')
 return d.hexdigest()
def catalog(data):return [dict(name=k,bytes=len(b),sha256=sha(b))for k,b in sorted(data.items())]
def manifest(data):return sha(compact(catalog(data)))
def lock(b):return {safe(k):v for v,k in (line.split('  ',1)for line in b.decode().splitlines())}
def subset(z,folder,total,choose):
 prefix=folder+'/'
 names=z.namelist()
 assert len(set(names))==len(names)==total and all(n.startswith(prefix)for n in names)
 raw=z.read(prefix+'SHA256SUMS')
 pins=lock(raw)
 assert set(prefix+k for k in pins)|{prefix+'SHA256SUMS'}==set(names)
 out={'SHA256SUMS':raw}
 for k,v in pins.items():
  if choose(k):
   b=z.read(prefix+k)
   assert sha(b)==v,k
   out[k]=b
 return out
def run(root,*args,check=True,stdin=None,timeout=150):
 env=dict(PATH=os.environ['PATH'],LANG='C.UTF-8',HOME=str(root.parent),TMPDIR=str(root.parent),
   GIT_CONFIG_NOSYSTEM='1',GIT_CONFIG_GLOBAL=os.devnull,PYTHONDONTWRITEBYTECODE='1',npm_config_offline='true',GOMAXPROCS='1')
 reply=subprocess.run(args,input=stdin,env=env,cwd=root,capture_output=True,timeout=timeout)
 if check and reply.returncode:
  print(reply.stderr.decode(errors='replace')[-720:],file=sys.stderr)
  raise RuntimeError('failed '+Path(args[0]).name)
 return reply
def apply(root,patch,reverse=False,again=False):
 cmd=['git','apply','--no-index','--whitespace=error']
 if reverse:cmd.append('--reverse')
 if again:
  assert run(root,*cmd,'--check','-',stdin=patch,check=False).returncode!=0
  return
 run(root,*cmd,'--check','-',stdin=patch)
 run(root,*cmd,'-',stdin=patch)
def obtain(paths):
 for p,(name,n,hash_,_)in zip(paths,INPUTS):
  assert p.is_file()and p.resolve()==p and p.stat().st_size==n and h(p)==hash_,name
 with zipfile.ZipFile(paths[0])as z:
  old=subset(z,INPUTS[0][0],16,lambda k:k.startswith('base/')or k in ('terrain.patch','land-pin.patch','source.json'))
 with zipfile.ZipFile(paths[1])as z:
  game=subset(z,INPUTS[1][0],19,lambda k:k in ('inputs.json','journal.patch','straight.patch','manifest.json','source.json','build.json','wiring.json'))
 with zipfile.ZipFile(paths[2])as z:
  oldHost=subset(z,INPUTS[2][0],67,lambda k:k.startswith('inputs/a04/'))
 assert len(oldHost)==16
 a={k.removeprefix('inputs/a04/'):b for k,b in oldHost.items() if k.startswith('inputs/a04/')}
 assert json.loads(a['android.json'])['sha256Tree']=='e337dae25c95cc54b71539eef14d8b13ed6b2cd1b685007945087dadb2bc8e39'
 assert json.loads(a['source.json'])['canonical']==LAND and json.loads(a['mobile.json'])['manifest']=='1fe823081b4d77516aa1a5b94b652e95e8299b7648f2e0c71e7b2ce1f9b23b9c'
 return old,game,{k:b for k,b in a.items()if '/' in k}
def controls(out,old,game):
 meta=json.loads(game['inputs.json']);src=json.loads(game['source.json']);assets=meta['art']
 assert src['reverseStack']==[SOURCE,NOTES,LAND]and src['unchangedAgainstJournal']==875 and src['journalRuntimeCrossChecked']
 assert meta['source']==SOURCE and meta['web']==WEB and meta['terrainSHA']==INPUTS[0][2] and len(assets)==70
 assert sha(compact(json.loads(game['manifest.json'])))==WEB and json.loads(game['build.json'])['observer']==OBS
 raw=old['base/'+INNER+'.zip']
 assert len(raw)==88349438 and sha(raw)==meta['innerSHA']=='7392383b14f97f596851025e10989291d3e9bab9e5b5e704ae6e58f4f658f04b'
 data=out/'inputs';kit=data/'kit';coach=data/'coach'
 select=lambda k:k.startswith(('candidate/','kit/ref/','kit/tools/','kit/inputs/','kit/node_modules/')) or k=='executables.json' or k.removeprefix('kit/webA/runner/web/')in assets
 with zipfile.ZipFile(io.BytesIO(raw))as z:
  seed=subset(z,INNER,5110,select)
 assert sha(seed['SHA256SUMS'])==meta['kit']=='32da9a8a3c165830942ed0890b7beaca89894ec4060f6914d32a7b5ef55176f1'
 assert sum(k.startswith('kit/node_modules/')for k in seed)==meta['dependencyCount']==3234
 executable=json.loads(seed['executables.json'])
 for k,v in seed.items():
  if k.startswith('candidate/'):put(data/k[10:],v)
  elif k.startswith('kit/webA/runner/web/'):
   part=k.removeprefix('kit/webA/runner/web/')
   assert sha(v)==assets[part]
   put(data/'public'/part,v)
  elif k.startswith('kit/'):put(data/k,v)
 for k in executable:(kit/'node_modules'/safe(k)).chmod(0o700)
 put(data/'SHA256SUMS',seed['SHA256SUMS']);put(data/'manifest.json',game['manifest.json'])
 (data/'node_modules').symlink_to(kit/'node_modules',target_is_directory=True)
 assert manifest(tree(data/'public'))==ART and h(kit/'tools/build128.py')==meta['builder']
 assert h(data/'flags.json')==meta['flags']and h(coach/'package-lock.json')==meta['packageLock']
 def expect(value,count):
  raw=tree(coach)
  assert len(raw)==count and digest(raw)==value
  pins=json.loads(raw['tools/m04-69.mjs'].split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])['files']
  assert len(pins)==(103 if count==877 else 102) and all(sha(raw[k])==v for k,v in pins.items())
 expect(BASE,876)
 for k in ('terrain.patch','land-pin.patch'):apply(coach,old[k])
 expect(LAND,876)
 flow=[('journal.patch',NOTES),('straight.patch',SOURCE)]
 for k,identity in flow:
  apply(coach,game[k]);expect(identity,877);apply(coach,game[k],again=True)
 for k in ['straight.patch','journal.patch']:apply(coach,game[k],reverse=True)
 expect(LAND,876)
 for k,identity in flow:apply(coach,game[k]);expect(identity,877)
 assert all(h(coach/k)==s for k,s in src['retained'].items())
 assert set(src['straight'])=={'src/cartography/m02-transfer-native-fixture.ts','tools/m04-69.mjs'}
 assert len(json.loads(game['wiring.json'])['menus'])==5
 return data
def separate(out,host):
 patch=(HERE/'a04-to-a06.patch').read_bytes()
 assert sha(patch)==PATCH and len(host)==12
 work=out/'android-kit'
 for k,v in host.items():put(work/k,v)
 apply(work,patch);new=tree(work);apply(work,patch,again=True)
 assert len(new)==12 and new.keys()==host.keys() and {k for k in host if new[k]==host[k]}=={'observer/android-port.mjs','project/app/src/main/res/drawable/star.xml'}
 apply(work,patch,reverse=True);assert tree(work)==host
 apply(work,patch);assert tree(work)==new
 game='project/'+JAVA+'Game.java'
 assert new[game]==host[game].replace(b'876.DryBank.P1.Trace.4',VER.encode())
 transfer='project/'+JAVA+'FrameTransfer.java'
 assert new[transfer]==host[transfer].replace(b'D876-A04',REC.encode()).replace(b'DryBank-876-P1-Terrain',LABEL.encode()).replace(LAND.encode(),SOURCE.encode())
 save(out/'rollback.json',dict(a04=digest(host),a06=digest(new),patch=PATCH,changed=sorted(k for k in host if host[k]!=new[k]),
     restored=True,duplicateRefused=True,previousOnly='inputs/a04/',noGuide=True,sourceSteps=[BASE,LAND,NOTES,SOURCE],backTo=LAND,
     portUnchanged=True,javaHostVersionOnly=True,transferIdentityOnly=True))
 return work
def android(out,job,a):
 d=out/'compilation';d.mkdir()
 build=a/'observer/build.py'
 run(out,sys.executable,'-B',build,job/'kit',job,d,'build')
 obs=d/'build/observed.json';assert h(obs)==OBS
 assert digest(tree(job/'coach'))==SOURCE
 web=tree(d/'build/web')|tree(job/'public')
 assert len(web)==101 and manifest(web)==load(d/'build/trace-build.json')['observed']!=WEB
 assert all(not k.lower().endswith(('.cmd','.exe','.mjs','.map','.apk','.aab','.key','.keystore','.ts','.tsx')) for k in web)
 css,=[k for k in web if k.endswith('.css')]
 entry,=[k for k in web if k.startswith('assets/index-')and k.endswith('.js')]
 assert sha(web[css])=='0782fd90af0540c52cea0f08b3309765547532dba2b5c204b80bdf10b810f514'
 assert entry.encode()in web['index.html']and css.encode()in web['index.html']
 js=b'\n'.join(v for k,v in web.items() if k.endswith('.js'))
 for s in [APP.removeprefix('art.')+'.m02-unified-yard.park.v1','windstars.drybank877.trace6.windstars.u01-g-copy-v2.wayfinding.1','.drybank877-trace6',REC,LABEL,SOURCE,'ws-frame-land','windstars.base.journal.','风写在松梢','一滴过双檐','月耳菌上的夜哨','云环逐隼','芦汀见鹿','targetStart','targetEnd','drawingBufferWidth','drawingBufferHeight','chromiumMajor']:
  assert s.encode()in js or json.dumps(s,ensure_ascii=True)[1:-1].encode()in js,s
 for s in ['D876-A0','drybank876.trace','drybank876-trace','windstars.mirror-perf.127k.','.mirror-perf-127k','CPUOnly','__snap=','__boot=','armLanding:','desktop-save.mjs','desktop-update.json','driving.mjs','ws-frame-receipt','__wsScenario','guide-mobile.patch','PENDING_MOUNTS']:
  assert s.encode()not in js,s
 assert js.count(b'windstars-frame-v1')==js.count(b'windstars-export-v1')==1
 host=tree(a/'project');assert len(host)==6
 cfg=host['app/build.gradle'].decode();xml=ET.fromstring(host['app/src/main/AndroidManifest.xml'])
 key='{http://schemas.android.com/apk/res/android}'
 for mark in ["applicationId '"+APP+"'","versionName '"+VER+"'",'versionCode 1','minSdk 26','targetSdk 35','compileSdk 35']:assert mark in cfg
 assert xml.get(key+'versionName')==VER and 'package'not in xml.attrib and not any(s.tag.startswith('uses-permission')for s in xml)
 app=xml.find('application')
 assert app.get(key+'allowBackup')=='false'and app.get(key+'usesCleartextTraffic')=='false'and app.get(key+'hardwareAccelerated')=='true'
 assert app.find('activity').get(key+'screenOrientation')=='sensorLandscape'and app.find('activity').get(key+'name')=='art.windstars.realm.Game'
 java=host[JAVA+'Game.java']
 for v in ['setAllowFileAccess(false)','setAllowContentAccess(false)','windstars-frame-v1','windstars-export-v1','Intent.ACTION_CREATE_DOCUMENT','application/json','"content".equals(uri.getScheme())','onPause()','onResume()','"paused"','"resumed"',VER]:assert v.encode()in java,v
 assert b'addJavascriptInterface' not in java
 proj=host|{ASSETS+k:v for k,v in web.items()}
 for k,v in proj.items():put(out/'AndroidProject'/k,v)
 assert len(proj)==107 and tree(out/'AndroidProject')==proj
 meta=dict(app=APP,version=VER,versionCode=1,build=LABEL,recorder=REC,source=SOURCE,sourceFiles=877,sourcePins=103,
  desktopReference=WEB,androidWeb=manifest(web),androidWebBytes=sum(map(len,web.values())),entry=entry,entrySHA=sha(web[entry]),css=sha(web[css]),art=ART,
  observer=OBS,projectFiles=107,webFiles=101,fixedAssets=70,projectTree=digest(proj),projectManifest=manifest(proj),reader=digest(tree(a/'reader')),
  settings=57,pinnedModules=3234,storageChecks=30,rejectedBeforeRead=6,reachable=29,packageBuilt=False,gradleRun=False,device='NOT RUN')
 save(out/'android.json',meta);save(out/'project-files.json',{k:sha(b)for k,b in proj.items()})
 print('A06 SOURCE ONLY',meta['source'],meta['androidWeb'],meta['projectTree'],flush=True)
 return meta
def main(paths):
 if len(paths)!=4:raise SystemExit('python3 -B build.py TERRAIN_ZIP JOURNAL_STRAIGHT_ZIP A04_A05_ZIP NEW_DIR')
 paths=[Path(os.path.abspath(p))for p in paths];out=paths.pop()
 assert platform.machine()=='x86_64' and platform.system()=='Linux' and subprocess.check_output(['node','-v']).strip()==b'v24.24.0'
 assert not out.exists() and out.resolve()==out and not out.is_symlink() and out.parent.is_dir() and not out.is_relative_to(HERE)
 assert shutil.disk_usage(out.parent).free>620*1024**2
 old,game,host=obtain(paths)
 out.mkdir()
 job=controls(out,old,game)
 print('877 game source recovered and reversed',SOURCE,flush=True)
 a=separate(out,host)
 print('A04 -> A06 -> A04 -> A06 verified',flush=True)
 result=android(out,job,a)
 if (HERE/'android.json').exists():
  for name in ('android.json','project-files.json','rollback.json'):
   assert (HERE/name).read_bytes()==(out/name).read_bytes(),name
  print('Pinned A06 and all 107 files matched',flush=True)
 for p,(_,_,expected,_)in zip(paths,INPUTS):assert h(p)==expected
if __name__=='__main__':main(sys.argv[1:])
