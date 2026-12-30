"""Only inspect the existing container and launcher. No build, package extraction or game launch."""
from pathlib import Path
import sys,json,hashlib,subprocess,zipfile,os
assert __debug__
os.umask(0o077)
mobile,source,prior,work=map(lambda x:Path(x).resolve(),sys.argv[1:])
assert not (work/'audit.json').exists() and mobile not in work.parents
work.mkdir(parents=True,exist_ok=True)
def pin(f,h):
 b=f.read_bytes();assert hashlib.sha256(b).hexdigest()==h,f.name
 return b
java=pin(mobile/'android/Game.java','8dda3b71f9f9fa061600bbae986a1ee4be236a9cd0a14e0040ee337ccc3038ac').decode()
manifest=pin(mobile/'android/AndroidManifest.xml','4c69fd0363491af740f5812cc40c8d34779faf14d0a8e97277e6d236a36b5719').decode()
assert all(s in java for s in ['https://appassets.androidplatform.net/','getAssets().open(path.substring(1))',
 'file.endsWith(".js")','application/javascript','return "application/octet-stream";','404,"Missing"',
 's.setAllowFileAccess(false)','s.setAllowContentAccess(false)','s.setJavaScriptEnabled(true)',
 'Collections.singletonMap("Cache-Control","no-store")','startsWith(ROOT)'])
assert 'usesCleartextTraffic="false"'in manifest
runner=mobile/'web1/runner'
play=pin(runner/'play.mjs','3aa44ab34fba8fc0d44f95d50dcc6ea535e4b50d3ebc7bfa0a2ce26279bd428a').decode()
page=pin(runner/'web/index.html','2915a4b4ddf1c496f92d95d2119fc829c8cfe9168db820ee02131942d7a84362').decode()
assert all(s in play for s in ['web.length,101','hash(JSON.stringify(web)),expected',"serviceWorkers:'block',offline:true",
 'byPath.get(decodeURIComponent(url.pathname))','if(!f){fail(','return route.abort()',"'application/octet-stream'"])
paths=['v01f/grass-roots/window.wsrc','v01f/grass-roots/check.js']
res=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {entry,validate,expected}from'./play.mjs'
const files=validate(),byPath=new Map(files.map(f=>['/'+f.name,f]))
console.log(JSON.stringify({count:files.length,expected,origin:new URL(entry).origin,paths:process.argv.slice(1).map(x=>byPath.has(new URL(x,entry).pathname))}))
""",*paths],cwd=runner))
assert res['count']==101 and res['paths']==[False,False]
apk=next((mobile/'delivery').glob('*.apk'))
ah='6a990be8405edff03d64217997953863407b9178d3220b8c54fb6941e0e1f723'
pin(apk,ah)
with zipfile.ZipFile(apk)as z:
 assets={f.filename[7:]for f in z.infolist()if f.filename.startswith('assets/')}
 assert not set(paths)&assets and len(assets)==101
record=json.loads(pin(source/'window.json','ee9d39a8d747f30ed6cb6d70e72d847551ef7ee2c81bc7ea4884518e69d3cad7'))
sample=prior/'area/window.wsrc'
assert sample.is_file()and not sample.is_symlink()and len(pin(sample,record['pin']))==record['bytes']==698880
pin(source/'window.ts','567d0ca8e1019834f2cd4fc48fb8c1299047ec4a327de2d0585e2a0b3158de36')
pin(source/'io.mjs','a1339f857a4669cf07d9c39314eef688b83c2105c65379ac5eed8de6cf95a57c')
pin(source/'pauses.csv','6ad797246bc59dda7d61b807c618061291fcc27cdc8328c708ed4a617eca712c')
pin(source/'observed.json','b72a7d8fdb7ab9baf5e64fb545157be1dcbd851fc0e76b4ec6e73f7ca831b0f6')
result=dict(base='437291b92faa19561ae6b32c5e95fe442f11acd1',candidate='fe7479456a8e97e961947caf752cf60c0a7a95b7',
 paths=paths,apk=dict(digest=ah,assets=len(assets),present=[x in assets for x in paths],missing=404,
  js='application/javascript',binary='application/octet-stream',noStore=True,cleartext=False,fileAccess=False,contentAccess=False),
 desktop={**res,'unknown':'abort','blockServiceWorkers':True,'offline':True,'cspInHtml':'content-security-policy'in page.lower()},
 entry='UNAVAILABLE_MISSING_INVENTORY',androidWorker='NOT RUN',webView='NOT RUN',apkEntryCompression='ABSENT',
 bytes=record['bytes'],sha=record['pin'],n=len(record['cells']),roots=sum(v['groups']for v in record['cells']),
 released=False,production='OFF',modifiedAssets=0,gameStarts=0)
(work/'audit.json').write_text(json.dumps(result,indent=2)+'\n')
print('Unchanged 101+101. Both dedicated probe paths absent. Original loader, same-origin only. WSRC',result['bytes'],result['roots'])
