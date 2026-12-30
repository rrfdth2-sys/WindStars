"""Compile just the Web resource tree for a private, isolated landing check. No Android build."""
from pathlib import Path
import hashlib,json,os,shutil,subprocess,sys
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
work,perf,coach,builder,ref,out=[Path(x).resolve()for x in sys.argv[1:]]
assert not out.exists() and shutil.disk_usage(out.parent).free>1024**3
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p):return json.loads(p.read_bytes())
assert sha(builder)=='6e7d609d5973b0c2f2be51ea4a70f2582a4aaf4d53795c57ae3696d3276de224'
assert sha(perf/'prepare.py')=='05a15ccf34a5e0d9e5ccc9add352e034987d18c100fbb5c82b996010535723db'
assert sha(here/'landing.patch')=='ade820f5846aa2daa62121760c80c5c52fd513972a3e10a6470bb82e2b127920'
sys.path.insert(0,str(perf))
from prepare import digest,check,inventory
a=check(work/'coach');b=check(coach)
assert digest(a)=='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
assert digest(b)=='2922a1726a93b953ae36c0bb5405dcc22dc75a86f597f551da5016b95c39c4d2'
assert len(a)==len(b)==861 and a.keys()==b.keys() and [k for k in a if a[k]!=b[k]]==['src/perf-travel.ts']
assert sha(work/'flags.json')=='c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1'
receipt=read(work/'signed.json');old=work/'delivery'/receipt['apk']
assert sha(old)==receipt['sha256']=='6a990be8405edff03d64217997953863407b9178d3220b8c54fb6941e0e1f723'
out.mkdir()
(out/'coach').symlink_to(coach,target_is_directory=True)
(out/'flags.json').write_bytes((work/'flags.json').read_bytes())
src=work/'web1';dest=out/'web1'
subprocess.run([sys.executable,'-B',builder,ref/'Four',out,ref/'inputs',ref/'public',ref/'ref',ref/'webA/runner',dest],check=True)
i,j=read(src/'proof.json'),read(dest/'proof.json')
assert j['source']==digest(b) and i['source']==digest(a)
assert all(i[k]==j[k]for k in ['sourceFiles','pins','entries','storage','typecheck','identicalAssets','effective','runtime','flagsAdded'])
assert not j['flagsAdded'] and j['pins']==87 and j['identicalAssets']==70 and j['effective']==57
assert read(src/'observed.json')['effective']==read(dest/'observed.json')['effective']
base=inventory(src/'runner/web');proposed=inventory(dest/'runner/web')
public=inventory(ref/'public')
assert len(base)==len(proposed)==101 and public.items()<=base.items() and public.items()<=proposed.items()
assert check(work/'coach')==a and check(coach)==b and sha(old)==receipt['sha256']
common=set(base.values())&set(proposed.values())
assert len(common)>=70 and i['manifest']!=j['manifest']
info=dict(original=digest(a),candidate=digest(b),only='src/perf-travel.ts',originalApkUnchanged=sha(old),originalWeb=i['manifest'],web=j['manifest'],
 public=len(public),entries=len(proposed),byteIdenticalByPath=sum(v==base.get(k) for k,v in proposed.items()),uniqueCommonContents=len(common),
 pins=j['pins'],effective=j['effective'],storage=j['storage'],rejectedEarly=j['rejected'],tsc=j['typecheck'],verify=j['verified'][-1],
 manifestFile=sha(dest/'manifest.json'),index=sha(dest/'runner/web/index.html'),signed=False)
(out/'summary.json').write_text(json.dumps(info,indent=2)+'\n')
print(json.dumps(info))
