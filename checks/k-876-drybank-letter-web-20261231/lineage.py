"""Verify the exact test driver, published release entry and lease. No game or profile is opened here."""
import json,hashlib,sys,zipfile,re
from pathlib import Path
assert __debug__
here=Path(__file__).resolve().parent
ref=here.parent/'k-876-drybank-letter-20261231'
prior=here.parent/'k-876-drybank-aerie-20261231'
pkg=here.parent/'k-876-drybank-20261231'
revision='a7a0a282a2f36b32ae55f7d11dce6ecdd350f8f8'
def sha(b):return hashlib.sha256(b).hexdigest()
def key(s):return sha(s.encode())
def digest(p):
 with p.open('rb')as f:return hashlib.file_digest(f,'sha256').hexdigest()
def read(p):return json.loads(p.read_bytes())
def pretty(v):return (json.dumps(v,indent=1,sort_keys=True,ensure_ascii=False)+'\n').encode()
def compact(v):return json.dumps(v,ensure_ascii=False,separators=(',',':')).encode()
def check_source():
 assert digest(ref/'SHA256SUMS')=='fc4b6c8cdc34bc9358feb60e1d2eb99067c2342674f8c7c08472db00e8d0b817'
 for row in (ref/'SHA256SUMS').read_text().splitlines():
  expected,name=row.split('  ')
  assert digest(ref/name)==expected,name
 assert digest(prior/'once.py')=='773edac79806dde670d0de1d3fadf93c5ad78d111ada9b92b35015dd8bc3f894'
 assert digest(pkg/'archive.json')=='3d21f2c526ec9b7a8d1ccd71de1ebfbc27e0c9ae60ef3567f3d725a64da001da'
 src=read(ref/'source.json');archive=read(pkg/'archive.json')
 assert archive['source']==src['source']and archive['manifest']==src['web']and archive['sha256']==src['archive']
 assert src['quest']=='windstars.base.hearth.beacon'and src['item']==src['quest']+'.reward'
 return src
def identity(lease):
 src=check_source()
 assert [lease[k]for k in ('archive','source','web','launcher')]==[src[k]for k in ('archive','source','web','launcher')]
 assert lease['attempts']==1 and lease['started']and lease['exclusive'] and lease['openedAtRoot']
 assert lease['driver']==digest(ref/'visit.mjs')=='4f9627616c161f2aabb814b88478d0c6a2c786b4288d074978195ea2d55f9eaf'
 assert lease['chromium']=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
 assert lease['observer']==digest(here.parent/'k-876-regions-20261231'/'touch-dive.mjs')
 assert lease['playerFiles']==120
 return src
def sealed(zp):
 src=check_source();archive=read(pkg/'archive.json')
 assert digest(zp)==src['archive'] and zp.stat().st_size==archive['bytes']
 with zipfile.ZipFile(zp)as z:
  def get(n):return z.read(archive['filename'][:-4]+'/'+n)
  raw=get('Recovery/inventory.json')
  assert sha(raw)==archive['archiveManifest']
  inv=json.loads(raw)
  members={k:get(k)for k in inv['player']}
  assert all(sha(v)==inv['player'][k]for k,v in members.items()) and len(members)==120
  web={k[4:]:v for k,v in members.items()if k.startswith('web/')}
  static={k:v for k,v in web.items()if k!='index.html' and not k.startswith('assets/')}
  def manifest(files):
   return sha(compact([dict(name=k,bytes=len(v),sha256=sha(v))for k,v in sorted(files.items())]))
  assert manifest(web)==src['web'] and len(web)==101 and len(static)==70
  assert manifest(static)==src['publicManifest'] and sha(web[src['jsChunk']])==src['gameplayChunkDigest']
  assert sha(members['play.mjs'])==src['launcher']
  game=members['play.mjs'].decode()
  for item in ["profile=test?join(test.directory,'Profile'):profileDir()","chromium.launchPersistentContext(profile,",
      "fresh=!existsSync(join(profile,'Default'))","if(fresh&&high)","quality.selectedIndex=2;","await page.goto(entry,",
      "assert.equal(page.url(),entry)"]:assert item in game
  script=(ref/'visit.mjs').read_text()
  for item in ['openWorld({high:true,test})','await openDoc(true)','await openDoc(false)','page.touchscreen.tap(',
    'Input.dispatchTouchEvent','DOMStorage.enable','await closing.close()']:assert item in script
  forbidden=['page.keyboard','page.goto(','page.reload(','localStorage.setItem(','game.warp(','addInitScript(','.dispatchEvent(']
  assert not any(k in script for k in forbidden)
  return dict(parent=revision,archive=src['archive'],source=src['source'],web=src['web'],public=src['publicManifest'],
    players=len(members),webFiles=len(web),staticFiles=len(static),gameplay=src['gameplayChunkDigest'],driver=digest(ref/'visit.mjs'),
    launcher=src['launcher'],runner=digest(ref/'run.py'),leaseHost=digest(prior/'once.py'),
    origin='Offline application origin through the existing launcher. No Android device or bridge.',
    policy='New temporary test profile, two launches in the same directory. Preset chosen by the original launcher. Gameplay driver uses touch only.',
    scope='Static identity only. Runtime outcomes are evaluated separately.')
if __name__=='__main__':
 assert len(sys.argv)==2
 sys.stdout.buffer.write(pretty(sealed(Path(sys.argv[1]))))
