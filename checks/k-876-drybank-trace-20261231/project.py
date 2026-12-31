"""Emit Android source plus Web assets only. No Gradle, toolchain download or package operations.
python3 -B project.py STAGED_INPUTS EMPTY_NEW_PROJECT
python3 -B project.py --verify NEW_PROJECT
"""
from rebase import *
from xml.etree import ElementTree as ET
APP='app/src/main/'
FILES=APP+'assets/'
NS='art.windstars.realm'
JAVA=APP+'java/'+NS.replace('.','/')+'/'
SETUP=b"""pluginManagement {
    repositories { google(); mavenCentral(); gradlePluginPortal() }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories { google(); mavenCentral() }
}
rootProject.name = 'WindStarsDryBankTrace'
include ':app'
"""
MODULE=("""plugins {
    id 'com.android.application' version '8.7.3'
}
android {
    namespace '%s'
    compileSdk 35
    defaultConfig {
        applicationId '%s'
        minSdk 26
        targetSdk 35
        versionCode 1
        versionName '%s'
    }
    compileOptions {
        sourceCompatibility JavaVersion.VERSION_1_8
        targetCompatibility JavaVersion.VERSION_1_8
    }
    buildTypes {
        release {
            minifyEnabled false
            shrinkResources false
        }
    }
}
"""%(NS,ID,BUILD)).encode()
GRADLE={'settings.gradle':SETUP,'app/build.gradle':MODULE}
def path(k):
 return (JAVA if k.endswith('.java') else APP)+k
def check_android(host):
 src=read(here/'source.json')['rebase']
 assert hashes(host)==src['hostFiles'] and dig(host)==src['newHost'] and len(host)==4
 xml=ET.fromstring(host['AndroidManifest.xml'])
 k='{http://schemas.android.com/apk/res/android}'
 assert xml.tag=='manifest' and xml.attrib['package']==ID and xml.attrib[k+'versionName']==BUILD and xml.attrib[k+'versionCode']=='1'
 assert len(xml.findall('uses-sdk'))==1 and not any(child.tag.startswith('uses-permission') for child in xml)
 sdk=xml.find('uses-sdk')
 assert sdk.attrib[k+'minSdkVersion']=='26' and sdk.attrib[k+'targetSdkVersion']=='35'
 assert xml.find('uses-feature').attrib[k+'glEsVersion']=='0x00030000'
 app=xml.find('application')
 assert app.attrib[k+'allowBackup']==app.attrib[k+'usesCleartextTraffic']=='false'
 assert app.attrib[k+'hardwareAccelerated']=='true' and app.attrib[k+'icon']=='@drawable/star'
 assert len(app.findall('activity'))==1
 act=app.find('activity')
 assert act.attrib[k+'name']==NS+'.Game' and act.attrib[k+'exported']=='true'
 assert act.attrib[k+'screenOrientation']=='sensorLandscape'
 assert act.find('intent-filter/action').attrib[k+'name']=='android.intent.action.MAIN'
 assert act.find('intent-filter/category').attrib[k+'name']=='android.intent.category.LAUNCHER'
 assert ET.fromstring(host['res/drawable/star.xml']).tag=='vector'
 for c in ('Game','FrameTransfer'):
  assert host[c+'.java'].startswith(('package '+NS+';').encode())
 assert b'game.loadUrl(ROOT+"index.html")'in host['Game.java']
 assert b'getAssets().open(path.substring(1))'in host['Game.java']
def check_web(web):
 info=read(here/'assets.json')
 assert 'index.html'in web and len(web)==101 and manifest(web)==info['manifest']=='cc236e9da085a8a5bcd39548bcda4fb121fad839e137cb1a6c6618355f1df717'
 assert sum(map(len,web.values()))==info['assetBytes']==28338180
 fixed={k:v for k,v in web.items()if not k.startswith('assets/')and k!='index.html'}
 assert len(fixed)==70 and manifest(fixed)==FIXED
 assert len({k.casefold()for k in web})==101
 for k in web:
  assert not any(i.startswith('.') or i.endswith('~') or i.lower() in ('thumbs.db','picasa.ini','cvs') for i in safe(k).parts)
 assert sha(web['assets/index-Dwu4ngRO.js'])==read(here/'compiled.json')['input']
 assert b'assets/index-Dwu4ngRO.js' in web['index.html']
def verify(project):
 assert project.is_dir()and not project.is_symlink()and not any(x.is_symlink() for x in project.rglob('*'))
 t=by(project)
 assert len(t)==107 and all(t[k]==v for k,v in GRADLE.items())
 web={k[len(FILES):]:v for k,v in t.items()if k.startswith(FILES)}
 check_web(web)
 host={k:t[path(k)]for k in read(here/'source.json')['rebase']['hostFiles']}
 # AGP 8 requires a namespace in the module instead of a package attribute in the source manifest.
 xml=host['AndroidManifest.xml']
 assert 'package' not in ET.fromstring(xml).attrib
 host['AndroidManifest.xml']=xml.replace(b' android:versionCode=',(' package="'+ID+'" android:versionCode=').encode(),1)
 check_android(host)
 return dict(package=ID,namespace=NS,launcher=NS+'.Game',version=BUILD,versionCode=1,minSdk=26,targetSdk=35,
  files=len(t),hostSourceFiles=len(host),hostAfterRestoringManifest=dig(host),source=ROOT,baseWeb=WEB,
  settings=SETTINGS,webFiles=len(web),publicFiles=70,publicManifest=FIXED,web=manifest(web),assetBytes=sum(map(len,web.values())),
  sha256Tree=dig(t),sha256ProjectManifest=manifest(t),module=hashes(GRADLE),manifest=sha(xml),hostReversible=True,
  sourceOnly=True,androidBuild='NOT RUN',device='NOT RUN',apk=False)
def export(stage,project):
 assert not project.exists() and not project.is_symlink() and project.parent.is_dir()
 for n in ('source.json','build.json','assets.json'):
  assert h(stage/n)==h(here/n)
 host=by(stage/'trace/candidate/android')
 web=by(stage/'diagnostic/build/web')
 check_android(host);check_web(web)
 original=host['AndroidManifest.xml']
 token=(' package="'+ID+'"').encode()
 assert original.count(token)==1
 host['AndroidManifest.xml']=original.replace(token,b'',1)
 project.mkdir(mode=0o700)
 for k,v in GRADLE.items():put(project/safe(k),v)
 for k,v in host.items():put(project/safe(path(k)),v)
 for k,v in web.items():put(project/safe(FILES+k),v)
 return verify(project)
if __name__=='__main__':
 assert len(sys.argv)==3
 target=Path(sys.argv[2]).absolute()
 proof=verify(target) if sys.argv[1]=='--verify' else export(Path(sys.argv[1]).resolve(),target)
 if (here/'project.json').is_file():assert proof==read(here/'project.json')
 print(json.dumps(proof,sort_keys=True,indent=1))
