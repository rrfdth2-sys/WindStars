"""Audit the private web1 output, prepare the previous one-lease test, no renderer here."""
from pathlib import Path
from merge import setup,checked
import os,sys,subprocess,json
assert __debug__
os.umask(0o077)
e,w,f,builder,x,work,driver=map(lambda s:Path(s).resolve(),sys.argv[1:])
lib=setup(e)
sha,digest,read,inventory=lib.sha,lib.digest,lib.read,lib.inventory
h=lambda p:sha(p.read_bytes())
checked('checks/p0-128-four-20261229/build.py',builder)
for k in ['once.py','touch.mjs','future-check.patch']:checked('checks/k-mirror-three-web-20261230/'+k,x/k)
assert not driver.exists() and not (work/'build.json').exists()
d=work/'web1';ref=w/'web1'
r=read(work/'source.json')
assert r==read(Path(__file__).resolve().parent/'source.json')
assert h(work/'front-on-journals.patch')==r['patch']
assert h(work/'flags.json')==h(w/'flags.json')=='c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1'
j=read(d/'proof.json');a=read(ref/'proof.json')
stock=inventory(w/'coach');src=inventory(work/'coach')
assert j['source']==digest(src)==r['states']['combined'] and j['sourceFiles']==len(src)==870
assert j['pins']==len(lib.verify(src)['files'])==96 and j['typecheck']
assert a['source']==digest(stock)==r['states']['stock'] and a['manifest']==r['originalManifest']!=j['manifest']
for k in ('entries','identicalAssets','storage','rejected','runtime','effective','flagsAdded','typecheck'):assert j[k]==a[k],k
assert not j['flagsAdded'] and j['effective']==57 and j['verified'][-1]=='OK 101 '+j['manifest']
obs=read(d/'observed.json');old=read(ref/'observed.json')
assert obs.keys()==old.keys() and {k for k in old if old[k]!=obs[k]}=={'transformedMain'}
assert obs['reachable']==obs['chunks']==29 and obs['mainVisits']==1
assert obs['transformedMain']=='6cbad8862393df5c01761ebdd5f434461f92e182f3dad54e60fbc6ea8b7602f2'
assert h(d/'observed.json')=='93ffd64a18bb4acece1d0fad05c87780ea06636131bd0db242c9667d2330bcb2'
web=d/'runner/web';files=inventory(web);before=inventory(ref/'runner/web');assets=inventory(f/'public')
assert len(assets)==70 and len(files)==len(before)==101 and assets.items()<=files.items() and assets.items()<=before.items()
assert all((web/k).samefile(f/'webA/runner/web'/k) for k in assets)
assert (d/'runner/play.mjs').read_bytes()==(ref/'runner/play.mjs').read_bytes().replace(a['manifest'].encode(),j['manifest'].encode())
assert h(d/'runner/play.mjs')==j['launcher']
assert h(w/'delivery'/read(w/'signed.json')['apk'])==r['origApk']
bundle=''.join(b.decode() for n,b in files.items() if n.endswith('.js'))
for word in ['沿北壁寻露','沿林径看双鸮','沿金环看偃松','返回风语草原','六境游记','请先停靠','m02-riding','上车','下车','贯星直刺']:assert word in bundle,word
byPath=sum(v==before.get(k)for k,v in files.items())
data=dict(base=r['base'],patch=r['patch'],source=j['source'],builder=h(builder),
 sourceFiles=len(src),delta=sorted(r['delta']),baseline=a['manifest'],manifest=j['manifest'],manifestFile=h(d/'manifest.json'),
 verify=j['verified'][-1],pins=j['pins'],tsc=j['typecheck'],storage=j['storage'],rejected=j['rejected'],flags=57,flagsAdded=[],
 observed=h(d/'observed.json'),main=obs['transformedMain'],chunks=29,byPath=byPath,files=len(files),assetsLinked=len(assets),
 runtime=j['runtime'],launcher=j['launcher'],index=sha(files['index.html']),unchangedApk=r['origApk'],android='NOT RUN',release=False)
driver.mkdir()
(driver/'touch.mjs').write_bytes((x/'touch.mjs').read_bytes())
for opt in [['--check'],[]]:
 subprocess.run(['git','apply','--no-index','--whitespace=error',*opt,x/'future-check.patch'],cwd=driver,check=True)
assert h(driver/'touch.mjs')=='36d8eb24096d4690ddf6a88f647afe98ab05611b05513ca6732fe8aba7ef7ae5'
pin='02d3fd5708ba28a848ef3d2c7787b98c26da36ea021b48cf8eef5d663ad83abc'
once=(x/'once.py').read_text()
assert once.count(pin)==1
(work/'build.json').write_text(json.dumps(data,indent=2)+'\n')
(driver/'once.py').write_text(once.replace(pin,h(work/'build.json')))
print(j['verified'][-1],h(work/'build.json'),h(driver/'once.py'))
