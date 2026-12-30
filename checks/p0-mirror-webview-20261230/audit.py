"""Read-only verifier of the signed delivery, local inputs and reachable loop markers."""
from pathlib import Path
import hashlib,sys,json,re,subprocess,zipfile
assert __debug__
mobile,prior,tools,dest=[Path(p).resolve() for p in sys.argv[1:5]]
repo=mobile/'coach'
here=Path(__file__).resolve().parent
def load(p):return json.loads(p.read_bytes())
def sha(data):return hashlib.sha256(data).hexdigest()
def blob(p):
 b=p.read_bytes()
 return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def command(*args):
 return subprocess.check_output(args,text=True,stderr=subprocess.STDOUT)
def ordered(text,*items):
 n=0
 for item in items:
  i=text.find(item,n)
  assert i>=0,item
  n=i+len(item)
def digest_tree():
 paths=sorted((p.relative_to(repo).as_posix(),p) for r in repo.iterdir() if r.name!='node_modules'for p in ([r]if r.is_file()else r.rglob('*'))if p.is_file())
 h=hashlib.sha256()
 for name,p in paths:
  assert not p.is_symlink()
  h.update(name.encode()+b'\0'+p.read_bytes()+b'\0')
 return [len(paths),h.hexdigest()]
pins={"signed.json":"5f6bda3afc6aeb8393743bca2fd3456753a0bd14","web.json":"dc3a18f818369e7c758521ca52cd34d8ca84cf72","mobile.patch":"851aaf33a46c65517a3a2f45c19cb912d39bd87c","readback.json":"cacb8c3110de94e032f9d87cd7491d8559e503a3","meter.json":"bbf5829da12610f14f03ba14ee484fb3aee8ce2f"}
assert all(blob(prior/f)==pin for f,pin in pins.items())
signed=load(prior/'signed.json');web=load(prior/'web.json');readback=load(prior/'readback.json')
apk=mobile/'verify-download'/signed['apk']
assert apk.read_bytes()==(mobile/'delivery'/signed['apk']).read_bytes()
assert apk.stat().st_size==signed['bytes']==readback['bytes']==16317323
assert sha(apk.read_bytes())==signed['sha256']==readback['sha256']=='6a990be8405edff03d64217997953863407b9178d3220b8c54fb6941e0e1f723'
sig=command(tools/'apksigner','verify','--verbose','--print-certs',apk)
assert all(line in sig for line in signed['signature'])
command(tools/'zipalign','-c','4',apk)
manifest=command(tools/'aapt','dump','xmltree',apk,'AndroidManifest.xml')
assert all(f in manifest for f in signed['flags'])
assert 'android:glEsVersion(0x01010281)=(type 0x11)0x30000' in manifest
assert manifest.count('android:hardwareAccelerated')==1 and 'android:hardwareAccelerated' not in manifest.split('E: activity')[-1]
assert 'uses-permission' not in manifest and 'android:debuggable'not in manifest
dex=command(tools/'dexdump','-d',apk)
calls=re.findall(r'Landroid/webkit/(WebView|WebSettings);\.(\w+):',dex)
webcalls={k:sorted(n for c,n in calls if c==k)for k in ['WebView','WebSettings']}
assert webcalls['WebSettings']==['setAllowContentAccess','setAllowFileAccess','setCacheMode','setDomStorageEnabled','setJavaScriptEnabled']
for k in ('loadUrl','onResume','onPause','pauseTimers','resumeTimers','destroy'):assert webcalls['WebView'].count(k)==1
ordered(dex,"name          : 'onPause'",'WebView;.onPause:', 'WebView;.pauseTimers:')
ordered(dex,"name          : 'onResume'",'WebView;.resumeTimers:', 'WebView;.onResume:')
assert 'https://appassets.androidplatform.net/index.html'in dex
negative=['setLayerType','setFrameRate','setFrameRateCategory','setRequestedFrameRate','setPreferredDisplayModeId','preferredRefreshRate','setRendererPriorityPolicy','setRenderPriority','setOffscreenPreRaster','setWebContentsDebuggingEnabled','setWillNotDraw','postDelayed','Choreographer','Thread;.sleep','evaluateJavascript','onDraw','onTouchEvent','dispatchTouchEvent','setOnTouchListener']
assert not [k for k in negative if k in dex]
java=(mobile/'android/Game.java').read_text()
assert sha(java.encode())=='8dda3b71f9f9fa061600bbae986a1ee4be236a9cd0a14e0040ee337ccc3038ac'
assert sha((mobile/'android/AndroidManifest.xml').read_bytes())=='4c69fd0363491af740f5812cc40c8d34779faf14d0a8e97277e6d236a36b5719'
ordered(java,'FLAG_KEEP_SCREEN_ON','new WebView(this)','setJavaScriptEnabled(true)','setDomStorageEnabled(true)','setAllowFileAccess(false)','setAllowContentAccess(false)','LOAD_NO_CACHE','shouldInterceptRequest','"Cache-Control","no-store"','game.loadUrl(ROOT+"index.html")')
assert all(k not in java for k in negative)
assert sha((mobile/'web1/manifest.json').read_bytes())=='db820a4b9d664034641624fb3363d3fca04160c3b9b722d4a0f37273e2a20c45'
assets=load(mobile/'web1/manifest.json')
with zipfile.ZipFile(apk)as z:
 assert z.testzip()is None and len(z.namelist())==len(set(z.namelist()))
 assert set(z.namelist())=={'assets/'+a['name']for a in assets}.union(signed['apkExtras'])
 assert sha(z.read('classes.dex'))==signed['dex']
 assert len(assets)==101
 for item in assets:
  data=z.read('assets/'+item['name'])
  assert sha(data)==item['sha256'] and len(data)==item['bytes']
  assert data==(mobile/'web1/runner/web'/item['name']).read_bytes()
 html=z.read('assets/index.html').decode()
 module,=re.findall(r'<script type="module" crossorigin src="\./(assets/[^"]+)"',html)
 assert 'width=device-width,initial-scale=1,user-scalable=no,viewport-fit=cover'in html and '<canvas id="world"'in html
 scripts={a['name']:z.read('assets/'+a['name']).decode()for a in assets if a['name'].endswith('.js')}
