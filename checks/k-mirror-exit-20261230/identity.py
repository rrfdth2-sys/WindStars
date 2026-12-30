"""Read-only comparison. No builds, inputs, package writes or key access."""
from pathlib import Path
import hashlib,sys,json,subprocess
assert __debug__
w,em,src,b,ref=map(lambda x:Path(x).resolve(),sys.argv[1:])
def sha(data):return hashlib.sha256(data).hexdigest()
def read(p):return json.loads(p.read_bytes())
assert sha((em/'prepare.py').read_bytes())=='05a15ccf34a5e0d9e5ccc9add352e034987d18c100fbb5c82b996010535723db'
sys.path.insert(0,str(em))
from prepare import check,digest,inventory
a,c=check(w/'coach'),check(src)
assert len(a)==len(c)==861 and a.keys()==c.keys()
assert [k for k in a if a[k]!=c[k]]==['src/perf-travel.ts']
assert digest(a)=='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
assert digest(c)=='2922a1726a93b953ae36c0bb5405dcc22dc75a86f597f551da5016b95c39c4d2'
def test(root,h,manifest):
 p=root/'web1'
 files=inventory(p/'runner/web')
 meta=read(p/'proof.json')
 assert meta['source']==h and meta['pins']==87 and meta['manifest']==manifest
 assert meta['effective']==57 and not meta['flagsAdded'] and meta['identicalAssets']==70
 assert len(files)==len(read(p/'manifest.json'))==101
 assert {k:sha(v)for k,v in files.items()}=={item['name']:item['sha256']for item in read(p/'manifest.json')}
 assert subprocess.check_output(['node','play.mjs','--verify'],cwd=p/'runner',text=True).strip()=='OK 101 '+manifest
 assert inventory(ref/'public').items()<=files.items()
 return files,read(p/'observed.json')['effective']
original='9c8b28240bb5d6fd607b879f7bce1aa63c57dcf2f8ad8165c42999d607e255ff'
web='867970f517a49d5e4f1ed5514ffd1f33aea1cd527fc5aafe041f4c3e7507b120'
x,i=test(w,digest(a),original)
z,j=test(b,digest(c),web)
assert len(i)==57 and i==j and len(inventory(ref/'public'))==70
assert i['VITE_WS_M02_PRIVATE_DRY_GROUND']==i['VITE_WS_M02_UNIFIED_RIDER_SPEED']=='1'
old=read(w/'signed.json')
assert sha((w/'delivery'/old['apk']).read_bytes())==old['sha256']=='6a990be8405edff03d64217997953863407b9178d3220b8c54fb6941e0e1f723'
assert sha((b/'web1/manifest.json').read_bytes())=='1edf6abd7c7048f3163af3dd4f99f20a50c3b22985a57159cfd628000fc62938'
files=['src/main.ts','src/map.ts','src/cartography/m02-world-ride.ts','src/cartography/m02-dry-step.ts',
 'src/cartography/m02-jade-mirror-entry.ts','src/cartography/rail-hold.ts','src/cartography/rail-cart.ts',
 'studio/examples/m02/mirror-lake.route.json','studio/examples/m02/silver-foothills.route.json']
print(json.dumps(dict(base='437291b92faa19561ae6b32c5e95fe442f11acd1',candidate='8f747ddfe7af4159ceeac52366982175184fffa7',
 source=[digest(a),digest(c)],sourceCount=len(a),onlyDifference='src/perf-travel.ts',web=[original,web],entriesPerBuild=len(z),
 publicIdentical=70,samePathsWithIdenticalBytes=sum(x.get(k)==v for k,v in z.items()),pins=87,flags=len(i),
 activation=dict(dryGround=True,riderSpeed=True),originalApkUnchanged=old['sha256'],unchanged={k:sha(c[k]) for k in files}),
 ensure_ascii=False,indent=2))
