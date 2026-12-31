"""Make a private, unsent browser build for the two corrected destinations only."""
import sys,os,subprocess,shutil,hashlib,json,importlib.util
from pathlib import Path
assert __debug__
os.umask(0o077)
root=Path(__file__).resolve().parent
kit,base,job=[Path(x).resolve() for x in sys.argv[1:]]
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
old=base/'CloudBrook-Private';output=job/'web1';app=job/'CloudBrook-Private'
assert not app.exists() and not output.exists() and not job.is_relative_to(base)
builder=kit/'tools/build128.py'
assert sha(builder)=='6e7d609d5973b0c2f2be51ea4a70f2582a4aaf4d53795c57ae3696d3276de224'
s=importlib.util.spec_from_file_location('brook',builder)
x=importlib.util.module_from_spec(s);s.loader.exec_module(x)
meta=x.read(root/'candidate/identity.json')
inputs=x.read(root/'inputs.json')
assert x.digest(x.inventory(base/'brook/coach'))==inputs['source']==meta['base']
assert x.digest(x.inventory(job/'coach'))==meta['source']
assert sha(base/'brook/flags.json')=='c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1'
assert sha(old/'play.mjs')==inputs['launcher'] and x.manifest(x.inventory(old/'web'))==inputs['web']
assert not (job/'flags.json').exists()
shutil.copyfile(base/'brook/flags.json',job/'flags.json')
assert shutil.disk_usage(job).free>460*1024**2
x.build(kit/'Four',job,kit/'inputs',base/'public',kit/'ref',kit/'webA/runner',output)
w=output/'runner'
q=x.read(output/'proof.json')
assert q['source']==meta['source'] and q['manifest']!=inputs['web'] and not q['flagsAdded']
assert q['storage']==30 and q['rejected']==6 and q['typecheck']
assert (q['sourceFiles'],q['pins'],q['effective'],q['entries'],q['identicalAssets'])==(876,102,57,101,70)
assert x.inventory(w/'runtime')==x.inventory(old/'runtime')
assert x.inventory(base/'public').items()<=x.inventory(w/'web').items()
assert sha(output/'observed.json')==sha(base/'brook/web1/observed.json')
assert sha(w/'Play-High.cmd')==inputs['cmd']
app.mkdir()
for k in ['web','runtime']:shutil.copytree(w/k,app/k,copy_function=os.link)
shutil.copyfile(old/'Play-High.cmd',app/'Play-High.cmd')
text=(old/'play.mjs').read_text()
for a,b in [(inputs['web'],q['manifest']),('R8-63-127K-Mirror-CloudBrook-20261231','R8-63-127K-CloudBrook-Dive-QA-Only')]:
 assert text.count(a)==1
 text=text.replace(a,b)
(app/'play.mjs').write_text(text)
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()=='OK 101 '+q['manifest']
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=old,text=True).strip()=='OK 101 '+inputs['web']
assert x.digest(x.inventory(job/'coach'))==q['source'] and x.digest(x.inventory(base/'brook/coach'))==inputs['source']
receipt={k:q[k]for k in ['source','sourceFiles','pins','effective','storage','rejected','typecheck','entries','identicalAssets','manifest','runtime','flagsAdded','elapsedS']}
receipt.update(builder=sha(builder),observer=sha(output/'observed.json'),sameObserver=True,base=inputs['source'],profileIsolated=True,isolatedLauncher=sha(app/'play.mjs'),testBuildOnly=True,cmd=sha(app/'Play-High.cmd'))
x.save(job/'production.json',receipt)
print('Verified',q['manifest'],sha(app/'play.mjs'))
