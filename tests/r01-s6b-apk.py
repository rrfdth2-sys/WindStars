"""Numerical static acceptance; no Android/emulator, signing, or user data."""
from hashlib import sha256
from zipfile import ZipFile
from pathlib import Path
import json,sys,subprocess
candidate, original, d, sdk=map(lambda p:Path(p).resolve(),sys.argv[1:])
sha=lambda b:sha256(b).hexdigest()
def run(exe,*args,ok=True):
 out=subprocess.run([str(sdk/exe),*map(str,args)],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
 assert (out.returncode==0)==ok,out.stdout
 return out.stdout
meta=run("aapt2","dump","badging",candidate)
for s in ["package: name='art.windstars.realm.official' versionCode='13' versionName='0.4.0'","minSdkVersion:'26'","targetSdkVersion:'35'","application-label:'风与群星之境 · 正式'","launchable-activity: name='art.windstars.realm.Game'"]:
 assert s in meta,s
assert not any(l.startswith("uses-permission") for l in meta.splitlines())
run("zipalign","-c","-P","16","4",candidate)
assert "DOES NOT VERIFY" in run("apksigner","verify","--verbose",candidate,ok=False)
delivery=json.loads((d/"delivery.json").read_text())
assert delivery["core"]=="0.4.0" and delivery["contentABI"]=="0.3.5"
files=delivery["compiled"]["tree"]
assert len(files)==24 and len(delivery["compiled"]["approvedDecor"])==3
with ZipFile(original) as old, ZipFile(candidate) as new:
 assert old.testzip() is None and new.testzip() is None
 assert new.read("classes.dex")==old.read("classes.dex")
 assert new.read("res/drawable/star.xml")==old.read("res/drawable/star.xml")
 dex=new.read("classes.dex")
 assert sha(dex)=="8d031599c222a33a95b7ae52cd56b69810e16cffbd31aa6d5615fbcdea483265"
 assert b"https://appassets.androidplatform.net/" in dex and b"windstars-export-v1" in dex
 assert len(set(new.namelist()))==len(new.namelist())==28
 assert set(new.namelist())=={"resources.arsc","AndroidManifest.xml","classes.dex","res/drawable/star.xml"} | {"assets/"+p for p in files}
 for name,h in files.items():assert sha(new.read("assets/"+name))==h==sha((d/"web"/name).read_bytes())
for f in d.joinpath("web").rglob("*.js"):
 part=f.read_bytes()
 assert b"windstars.studio.trial.2" not in part and b"window.debug=" not in part
print("PASS original app ID and launcher, versionCode13 > 12, no new permissions, 16 KiB alignment, deliberately unsigned.")
print("PASS all 24 production payload bytes and unchanged B12 native DEX/icon; 28 allowed ZIP entries, no saved game or signing secrets.")
print("UNSIGNED SHA256",sha(candidate.read_bytes()),"bytes",candidate.stat().st_size)
print("PAYLOAD SHA256",sha(json.dumps(files,separators=(",",":")).encode()))
print("Requires owner signing and real Android retention test.")
