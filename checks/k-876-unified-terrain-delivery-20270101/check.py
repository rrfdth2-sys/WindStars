"""Check public delivery receipts and their exact previously tested parent without either private archive."""
from pathlib import Path
import hashlib,json
if not __debug__:raise SystemExit('enable assertions')
here=Path(__file__).resolve().parent
land=here.parent/'k-876-unified-terrain-20270101'
def j(p):return json.loads(p.read_bytes())
def h(p):return hashlib.sha256(p.read_bytes()).hexdigest()
for d in [here,land]:
 for row in (d/'SHA256SUMS').read_text().splitlines():
  digest,n=row.split('  ',1)
  assert (d/n).resolve().parent==d and h(d/n)==digest,n
p=j(here/'package.json')
r=j(here/'readback.json')
t=j(here/'transfer.json')['revisions']
assert len(p)==len(t)==2
for key,rec in zip(['player','developer'],t,strict=True):
 item=p[key]
 assert r[key].items()>=item.items() and r[key]['separateFile'] and r[key]['allExtractedFilesVerified']
 assert r[key]['originalLibraryAttributes'] and r[key]['readBack']
 assert r[key]['temporaryCopyAttributeMatch'] is False
 assert item['sha256']==rec['expectedSHA256'] and item['name']==rec['name']
 assert rec['writeStatus']=='succeeded' and rec['version']==0
 assert all(rec[k] for k in ['independentPathReceived','transferIDsMatch','transferVersionMatches','bytesMatch'])
app=j(land/'launcher.json');build=j(land/'build.json');prior=j(land/'rebuild.json');web=j(land/'web-summary.json')
assert r['launcher']==app and not app['memoryOverlay'] and app['launcher']==web['launcher']
assert app['source']==r['source']==build['source']==web['source']==prior['newSource']
assert app['web']==build['manifest']==web['web']==prior['newManifest']
assert r['compiledMain']==web['compiledMain']==build['indexSHA']
assert r['css']==build['cssSHA']
assert r['runtimeManifest']==prior['playerFileList']
assert r['baseRechecked']==prior['developer'] and r['originalPlayerRechecked']==prior['oldPlayer']
assert app['directFiles']==app['webFiles']+app['runtime']+3==121
assert p['player']['members']==r['unpackedPlayerIdentical']==123
assert r['originalAssetsByteIdentical']==app['art']==build['identicalAssets']==70
assert r['verify']=='OK 101 '+app['web'] and r['verify'] in r['rebuildStdout']
assert web['playerEntryAndMove']=='PASS' and web['firstObservedPostMapFrameGrounded']=='FAIL'
assert not r['profileOrBrowserOpened'] and r['windowsHardware']==r['android']=='NOT RUN'
print('Receipts OK, 123 files, 70 fixed resources. Temporary metadata absent. First airborne sample retained.')
