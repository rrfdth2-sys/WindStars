"""R01 permanent release lane: APK bytes and signature lineage, no device."""
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile
import json,re,subprocess,sys
build14,signed14,build15,signed15,b13,d,sdk=map(lambda x:Path(x).resolve(),sys.argv[1:])
sha=lambda s:sha256(s).hexdigest()
app="art.windstars.realm.release"
cert="1bf07bcb9a4d56968f89082c5dd29bb1390bad86a9e66c6fe10f38c3244c3393"
assert sha(build14.read_bytes())=="f1b3a675415d715e8878b2167bffcf3d1d4d62df0f411f6e53f140c02e9424b8"
def run(exe,*args,ok=True):
 p=subprocess.run([str(sdk/exe),*map(str,args)],text=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
 assert (p.returncode==0)==ok,p.stdout
 return p.stdout
receipt=json.load(open(d/"delivery.json"))
tree=receipt["compiled"]["tree"]
assert len(tree)==24 and len(receipt["compiled"]["approvedDecor"])==3
assert sha(json.dumps(tree,separators=(",",":")).encode())=="34ee77a6c8494b0451d1c8016bf938acf70c24c8f81bbf2c1852f74344795e42"
old=run("aapt2","dump","badging",b13)
assert "package: name='art.windstars.realm.official' versionCode='13'" in old
def official(inp,apk,v):
 for p in [inp,apk]:
  dump=run("aapt2","dump","badging",p)
  assert f"package: name='{app}' versionCode='{v}' versionName='0.4.0'" in dump
  assert "launchable-activity: name='art.windstars.realm.Game'" in dump
  assert "minSdkVersion:'26'" in dump and "targetSdkVersion:'35'" in dump
  assert "application-label:'风与群星之境 · 新版'" in dump
  assert not re.search(r"^uses-permission",dump,re.M)
  run("zipalign","-c","-P","16","4",p)
 assert "DOES NOT VERIFY" in run("apksigner","verify",inp,ok=False)
 txt=run("apksigner","verify","--verbose","--print-certs",apk)
 assert re.search(r"^Number of signers: 1$",txt,re.M)
 assert re.findall(r"^Signer #[0-9]+ certificate SHA-256 digest: ([a-f0-9]{64})$",txt,re.M)==[cert]
 for scheme in [2,3]:assert f"Verified using v{scheme} scheme (APK Signature Scheme v{scheme}): true" in txt
 assert re.search(r"^Signer #1 key size \\(bits\\): 3072$",txt,re.M) or re.search(r"^Signer #1 key size \(bits\): 3072$",txt,re.M)
 with ZipFile(inp) as a, ZipFile(apk) as b, ZipFile(b13) as reference:
  assert a.testzip() is None and b.testzip() is None and reference.testzip() is None
  allow={"resources.arsc","AndroidManifest.xml","classes.dex","res/drawable/star.xml"}|{"assets/"+p for p in tree}
  assert len(allow)==28 and set(a.namelist())==set(b.namelist())==allow
  assert len(b.namelist())==len(a.namelist())==28
  for p in sorted(allow):assert a.read(p)==b.read(p),p
  for p,h in tree.items():assert sha(b.read("assets/"+p))==h and b.read("assets/"+p)==reference.read("assets/"+p)
  assert a.read("classes.dex")==reference.read("classes.dex")
  assert b"https://appassets.androidplatform.net/" in a.read("classes.dex")
 print("PASS",v,app,"single RSA-3072 v2/v3, exact unsigned payload, unchanged S6-B 24 assets and native DEX",sha(apk.read_bytes()),apk.stat().st_size)
official(build14,signed14,14)
official(build15,signed15,15)
print("PASS B14 and restricted B15 recovery probe share certificate, applicationId, data origin and monotonic code (15 > 14).")
print("PASS original .official package ID is distinct; no OS attempt to replace prior app or migrate its private storage.")
print("No Android package-manager or device test; probe intentionally not deliverable.")
