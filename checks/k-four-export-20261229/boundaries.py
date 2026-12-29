"""Read-only boundary proof. This script applies no crest change."""
from pathlib import Path
import sys,json,hashlib,subprocess,re
assert __debug__
original,modified,boot,launch,android,kdir,c03=map(lambda n:Path(n).resolve(),sys.argv[1:])
here=Path(__file__).resolve().parent
h=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
sha=lambda b:hashlib.sha256(b.encode()).hexdigest()
old=(original/'src/core/files.ts').read_text()
new=(modified/'src/core/files.ts').read_text()
oldM=(original/'src/core/manage.ts').read_text()
newM=(modified/'src/core/manage.ts').read_text()
assert old.split('export async function output(')[0]==new.split('// The desktop runner')[0]
def body(s):return s[s.index('    if (!exportChannel) throw Error("安卓'):s.index('  const url = URL.createObjectURL(file);')]
assert body(old)==body(new)
assert oldM.split('  function exportSave(')[0]==newM.split('  function exportSave(')[0]
assert oldM[oldM.index('  id("exportSave").onclick'):]==newM[newM.index('  id("exportSave").onclick'):]
assert all(t.count('new Blob([await book.export(old)], { type: "application/json" })')==1 for t in (oldM,newM))
assert new.index('if (android && !exportChannel && file.type') < new.index('const offer = await desktopReceipt') < new.index('if (!exportChannel) {') < new.index('if (android && !desktop)') < new.index('file.type === "image/png"')
main=modified/'src/main.ts'
assert h(main)==h(original/'src/main.ts')=='95f0230173cc990f558b3af24f7fdd143d7f13860d090be018577afee9b47d89'
assert 'if(androidPreviewScope)' in main.read_text() and '}else manage(packs, book, world, save, travel);' in main.read_text()
assert h(android)=='6b887436f3ce1a147ed7f891df4cbe1c18c8a098b754660156494819f70dd973'
code=android.read_text()
for s in ['"windstars-export-v1"','"save:"','"photo:"','ACTION_CREATE_DOCUMENT','ACTION_OPEN_DOCUMENT','onPageFinished','equals(url))connectExport(view)','pending.length>1024*1024','setAllowFileAccess(false)','setAllowContentAccess(false)']:assert s in code
assert h(original/'src/core/save.ts')==h(modified/'src/core/save.ts')=='f4d499313a275ac851865afacda5a8de9ecf3c6b2a7dbd5d23c464c7a227d371'
assert h(launch/'Play-High.cmd')==h(boot/'Play-High.cmd')
for path in [boot,launch]:
 a=(path/'play.mjs').read_text()
 assert "export const entry='https://appassets.androidplatform.net/index.html';" in a
 assert "req.method()!=='GET'" in a and "req.isNavigationRequest()&&url.href!==entry" in a and "offline:true" in a
 assert (path/'Play-High.cmd').read_text().splitlines()[-1]=='node play.mjs --high'
assert 'windstars-export-v1' not in a and 'addInitScript' not in a and "flag:'wx'" in a
# Compare the two independent upstream alternatives only against clean D.
tabs=[kdir/'crest.patch',kdir/'crest-pin.patch',c03]
assert [h(f) for f in tabs]==['7067dae5e7da523082b9315f0b624f8a7ec17d63fbac457bffbe34df47a3748f','0ca95b3c3bf40d608b29d9f80a6dfa6f1d13d9b84346431f6130ddfbbb91a828','1483012de82cd46e27130fc2d972d79100ff0e362aa7f2bbd47cd2c3609fec90']
for group in [tabs[:2],tabs[2:]]:
 subprocess.run(['git','apply','--check',*map(str,group)],cwd=original,check=True)
changes=[''.join(p.read_text() for p in g)for g in [tabs[:2],tabs[2:]]]
oldPin=h(original/'src/game.ts')
outPins=[]
for s in changes:
 assert '-    this.air = !this.phys.grounded && !water;' in s
 assert '-    "src/game.ts": "'+oldPin+'",' in s
 outPins.append(re.search(r'\+    "src/game.ts": "([0-9a-f]{64})",',s).group(1))
assert outPins[0]!=outPins[1]
assert h(original/'src/game.ts')==h(modified/'src/game.ts')==oldPin
assert h(original/'tools/m04-69.mjs')==h(modified/'tools/m04-69.mjs')
r=dict(nativeRuntime='NOT RUN',nativePortInjected=False,androidSourceSha256=h(android),nativeMessageBlock=sha(body(new)),
 listenerAndHaptics=sha(old.split('export async function output(')[0]),saveSource=h(original/'src/core/save.ts'),
 importAndRestore=sha(newM[newM.index('  id("exportSave").onclick'):]),unchangedOriginAndCmd=True,
 separatedProfile=True,oldBrowserReceipt='1f389ab209129c85bfbfcbdd594818a2890f9af6',k='8b673fd4662f97d06b3eaa0137c47b3ca45a8e85',
 c03='e2358554173e7790b4d6baff8698436c92552336',crestPatchDigests=[h(f)for f in tabs],originalGame=oldPin,
 crestDryRuns=2,conflictingGamePins=outPins,crestStackAllowed=False,crestApplied=False,
 existingKWalkOnWeb='PASS (independent)',existingKJumpBack='heavy landing observed in C03 controls',strictGround='FAIL')
print(json.dumps(r,indent=2))
