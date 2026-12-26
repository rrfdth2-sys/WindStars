"""Reuse only the pinned build / launcher / observation scripts. No old gameplay delta."""
from pathlib import Path
import hashlib,sys,os,json
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
old,out=map(Path,sys.argv[1:3])
source='090b6aea0cfb2a9397d1b64a55dfb7010b00d5dc5c36bb569d6a74500d4ee817'
patch='2b114c112b9850fa8548ac89dc08a7d038a8ca92fe9f73b7295b73a257ac4ab1'
def checked(f,h):
 b=f.read_bytes()
 assert hashlib.sha256(b).hexdigest()==h,f
 return b
def emit(name,s):
 with (out/name).open('x') as fp:fp.write(s)
def convert(name,h,extra={}):
 s=checked(old/name,h).decode()
 for a,b in {**common,**extra}.items():s=s.replace(a,str(b))
 emit(name,s)
common={
 '48a75cc34f7e17f0d19788524d98e1856b6d349c9bd5e1c419e85c690821687b':patch,
 'a55c115c8e6ac52acb87299bdbe30b0145c6a5838a547cbe60f3321b6bf1619a':source,
 'PRIVATE_P0_STATIC_74':'PRIVATE_P0_TIE_78','R8-74':'R8-78',"'74'":"'78'"}
if len(sys.argv)==3:
 out.mkdir()
 emit('tie-on-69.patch',checked(here/'tie-on-69.patch',patch).decode())
 convert('build.mjs','a1124588aced68d82ab5b66fc7da665a9e7833b7804af39ca2cb94f92e1e182f',{
 'One static batcher':'One contained tie detail','static-on-69.patch':'tie-on-69.patch','patch.length,7074':'patch.length,3303',
 '"src/cartography/m02-return-shared-mesh.ts", "src/cartography/m02-return-unified-closed.ts"':'"src/cartography/m02-transfer-native-fixture.ts"',
 '74-static':'78-tie','on74:on':'on78:on','run74.mjs':'run78.mjs',"'P0-73',...":" 'P0-73','P0-74','P0-75','P0-76','P0-77',...",
 "assert.equal(scripts.includes('return.shared74.'),mode!=='off')":"assert(!scripts.includes('return.shared74.'));assert.equal(scripts.includes('.0185<')||scripts.includes('0.0185<'),on)"})
else:
 work,dist=map(Path,sys.argv[3:5])
 meta=json.loads((work/'web-coach.json').read_bytes())
 assert meta['source']==source and meta['staticIdentical']==70 and meta['worldSourceIdentical']
 common.update({'ba6c4e6a1a4d994852d76faacaa1f4b32c944d1bada472ce795e64340bfb315c':meta['manifest']['sha256'],'28064853':meta['manifest']['bytes']})
 if len(sys.argv)==5:
  convert('stage.py','4a42cc40fc75ceb4cd0b674cde9c9106ceb120118c2b7c98f64194464b067058',{'clean 74':'clean 78'})
 else:
  proof=json.loads((dist/'package-proof.json').read_bytes())
  assert proof['build']==meta['manifest']['sha256']
  convert('entry.mjs','201e5c92cbaf9a63c0e2823588efdc4d92e2b5d469dfaa97cdb1b4302c375f75',{'17d83ef89e7e06bb0b044f4af1f521f22a57f89d57de6076dca395dcf0b68de4':proof['dash']})
  convert('boarding.mjs','875e57b3fdcec089db669ef49c6438b870a4985424c5c396b550c9fbc53daba6',{'49641f2719a9f3c34bcdbc29180e4288cb04074155b9298ad5813f82166e26f3':proof['launcherSHA']})
  convert('replay.mjs','2371f4131b303d7117e4a913eb5efe213978bd7dccbd1dc6dc36ff3269a80a5a')
