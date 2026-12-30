"""Re-use the original build.py and its hard-linked public assets, no Android or package."""
from pathlib import Path
import hashlib,json,sys,os,shutil,subprocess
assert __debug__
os.umask(0o077)
e,w,src,builder,f,out=map(lambda s:Path(s).resolve(),sys.argv[1:])
h=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
read=lambda p:json.loads(p.read_bytes())
assert h(e/'compose.py')=='1b5d1fbda4f5e3ab02fe716e0a4c4347570541b8b7ef1d3c7130ec9d5758829d'
assert h(e/'composition.json')=='48e657403cb9309159e5bbdc6e4deb7a28389db4076279a1add714738166ca8c'
assert h(builder)=='6e7d609d5973b0c2f2be51ea4a70f2582a4aaf4d53795c57ae3696d3276de224'
assert h(w/'flags.json')=='c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1'
assert not out.exists() and shutil.disk_usage(out.parent).free>1024**3
assert all(not out.is_relative_to(i) for i in [e,w,src,f])
sys.path.insert(0,str(e))
from compose import sha,digest,inventory,treeCheck,verify
treeCheck('stock',w/'coach')
treeCheck('joint',src)
stock=inventory(w/'coach');joint=inventory(src);c=read(e/'composition.json')
delta={k:dict(before=sha(stock[k]) if k in stock else None,after=sha(v))for k,v in joint.items()if stock.get(k)!=v}
assert stock.keys()<=joint.keys() and delta==c['changed']
assert verify(joint)['files']=={k:sha(joint[k]) for k in verify(joint)['files']}
ref=w/'web1'
archive=read(w/'signed.json');apk=w/'delivery'/archive['apk']
assert h(apk)==archive['sha256']==c['baselineOnly']['apkSha256']
out.mkdir()
(out/'coach').symlink_to(src,target_is_directory=True)
(out/'flags.json').write_bytes((w/'flags.json').read_bytes())
d=out/'web1'
subprocess.run([sys.executable,'-B',builder,f/'Four',out,f/'inputs',f/'public',f/'ref',f/'webA/runner',d],check=True)
j=read(d/'proof.json');a=read(ref/'proof.json')
assert j['source']==digest(joint) and j['sourceFiles']==870 and j['pins']==96 and j['typecheck']
assert a['source']==digest(stock) and a['manifest']==c['baselineOnly']['web'] and a['manifest']!=j['manifest']
for k in ('entries','identicalAssets','storage','rejected','runtime','effective','flagsAdded','typecheck'):assert j[k]==a[k],k
assert not j['flagsAdded'] and j['effective']==57 and j['verified'][-1]=='OK 101 '+j['manifest']
obs=read(d/'observed.json')
assert obs==read(ref/'observed.json') and obs['reachable']==obs['chunks']==29
assert obs['mainVisits']==1 and obs['transformedMain']==read(e/'adapter.json')['transform']['transformed']
web=d/'runner/web';files=inventory(web);before=inventory(ref/'runner/web');assets=inventory(f/'public')
assert len(assets)==70 and len(files)==len(before)==101 and assets.items()<=files.items() and assets.items()<=before.items()
assert all((web/k).samefile(f/'webA/runner/web'/k) for k in assets)
assert (d/'runner/play.mjs').read_bytes()==(ref/'runner/play.mjs').read_bytes().replace(a['manifest'].encode(),j['manifest'].encode())
assert inventory(src)==joint and inventory(w/'coach')==stock and h(apk)==archive['sha256']
assert all(k in ''.join(b.decode()for n,b in files.items() if n.endswith('.js'))for k in ['沿北壁寻露','沿林径看双鸮','沿金环看偃松','返回风语草原','六境游记','请先停靠'])
byPath=sum(v==before.get(k) for k,v in files.items())
data=dict(base='3771d1c9562b010e76c44aed9769e1072a7faaa5',patch=c['jointPatch'],source=j['source'],builder=h(builder),
 sourceFiles=len(joint),delta=sorted(delta),baseline=a['manifest'],manifest=j['manifest'],manifestFile=h(d/'manifest.json'),verify=j['verified'][-1],
 pins=j['pins'],tsc=j['typecheck'],storage=j['storage'],rejected=j['rejected'],flags=j['effective'],flagsAdded=j['flagsAdded'],
 observedUnchanged=h(d/'observed.json'),main=obs['transformedMain'],chunks=obs['reachable'],byPath=byPath,
 files=len(files),assetsLinked=len(assets),runtime=j['runtime'],launcher=j['launcher'],index=sha(files['index.html']),unchangedApk=h(apk),
 android='NOT RUN',release=False)
(out/'build.json').write_text(json.dumps(data,indent=2)+'\n')
print(j['verified'][-1],byPath,len(assets))
