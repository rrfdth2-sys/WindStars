"""Run two short independent menu-only boundary controls using both input pins."""
from pathlib import Path
import os,sys,hashlib,json,shutil,subprocess
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
work,em,ref,inp,coach,out=map(lambda p:Path(p).resolve(),sys.argv[1:])
assert not out.exists() and shutil.disk_usage(out.parent).free>500*1024**2
sha=lambda b:hashlib.sha256(b).hexdigest()
def must(path,h):assert sha(path.read_bytes())==h,path.name
must(em/'prepare.py','05a15ccf34a5e0d9e5ccc9add352e034987d18c100fbb5c82b996010535723db')
must(em/'menu.mjs','9129941dba75a15b5a7d4ad29b4b6c8e5d43719131b72d275376c87de2e659d9')
must(em/'probes.mjs','79e19695ad9a2e2ca583738bda23bdbab65d83b8fa79b077d13a4b9f1ce2d6de')
must(em/'probes.json','b12b61df5697a450c8374f507aa883f8ab6cf843ba204656824b466c9679bd51')
base=ref/'prepare.py'
must(base,'d334318cf0cf8ee3cc7f50737abb312d68acaaa3f009a9a5bca26b12deb81699')
must(ref/'bindings.ts','ea77e3081bab138aac521721e37de9377bc120635a2057833976f4f2440bb5e0')
must(ref/'native.mjs','e4804e031f731a69fd6441167442b405912f3099854932f3ce88e0f4d02debdb')
sys.path.insert(0,str(em))
from prepare import check,digest
prior='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
candidate='2922a1726a93b953ae36c0bb5405dcc22dc75a86f597f551da5016b95c39c4d2'
root=work/'coach'
source=check(root)
proof=json.loads((work/'web1/proof.json').read_bytes())
assert len(source)==861 and digest(source)==proof['source']==prior
k='src/perf-travel.ts'
patch=here/'landing.patch'
must(patch,'ade820f5846aa2daa62121760c80c5c52fd513972a3e10a6470bb82e2b127920')
assert sha(source[k])=='e119de0a71b59954c24ea056f5b153d1cfcc078de9c63e2867c567fefbba873c'
after=check(coach)
assert digest(after)==candidate and source.keys()==after.keys() and [name for name in source if source[name]!=after[name]]==[k]
out.mkdir()
# Recreate the same public adapter as the diagnostic controls, pinning the candidate separately.
def adjust(data,key,value):
 assert data.count(key)==1,key
 return data.replace(key,value,1)
script=base.read_text()
for k,v in [('==857','==861'),
('701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae',proof['source']),
('c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06',proof['manifest']),
('647b797d0bbc33dfe15cd4480c93fc97de7715c207150233fbe2c34b4179c749',proof['launcher']),
('95f0230173cc990f558b3af24f7fdd143d7f13860d090be018577afee9b47d89',sha(source['src/main.ts'])),
('4cba592dfb6ba14e076c2403d1e59ba3df5ef3128e945e6b1c6a140aab3eea13',sha(source['tools/m04-69.mjs'])),
('Verified Four, 857','Verified private mobile input, 861'),
(" main=(root/'src/main.ts').read_text()",''' script=replace(script,".prepareV2Copy(localStorage,location.href)",'.prepareV2Copy((await mod("core/m02-save-scope")).localRailCandidateStorage(localStorage,"windstars.mirror-perf.127k."),location.href)')
 main=(root/'src/main.ts').read_text()''')]:
 script=adjust(script,k,v)
assert sha(script.encode())=='c5198f81493779442ca7583816fa96424ea8d248f963411654b1d9e9cdfc52cf'
menu=(em/'menu.mjs').read_text().split(' travel("L0","site-5")')[0]
menu=adjust(menu,'const atlas=()=>{const c=document.createElement("canvas");c.id="atlas";return c}',
 'const atlas=(...args)=>{const c=document.createElement("canvas");c.id="atlas";c.selectPoint=args.at(-1);return c}')
menu=adjust(menu,'rail.updateUI();tick(10)','rail.updateUI();tick(24)')
head=(ref/'native.mjs').read_text().split('const run=async')[0]
for tag,current in [('base',root),('optional',coach)]:
 prep=script
 if tag=='optional':
  prep=adjust(prep,prior,candidate)
  prep=adjust(prep,'Verified private mobile input','Verified CPU candidate input')
  assert sha(prep.encode())=='ffbf49a3615a6bba72a77e1b87e26711bdd902a1d7c11179c16b23d33c199fbc'
 driver=out/(tag+'-driver');driver.mkdir()
 (driver/'prepare.py').write_text(prep)
 (driver/'bindings.ts').write_bytes((ref/'bindings.ts').read_bytes())
 (driver/'empty').write_bytes(b'')
 (driver/'native.mjs').write_text(head+menu+(here/'land-edges.mjs').read_text())
 subprocess.run([sys.executable,'-B',driver/'prepare.py',current,work/'web1/observed.json',inp,work/'web1/runner',out/tag,driver/'empty'],check=True)
 assert check(root)==source and check(coach)==after
