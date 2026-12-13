"""Byte and public metadata checks; no signer access or install."""
from pathlib import Path
from zipfile import ZipFile
from hashlib import sha256
import json,subprocess,sys
candidate, preview, delivery, sdk=map(lambda s:Path(s).resolve(),sys.argv[1:])
digest=lambda b:sha256(b).hexdigest()
sha=digest(candidate.read_bytes())
assert sha=="b4019f3b1a4296628953e17913e5328d3ccd7421fff66e37876014a0454a6338"
def command(exe,*args,valid=True):
 p=subprocess.run([str(sdk/exe),*map(str,args)],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
 assert (p.returncode==0)==valid,p.stdout
 return p.stdout
dump=command("aapt2","dump","badging",candidate)
for line in ["package: name='art.windstars.realm.official' versionCode='12' versionName='0.4.0'","minSdkVersion:'26'","targetSdkVersion:'35'","application-label:'风与群星之境 · 正式'","launchable-activity: name='art.windstars.realm.Game'"]:
 assert line in dump,line
assert not any(line.startswith("uses-permission") for line in dump.splitlines())
print("PASS only approved new .official package/version12/official label/old native Java activity/min26/target35; no extra permissions.")
command("zipalign","-c","-P","16","4",candidate)
assert "DOES NOT VERIFY" in command("apksigner","verify","--verbose",candidate,valid=False)
assert "Missing META-INF/MANIFEST.MF" in command("apksigner","verify",candidate,valid=False)
print("PASS 16 KiB alignment; deliberately unsigned and not installable.")
receipt=json.loads((delivery/"delivery.json").read_bytes())
files=receipt["compiled"]["tree"]
assert len(files)==21
assert digest(json.dumps(files,separators=(",",":")).encode())=="fb429968a29322ba70d9c5e0fa1144c74a7b24c04382357e88cf90e01ca75dfc"
with ZipFile(candidate) as apk, ZipFile(preview) as previous:
 assert apk.testzip() is None and previous.testzip() is None
 entries=set(apk.namelist())
 assert len(apk.namelist())==len(entries)==25
 assert entries=={"resources.arsc","AndroidManifest.xml","classes.dex","res/drawable/star.xml"}|{"assets/"+k for k in files}
 for n,h in files.items():
  assert digest(apk.read("assets/"+n))==h==digest((delivery/"web"/n).read_bytes())
  assert apk.read("assets/"+n)==previous.read("assets/"+n)
 assert apk.read("res/drawable/star.xml")==previous.read("res/drawable/star.xml")
 assert apk.read("classes.dex")==previous.read("classes.dex")
 dex=apk.read("classes.dex")
 assert digest(dex)=="8d031599c222a33a95b7ae52cd56b69810e16cffbd31aa6d5615fbcdea483265"
 assert b"https://appassets.androidplatform.net/" in dex and b"windstars-export-v1" in dex
 print("PASS exact 21 G6 payload files and preexisting native DEX/asset origin. No saved game, studio, key or APK signing entries.")
print("APK SHA256",sha,"bytes",candidate.stat().st_size)
print("Device, emulator, Windows interactive and signing acceptance: NOT TESTED.")