s=scripts[module]
assert module=='assets/index-hryKSARD.js'and sha(s.encode())=='3aa59758a681cef326f221303f15fd593bfdae4479bb9944243299fed61c00b5'
three,=[v for k,v in scripts.items()if k.startswith('assets/three-')]
assert sha(three.encode())=='95998ba931b5eeeb8eb393d47f3ed414cd408f21d78d30cf77d6551aaeeb94aa'
assert 'powerPreference:h="default"'in three and 'const L="webgl2"'in three and 'Error creating WebGL context' in three
assert 'powerPreference:'not in s and 'setAnimationLoop('not in s and 'requestVideoFrameCallback'not in s
assert 'touch-action:none'in next((mobile/'web1/runner/web/assets').glob('index-*.css')).read_text()
assert sha((mobile/'web1/observed.json').read_bytes())=='2fd47e4c1c44ae7b571284a1d06189bfdba6d1ecc42419a2924857138be6fb01'
flags=load(mobile/'web1/observed.json')['effective']
assert len(flags)==57
required=['VITE_WS_PRIVATE_'+k for k in ['FULL_PERF','P0_BENCH55','C03_OBSERVER','RENDER_OWNER_AUDIT','P0_WARM59','P0_SEALED_CELLS','P0_TERRAIN59']]
assert all(flags[k]=='1'for k in required)
assert digest_tree()==[web['sourceFiles'],web['source']]==[861,'5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49']
build=(repo/'tools/m04-69.mjs').read_text()
proof=json.loads(build.split('const proof=')[1].split('\nfunction attachRidge')[0])
assert len(proof['files'])==87 and all(sha((repo/k).read_bytes())==v for k,v in proof['files'].items())
assert 'if(m04tour.active())m04tour.observe(camera,dt,'in build and 'meadow04.update(camera,quality,underground)'in build
receipt=subprocess.check_output(['node','play.mjs','--verify'],cwd=mobile/'web1/runner',text=True).strip()
assert receipt=='OK 101 9c8b28240bb5d6fd607b879f7bce1aa63c57dcf2f8ad8165c42999d607e255ff'
source={k:sha((repo/k).read_bytes())for k in ['src/main.ts','src/physics.ts','src/cartography/m02-full-world-perf.local.ts','src/world/p0-trace55.ts','src/world/sealed-cells.ts','src/world/p0-dock55.ts','src/cartography/m02-render-owner-audit.local.ts','src/world/p0-warm59.ts','src/render.ts','src/core/files.ts','src/core/save.ts','tools/m04-69.mjs','node_modules/three/src/renderers/WebGLRenderer.js']}
assert source['src/cartography/m02-full-world-perf.local.ts']=='2dac4a856a44f67cb4cdaa7e7e5064cc85ff709351bd11e50a961fb112f0122e'
assert source['src/world/p0-trace55.ts']=='e3bda003b34bc2b8ded75e3198609bd3105a63b0c25d939a5a2ad96d29cd19c9'
assert source['node_modules/three/src/renderers/WebGLRenderer.js']=='35cea4871231c3fddc3517dcd03fc876bdb8f9e73f1a77042b35e3de0498c4cd'
assert 'export const step = 1 / 60;'in (repo/'src/physics.ts').read_text()
assert 'quality: -1,'in (repo/'src/core/save.ts').read_text()
assert 'frames>=90'in (repo/'src/world/p0-warm59.ts').read_text()
assert 'r.copyFramebufferToTexture(this.copy)'in (repo/'src/render.ts').read_text()
assert s.count('requestAnimationFrame(')==s.count('requestAnimationFrame(h3)')==3
assert s.count('setTimeout(')==3 and 'setInterval('not in s
assert not any('setInterval('in value for value in scripts.values())
ordered(s,'const m1=1/60','function fc(n,l,t)','__p0Frames55','512&&s.shift()', 'function pc(n,l,t)','windstars.full-world-perf.v2','const W=fc(n,_,()=>!!C)','if(!k&&!W)return','cameraMoves:b-z','W?.end(E),!k','const u3=n8.features')
ordered(s,'new Ui({canvas:i,antialias:!matchMedia("(pointer:coarse)").matches,preserveDrawingBuffer:!0})','quality<0?2:Math.min(3,e.quality)','setPixelRatio(Math.min(devicePixelRatio,[.86,1.25,1.8,2.2][h]','w=pc(k.world,a','installRenderOwnerAudit','"adaptive"&&e.quality<0?!1','ll.pause(),document.hidden&&Q(),s8(),a8=0,bt=performance.now()','i.onpointermove=','E2.onpointermove=','function ki(V)','w.reset(),requestAnimationFrame(h3);return','cl((V-bt)/1e3,0,.1)','w.begin(V)','w.simBegin()','w.fixed(),bi(m1),a8-=m1','w.simEnd()','w.renderBegin()','x.reflect(a,s,','a.render(d,s)','ll.active()&&ll.observe','h>=2&&L.apply','w.end(V)','Lu>900&&zu>=6','requestAnimationFrame(h3)','armSealedCells','requestAnimationFrame(h3)')
counts={k:sum(v.count(k)for v in scripts.values())for k in ['__p0Frames55','__p0Dock55','__p0SealedRead','requestRenderOwnerAudit','c03ReadOnly','requestAnimationFrame(','setInterval(']}
assert counts['__p0Frames55']==counts['requestRenderOwnerAudit']==counts['c03ReadOnly']==1
meter=s[s.index('function fc(n,l,t)'):s.index('const u3=n8.features')]
assert sha(meter.encode())=='bb3601ff6908665cadee8cc8402ad76a1b7f52f870e96d955ee132cc075ff0eb'
report=dict(sourceRevision='437291b92faa19561ae6b32c5e95fe442f11acd1',deliveryRevision='b1a71eb3829d8d108a887ed167ce4623c5388de8',blobs=pins,apkBytes=signed['bytes'],apkSHA256=signed['sha256'],dexSHA256=signed['dex'],v2=True,v3=True,zipalign4=True,crc=True,assetDigests=len(assets),nativeLibraries=0,launcher=receipt,android=dict(minSDK=26,target=35,declaredES=3,hardwareAccelerated=True,activityOverride=False,methodCalls=webcalls,absentDEXNames=negative),tree=web['source'],sourceFiles=861,pins=87,effectiveFlagCount=len(flags),flagsOn=required,files=source,entry=module,entrySHA256=sha(s.encode()),meterSliceSHA256=sha(meter.encode()),threeSHA256=sha(three.encode()),tokens=counts,mainRafSites=3,mainTimeoutSites=3,defaultPreference=True,webgl2Request=True,hardwareStatus='unknown',deviceRun=False)
(dest/'delivery.json').write_text(json.dumps(report,indent=2)+'\n')
print('Signed delivery, 101 assets, DEX, 861 files, 87 pins and main-loop markers matched.')
