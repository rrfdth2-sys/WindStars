"""Private review APK only. No release credentials, network tools or player data."""
import hashlib,json,os,secrets,subprocess,sys,tempfile,zipfile,shutil
from pathlib import Path
from prepare import check,digest,inventory,sha
assert __debug__
os.umask(0o077)
APP='art.windstars.mirror127k.perf1'
VERSION='127K.Mirror.Perf.1'
NAME='WindStars-127K-Mirror-Perf-1.apk'
def read(p):return json.loads(p.read_bytes())
def run(*args,env=None):
 return subprocess.check_output(args,text=True,env=env)
def package(sdk,bt,jar,work,public,oldWeb,dest):
 host=work/'android';web=work/'web1/runner/web'
 assert not dest.exists()
 assert shutil.disk_usage(work).free>650*1024**2
 proof=read(work/'web1/proof.json');baseline=read(work/'applied.json')
 assert baseline['mobile']==proof['source']==digest(check(work/'coach'))
 assert baseline['androidOut']==digest(inventory(host))
 assert proof['effective']==57 and not proof['flagsAdded']and proof['pins']==87 and proof['typecheck']
 assert proof['storage']==30 and proof['rejected']==6 and proof['verified'][-1]=='OK 101 '+proof['manifest']
 assert sha((work/'flags.json').read_bytes())=='c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1'
 def manifest(xs):
  entries=[dict(name=k,bytes=len(v),sha256=sha(v))for k,v in sorted(xs.items())]
  return sha(json.dumps(entries,ensure_ascii=False,separators=(',',':')).encode())
 files=inventory(web);art=inventory(public);old=inventory(oldWeb)
 assert len(files)==len(old)==101 and len(art)==70
 assert art.items()<=old.items() and art.items()<=files.items()
 assert manifest(files)==proof['manifest']
 assert manifest(old)=='41bd43c07a33c6ba583bd92fac18774ae8a87337bee21f25aa0d3a4fef0cdd16',manifest(old)
 dest.mkdir();apk=dest/NAME
 with tempfile.TemporaryDirectory(prefix='private-build-',dir=work)as td:
  tmp=Path(td);cls=tmp/'classes';cls.mkdir()
  run('java','-jar',sdk/'ecj.jar','-8','-bootclasspath',jar,'-d',cls,host/'Game.java')
  run(bt/'d8','--lib',jar,'--min-api','26','--output',tmp,*sorted((cls/'art/windstars/realm').glob('*.class')))
  run(bt/'aapt2','compile','--dir',host/'res','-o',tmp/'res.zip')
  run(bt/'aapt2','link','-I',jar,'--manifest',host/'AndroidManifest.xml','-A',web,'-o',tmp/'app.apk',tmp/'res.zip')
  with zipfile.ZipFile(tmp/'app.apk','a')as z:z.write(tmp/'classes.dex','classes.dex',compress_type=zipfile.ZIP_DEFLATED)
  run(bt/'zipalign','-f','4',tmp/'app.apk',tmp/'aligned.apk')
  # Disposable certificate is never returned, stored in an artifact or uploaded.
  secret=dict(os.environ,WS_STORE_PASS=secrets.token_hex(24))
  run('keytool','-genkeypair','-alias','mirrorperf','-keyalg','RSA','-keysize','3072','-validity','3650','-storetype','PKCS12','-keystore',tmp/'trial.p12','-dname','CN=WindStars-Mirror-Perf-Review','-storepass:env','WS_STORE_PASS','-noprompt',env=secret)
  run(bt/'apksigner','sign','--ks',tmp/'trial.p12','--ks-key-alias','mirrorperf','--ks-pass','env:WS_STORE_PASS','--v4-signing-enabled','false','--out',apk,tmp/'aligned.apk',env=secret)
  del secret
 verify(bt,apk,work,files,art,old)
def verify(bt,apk,work,files,art,old):
 sig=run(bt/'apksigner','verify','--verbose','--print-certs',apk)
 run(bt/'zipalign','-c','4',apk)
 badge=run(bt/'aapt','dump','badging',apk)
 perms=run(bt/'aapt','dump','permissions',apk)
 xml=run(bt/'aapt','dump','xmltree',apk,'AndroidManifest.xml')
 assert 'Verified using v2 scheme (APK Signature Scheme v2): true' in sig and 'Number of signers: 1'in sig
 assert 'CN=WindStars-Mirror-Perf-Review'in sig
 for s in ["package: name='"+APP+"'","versionName='"+VERSION+"'","versionCode='1'","sdkVersion:'26'","targetSdkVersion:'35'","application-label:'风与群星 · 全图测帧'","launchable-activity: name='art.windstars.realm.Game'","uses-gl-es: '0x30000'"]:
  assert s in badge,(s,badge[:900])
 assert 'uses-permission'not in perms and 'android:debuggable' not in xml
 for key in ['allowBackup','usesCleartextTraffic']:assert any('android:'+key+'('in line and line.endswith('0x0')for line in xml.splitlines()),key
 with zipfile.ZipFile(apk) as z:
  names=z.namelist();assert len(names)==len(set(names))and z.testzip()is None
  assets={k[7:]:z.read(k) for k in names if k.startswith('assets/')}
  assert assets==files,sorted(assets.keys()^files.keys())
  extras=sorted(k for k in names if not k.startswith('assets/'))
  assert all(k in ['AndroidManifest.xml','classes.dex','res/drawable/star.xml','resources.arsc','META-INF/MANIFEST.MF','META-INF/MIRRORPE.SF','META-INF/MIRRORPE.RSA','META-INF/MIRRORPERF.SF','META-INF/MIRRORPERF.RSA'] for k in extras),extras
  dex=z.read('classes.dex')
  for marker in [b'perf:',b'windstars.full-world-perf.v2',b'android.intent.action.CREATE_DOCUMENT',b'https://appassets.androidplatform.net/',b'windstars-export-v1',b'Lart/windstars/realm/Game;']:assert marker in dex
  js=b''.join(x for k,x in assets.items()if k.endswith('.js'))
  for item in ['windstars.mirror-perf.127k.','ws-land','ws-perf-export','windstars.full-world-perf.v2','自由传送','请先停靠','附近没有本层可站立的干地']:assert item.encode()in js,item
 summary=dict(apk=NAME,bytes=apk.stat().st_size,sha256=sha(apk.read_bytes()),containsNativeLibraries=False,metadata=[line for line in badge.splitlines()if line.strip().startswith(('package:','sdkVersion:','targetSdkVersion:','application-label:','launchable-activity:','uses-gl-es:','native-code:'))],flags=[line.strip()for line in xml.splitlines()if any(f'android:{key}('in line for key in ['screenOrientation','allowBackup','usesCleartextTraffic','hardwareAccelerated'])],permissions=[],backup=False,debuggable=False,zipalign4=True,apkExtras=extras,signature=[l for l in sig.splitlines()if l.startswith(('Verif','Number of signers','Signer #1 certificate DN','Signer #1 certificate SHA-256','Signer #1 key size'))],zipCrc=True,assetsExact=len(assets),artExact=len(art),unchangedFromMirrorK=sum(old.get(k)==v for k,v in files.items()),dex=sha(dex),hostMessageStaticCheck=True,androidRun='NOT RUN')
 (work/'signed.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n');print(json.dumps(summary,ensure_ascii=False))
if __name__=='__main__':package(*map(lambda v:Path(v).resolve(),sys.argv[1:]))
