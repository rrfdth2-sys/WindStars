"""One isolated continuation from the pinned Four CPU input adapter and Mirror K Perf menu."""
import hashlib,json,subprocess,sys,os,shutil,zipfile
from pathlib import Path
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
base,em,ref,inputs,dest=[Path(x).resolve() for x in sys.argv[1:]]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def rep(s,a,b):
 assert s.count(a)==1,a[:60]
 return s.replace(a,b)
def segment(s,a,b):
 i=s.index(a);return s[i:s.index(b,i+1)]
assert not dest.exists()and shutil.disk_usage(dest.parent).free>500*1024**2
assert sha(ref/'native.mjs')=='e4804e031f731a69fd6441167442b405912f3099854932f3ce88e0f4d02debdb'
assert sha(ref/'launch.jsonl')=='72f99edfa35f8475973fe322de287ff07834c632c7a5bd2fb94d1e3cab052ab2'
assert sha(ref/'bindings.ts')=='ea77e3081bab138aac521721e37de9377bc120635a2057833976f4f2440bb5e0'
assert sha(em/'menu.mjs')=='9129941dba75a15b5a7d4ad29b4b6c8e5d43719131b72d275376c87de2e659d9'
assert sha(em/'adapter.py')=='269237a04116ea3700e9026fdf7eb305973113918d6c7e30257c5ab903336d53'
assert sha(em/'prepare.py')=='05a15ccf34a5e0d9e5ccc9add352e034987d18c100fbb5c82b996010535723db'
assert sha(ref/'prepare.py')=='d334318cf0cf8ee3cc7f50737abb312d68acaaa3f009a9a5bca26b12deb81699'
sys.path.insert(0,str(em))
from prepare import check,digest
source='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
assert digest(check(base/'coach'))==source
assert sha(base/'web1/observed.json')=='2fd47e4c1c44ae7b571284a1d06189bfdba6d1ecc42419a2924857138be6fb01'
receipt=json.loads((base/'signed.json').read_bytes());apk=base/'delivery'/receipt['apk']
assert sha(apk)==receipt['sha256']=='6a990be8405edff03d64217997953863407b9178d3220b8c54fb6941e0e1f723'
manifest='9c8b28240bb5d6fd607b879f7bce1aa63c57dcf2f8ad8165c42999d607e255ff'
web=base/'web1/runner/web'
with zipfile.ZipFile(apk) as z:
 names={v[7:]for v in z.namelist()if v.startswith('assets/')}
 assert len(names)==101 and names=={p.relative_to(web).as_posix()for p in web.rglob('*')if p.is_file()}
 assert all(z.read('assets/'+k)==(web/k).read_bytes()for k in names)
driver=dest.parent/(dest.name+'-driver');driver.mkdir()
# Recreate the exact private adapter from versioned code. Never touch the original tree.
prep=(ref/'prepare.py').read_text()
for old,new in [('==857','==861'),
 ('701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae',source),
 ('c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06',manifest),
 ('647b797d0bbc33dfe15cd4480c93fc97de7715c207150233fbe2c34b4179c749',sha(web.parent/'play.mjs')),
 ('95f0230173cc990f558b3af24f7fdd143d7f13860d090be018577afee9b47d89',sha(base/'coach/src/main.ts')),
 ('4cba592dfb6ba14e076c2403d1e59ba3df5ef3128e945e6b1c6a140aab3eea13',sha(base/'coach/tools/m04-69.mjs')),
 ('Verified Four, 857','Verified private mobile input, 861'),
 (" main=(root/'src/main.ts').read_text()",''' script=replace(script,".prepareV2Copy(localStorage,location.href)",'.prepareV2Copy((await mod("core/m02-save-scope")).localRailCandidateStorage(localStorage,"windstars.mirror-perf.127k."),location.href)')
 main=(root/'src/main.ts').read_text()''')]:
 prep=rep(prep,old,new)
(driver/'prepare.py').write_text(prep)
assert sha(driver/'prepare.py')=='c5198f81493779442ca7583816fa96424ea8d248f963411654b1d9e9cdfc52cf'
(driver/'bindings.ts').write_bytes((ref/'bindings.ts').read_bytes())
menu=segment((em/'menu.mjs').read_text(),'// Exact production menu callbacks',' const evidence=')
menu=rep(menu,'const atlas=()=>{const c=document.createElement("canvas");c.id="atlas";return c}', 'const atlas=(...args)=>{const c=document.createElement("canvas");c.id="atlas";c.selectPoint=args.at(-1);return c}')
native=(ref/'native.mjs').read_text()
native=rep(native,'beforeArm,book})','beforeArm,book,mod,land})')
native=rep(native,'701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae',source)
native=rep(native," case 'aligned':", """ case 'reseated':return rail.mounted()&&lift()?.rider&&d.m02Station===low.id&&stop(shaft.home)&&lock('main')&&offered76('exit')
 case 'aligned':""")
native=rep(native,'const stamp76=',(here/'start.mjs').read_text().replace('/* MENU */',menu)+'\nconst stamp76=')
native=rep(native,"if(Date.now()-start76>21600000)", "if(Date.now()-start76>1800000)")
# Raw steps capture actual body, peer identity, station permissions, brake and legal actions.
native=rep(native,'identity:again76(),donor:',"""exit:offered76('exit'),upDown:offered76('lift'),parked:car()[2]===0,
   trackOrder:sha(JSON.stringify(trains().map(t=>t[0]))).slice(0,16),barrierClear:rail.perfTravelClear(),
   identity:again76(),donor:""")
(driver/'native.mjs').write_text(native)
subprocess.run([sys.executable,'-B',driver/'prepare.py',base/'coach',base/'web1/observed.json',inputs,web.parent,dest,here/'inputs.jsonl'],check=True)
