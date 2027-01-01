"""Compare TWO separately built private outputs. Checks only, does not compile or run the game."""
from pathlib import Path
import sys,hashlib,json
if not __debug__: raise SystemExit("enable assertions")
up,old,web,rebuild,package=[Path(q).resolve()for q in sys.argv[1:]]
assert not web.samefile(rebuild)and not web.is_relative_to(rebuild)and not rebuild.is_relative_to(web)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def get(p):return json.loads(p.read_bytes())
def meta(p):return dict(sha256=sha(p),bytes=p.stat().st_size)
def sources(root):
 files=sorted((p.relative_to(root).as_posix(),p)for p in root.rglob('*')if 'node_modules'not in p.relative_to(root).parts and p.is_file())
 assert len(files)==878
 h=hashlib.sha256()
 for key,p in files:
  assert not p.is_symlink()
  h.update(key.encode()+b'\0'+p.read_bytes()+b'\0')
 return h.hexdigest()
def contents(root):return {p.relative_to(root).as_posix():sha(p) for p in sorted(root.rglob('*'))if p.is_file()}
def require(root,expected):
 for k,v in expected.items():assert sha(root/k)==v,k
prior={'source.json':'7343fcad6bab1d1ec5d9d39e9392418b0370f793139eee2c01fb4979bc2d8434','build.json':'ba76adfbfa6d4add171fc134662658307becb5b82a90959c4211510af890da68','launcher.json':'7aa10b78bbe86cea7dabcc2d00a33fa4f73f7304f9cb89deca65d4ee5e9abe82','files.json':'4c3756b622a2c3a715d0c28ed6535523bceaf1dd36445d44b5f61fcf39e28112'}
after={'source.json':'8858d87c43a5809940ddcf784d34d9f17ed612441308af9e91f05a885bf2f164','build.json':'ecc03de16b9224f793e69c9482395f5d501f286897fa79625af27aa181268ac2','launcher.json':'8edd1add7dcbe9adb7d87946b31bdc5ad394c21bbb024ab50ae3ea2b3bfef58f','files.json':'78086dd9d88a842eef246a715835821ae2eaf5af1429c847b31d16a8941e67fe'}
require(old,prior)
for root in [web,rebuild]:require(root,after)
delta={'back-build.py':'78bae1e05d4c4900e37a95e0d6b11576b6895570dc9db82f9c111e82907b1425','return.patch':'f9a8d1f8ea089c2dcdf8add7ba11c618519494d81bc1dcbe00c7ca68312c6f04','back-source.json':after['source.json'],'back-build.json':after['build.json']}
require(up,delta)
oldfiles=contents(old/'WindStars-South-Foothill-20270101')
assert len(oldfiles)==121 and oldfiles==get(old/'files.json')
player=contents(package)
assert len(player)==123 and player['SHA256SUMS']=='36572f7ea2191a7ceefe057e51280372660ea6fe3f6bf33a26f5020205198b5a'
assert all(player[k]==v for k,v in oldfiles.items())
sums={k:v for v,k in (row.split('  ',1)for row in (package/'SHA256SUMS').read_text().splitlines())}
assert len(sums)==122 and all(player[k]==v for k,v in sums.items())
src=get(web/'source.json')
build=get(web/'build.json')
launcher=get(web/'launcher.json')
assert sources(old/'source/coach')==src['reverted']==src['oldSource']
assert sources(web/'source/coach')==sources(rebuild/'source/coach')==src['source']==build['source']
assert get(old/'build.json')['manifest']==src['oldWeb']
assert src['duplicateRefused']and len(src['changed'])==2 and src['otherIdentical']==876
assert build['manifest']==launcher['web'] and build['typecheck'] and not build['flagsAdded']and not launcher['memoryOverlay']
files=get(web/'files.json')
assert len(files)==121 and contents(web/'local-preview')==files==contents(rebuild/'local-preview')
# The original recipe hard-links unchanged bytes from the prior installer in both directories.
linked=[k for k in files if (web/'local-preview'/k).samefile(rebuild/'local-preview'/k)]
assert all(oldfiles.get(k)==files[k]and (rebuild/'local-preview'/k).samefile(old/'WindStars-South-Foothill-20270101'/k)for k in linked)
assert all(k not in linked for k in ('web/index.html','web/'+build['index'],'play.mjs'))
assert all(not (web/'source/coach'/k).samefile(rebuild/'source/coach'/k)for k in src['changed'])
art=(old/'source/coach/node_modules').resolve().parent/'public'
fixed=contents(art)
assert len(fixed)==70 and all(oldfiles['web/'+k]==files['web/'+k]==v for k,v in fixed.items())
assert build['identicalAssets']==70 and build['entries']==101
route=up/'return-module.json'
assert sha(route)=='c019031a6574bb59c069a26ccbb6886191c168154fa0a7153c1df3505986117e'
labels=[v['label']for v in get(route)['hints']]
assert len(labels)==14 and len(set(labels))==14 and get(route)['noGaps']
evidence={key:meta(up/key)for key in delta}
print(json.dumps(dict(fromCommit='cb32616128d7f04a5487b9e6bba22a204f0bdd73',fromPath='checks/k-878-silver-to-tide-20270101',
 existingDelta=evidence,reusedBytes=sum(x['bytes']for x in evidence.values()),privateInputs='prior 878 direct build + locked kit, SHA256SUMS 32da9a8a3c165830942ed0890b7beaca89894ec4060f6914d32a7b5ef55176f1',
 priorOutput=prior,originalPlayerFiles=len(player),originalDirectFiles=len(oldfiles),unchangedAssetBytes=sum((art/k).stat().st_size for k in fixed),sourceProof=src,verifiedBuild=build,candidate=launcher,
 sharedUnchangedBaseLinks=len(linked),changedOrNewIndependent=sum(v!=oldfiles.get(k)for k,v in files.items()),independentMatch=after,matchedFiles=len(files),matchedBytes=sum((rebuild/'local-preview'/k).stat().st_size for k in files),
 moduleOnly=dict(evidence=meta(route),labels=labels),newZip=False),ensure_ascii=False,indent=1))
