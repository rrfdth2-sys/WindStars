"""Compile Android Java sources to class files only. No resource packaging or Android device action."""
from pathlib import Path
import hashlib,json,sys,os,subprocess,xml.etree.ElementTree as ET
from prepare import digest,snap,sha
assert __debug__
os.umask(0o077)
root,platform,ecj,dest=map(Path,sys.argv[1:])
host=root/'android'
files=snap(host)
assert digest(files)==json.loads((root/'restore.json').read_bytes())['candidate']
manifest=ET.fromstring(files['AndroidManifest.xml'])
a='{http://schemas.android.com/apk/res/android}'
pkg=manifest.attrib['package']
assert pkg=='art.windstars.cloudbrook876.trace1' and manifest.get(a+'versionName')=='876.CloudBrook.Trace.1' and manifest.get(a+'versionCode')=='1'
assert not any(x.tag.startswith('uses-permission')for x in manifest)
assert manifest.find('uses-sdk').attrib=={a+'minSdkVersion':'26',a+'targetSdkVersion':'35'}
app=manifest.find('application')
assert app.get(a+'allowBackup')=='false' and app.get(a+'usesCleartextTraffic')=='false' and app.get(a+'hardwareAccelerated')=='true'
assert app.find('activity').get(a+'name')=='art.windstars.realm.Game'
text=files['Game.java'].decode()
for x in ('setAllowFileAccess(false)','setAllowContentAccess(false)','"content".equals(uri.getScheme())','"windstars-export-v1"','"windstars-frame-v1"','876.CloudBrook.Trace.1','onPause()','onResume()','"paused"','"resumed"', 'Intent.ACTION_CREATE_DOCUMENT'):
 assert x in text,x
assert 'addJavascriptInterface' not in text
assert sha(platform.read_bytes())=='4566663c3876e022b4fa4ced8c8697c4ab1688267f090114fd92d027b32e619b'
assert sha(ecj.read_bytes())=='01f5a92ac19bb2b3bf85e295a68f2c73c264369109158b566ce9b490af982948'
dest.mkdir()
subprocess.run(['java','-Xmx160m','-jar',ecj,'-1.8','-proc:none','-encoding','UTF-8','-bootclasspath',platform,'-d',dest,host/'Game.java',host/'FrameTransfer.java'],check=True)
tree=snap(dest);assert len(tree)>=4 and all(k.endswith('.class')for k in tree)
print(json.dumps(dict(host=digest(files),package=pkg,min=26,target=35,version='876.CloudBrook.Trace.1',versionCode=1,source='1.8',permissions=[],compiler=sha(ecj.read_bytes()),platform=sha(platform.read_bytes()),classes=len(tree),bytecode=digest(tree),apk=False),indent=1))
