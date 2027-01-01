"""Byte comparison of two independent offline builds vs exact Silver Return and prior A06. No profile access."""
import sys,json,hashlib,subprocess
from pathlib import Path
if not __debug__:raise SystemExit('checks required')
one,two,old,source,player=map(lambda x:Path(x).resolve(),sys.argv[1:])
here=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def h(p):return sha(p.read_bytes())
def doc(p):return json.loads(p.read_bytes())
def obj(n):return doc(here/(n+'.json'))
def inventory(root,src=False):
 files={p.relative_to(root).as_posix():p for p in root.rglob('*')if p.is_file()and not(src and 'node_modules'in p.relative_to(root).parts)}
 assert all(not p.is_symlink()for p in files.values())
 return dict(sorted(files.items()))
def digest(files):
 q=hashlib.sha256()
 for k,p in files.items():q.update(k.encode()+b'\0'+p.read_bytes()+b'\0')
 return q.hexdigest()
def body(files):return {k:h(p)for k,p in files.items()}
def catalog(files):return [dict(name=k,bytes=p.stat().st_size,sha256=h(p))for k,p in files.items()]
def manifest(files):return sha(json.dumps(catalog(files),separators=(',',':'),ensure_ascii=False).encode())
def total(files):return sum(p.stat().st_size for p in files.values())
m=obj('android');d=obj('lineage');original=doc(old/'android.json')
assert h(old/'android.json')=='9a6b028a0930df01300f22252cd25b4c740643e2624bc36801c0d5f3b8747d77'
assert m['source']==d['source']=='5cb5bdcd19431db0ccfe3d9c0e7ce5f7bf16382f828192f9c4afca26a22bb219'
assert m['desktopReference']==d['desktop']=='781bdc8e9b83e1d8d3b1b0cc7d8eeadac86451729c1a91cbcfea27db0089ac62'
for k in ('android.json','lineage.json','project-files.json'):
 assert h(here/k)==h(one/k)==h(two/k)
assert m['app']==original['app']==d['applicationId']=='art.windstars.drybank877.trace6'
assert not d['namespaceChanged']and d['reverseSource']and d['reverseHost'] and d['duplicateRejected']
pairs={}
for group,count in [('inputs/coach',878),('inputs/public',70),('android-kit',12),('AndroidProject',107),('android-kit/reader',2)]:
 a=inventory(one/group);b=inventory(two/group)
 assert len(a)==count and a.keys()==b.keys()
 assert all(not p.samefile(b[k]) and p.read_bytes()==b[k].read_bytes()for k,p in a.items())
 pairs[group]=dict(files=count,bytes=total(a),tree=digest(a),manifest=manifest(a),independentInodes=True)
assert pairs['AndroidProject']['tree']==m['projectTree']and pairs['AndroidProject']['manifest']==m['projectManifest']
assert pairs['android-kit']['tree']==d['kit'] and pairs['android-kit/reader']['tree']==m['reader']
assert pairs['inputs/coach']['tree']==m['source']==digest(inventory(source,True))
assert body(inventory(source,True))==body(inventory(one/'inputs/coach'))
proj=inventory(one/'AndroidProject')
assert body(proj)==obj('project-files')
assert len(inventory(player))==123 and h(player/'SHA256SUMS')=='931e00725e1cc4ab4a29d461f92ef773c6289e89f02e0192279ab5645e73b877'
for row in (player/'SHA256SUMS').read_text().splitlines():
 v,k=row.split('  ',1);assert h(player/k)==v
desk=inventory(player/'web')
assert catalog(desk)==obj('silver-web') and manifest(desk)==m['desktopReference']
asset='AndroidProject/app/src/main/assets'
new=inventory(one/asset);prior=inventory(old/asset)
assert len(new)==len(prior)==len(desk)==101 and manifest(new)==m['androidWeb'] and manifest(prior)==original['androidWeb']
fixed=inventory(one/'inputs/public')
assert manifest(fixed)==original['art']==m['art']==pairs['inputs/public']['manifest']
assert len(fixed)==70 and total(fixed)==22782773
assert all(p.read_bytes()==prior[k].read_bytes()==new[k].read_bytes()==desk[k].read_bytes()for k,p in fixed.items())
oldjs=prior[original['entry']].read_text();js=new[m['entry']].read_text()
assert h(new[m['entry']])==m['entrySHA']and m['entry'] in new['index.html'].read_text()
css,=[k for k in desk if k.endswith('.css')];assert h(new[css])==h(prior[css])==h(desk[css])==m['css']
ports=['windstars-frame-v1','windstars-export-v1']
slots=['wind-stars-v1','windstars.save.2','windstars.backup.import','windstars.backup.pre2','windstars.u01-g-m02-unified-copy-v2.','windstars.drybank877.trace6.','windstars.drybank877.trace6.windstars.u01-g-copy-v2.wayfinding.1','.drybank877-trace6']
for t in [js,oldjs]:
 assert all(t.count('"'+v+'"')==1 for v in ports+slots)
 assert all(mark in t for mark in ('prefs:{quality:-1,','u.quality<0?2:Math.min(3,u.quality),c=1','"adaptive"&&u.quality<0?!1:u[V]','Math.min(devicePixelRatio,[.86,1.25,1.8,2.2]','drawingBufferWidth','drawingBufferHeight','l.status===204','GPU 计时关','support.chromiumMajor','support.targetStart','support.targetEnd'))
 assert not any(s in t for s in ['windstars.mirror-perf.127k.','desktop-save.mjs','ws-frame-receipt'])
core=inventory(one/'inputs/coach/src/core')
assert len(core)==9 and all((old/'inputs/coach/src/core'/k).read_bytes()==p.read_bytes() for k,p in core.items())
app=proj['app/src/main/java/art/windstars/realm/Game.java'].read_text()
assert all(mark in app for mark in ['game.loadUrl(ROOT+"index.html")','ROOT="https://appassets.androidplatform.net/"','connectExport(view);connectFrame(view);','Intent.ACTION_OPEN_DOCUMENT','Intent.ACTION_CREATE_DOCUMENT','path.equals("/__windstars_installed_build.json")','setAllowContentAccess(false)','setAllowFileAccess(false)']+ports)
assert all(no not in app for no in ['204,','X-WindStars-Save','addJavascriptInterface'])
assert not any(k.lower().endswith(('.exe','.cmd','.mjs','.apk','.keystore','.aab','.jks'))for k in proj)
obs=one/'compilation/build/observed.json'
assert h(obs)==h(two/'compilation/build/observed.json')==m['observer']==obj('trace-build')['proof']
st=doc(obs);assert st['storageTests']==30 and st['rejectedBeforeRead']==6 and st['reachable']==st['chunks']==29 and len(st['effective'])==57
assert len(st['flags'])==40 and m['pinnedModules']==3234
assert h(one/'android-kit/observer/android-port.mjs')==h(old/'android-kit/observer/android-port.mjs')
assert h(one/'android-kit/observer/overlay.mjs')==h(old/'android-kit/observer/overlay.mjs')
assert h(one/'android-kit/reader/check-report.mjs')in(one/'android-kit/reader/read-trace.mjs').read_text()
route=['换乘银岭客车','走上银岭站台','沿站台走向外坡','向东下坡，勿穿轨','已到松岭南站 · 请留在站台内']
assert all(label in js and label in desk['assets/index-CHFaaDOy.js'].read_text()for label in route)
assert all(label not in oldjs for label in route[:4])
print(json.dumps(dict(game=m['source'],desktop=m['desktopReference'],referenceCount=len(desk),desktopWebBytes=total(desk),androidWeb=manifest(new),androidWebBytes=total(new),
 comparisons=pairs,artEqualInAllThree=len(fixed),css=m['css'],character=h(fixed['liora.glb']),sameSaveCore=body(core),slots=slots,ports=ports,
 app=m['app'],appIdSame=True,versionCode=m['versionCode'],passiveObserver=h(obs),flags=len(st['flags']),effective=len(st['effective']),storageTests=st['storageTests'],
 rejectedBeforeRead=st['rejectedBeforeRead'],routeEntryMarkers=route,sourceMatch=True,desktopBridge=False,defaultHigh=True,defaultDynamic=False,
 newInstalled=False,hardware='NOT RUN',gradle=False,apk=False),indent=1,ensure_ascii=False))
