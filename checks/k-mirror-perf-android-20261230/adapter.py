"""Adapt Four's published CPU-only host for input-only landing probes, no state injection."""
import hashlib,json,sys,subprocess
from pathlib import Path
from prepare import digest,sha,check
assert __debug__
src=Path(__file__).resolve().parent
work,ref,inp,dest=[Path(a).resolve() for a in sys.argv[1:]]
base=ref/'prepare.py'
assert sha(base.read_bytes())=='d334318cf0cf8ee3cc7f50737abb312d68acaaa3f009a9a5bca26b12deb81699'
assert sha((ref/'bindings.ts').read_bytes())=='ea77e3081bab138aac521721e37de9377bc120635a2057833976f4f2440bb5e0'
assert sha((ref/'native.mjs').read_bytes())=='e4804e031f731a69fd6441167442b405912f3099854932f3ce88e0f4d02debdb'
coach=work/'coach'
source=check(coach)
proof=json.loads((work/'web1/proof.json').read_bytes())
assert sha((work/'delivery'/json.loads((work/'signed.json').read_bytes())['apk']).read_bytes())==json.loads((work/'signed.json').read_bytes())['sha256']
assert proof['source']==digest(source)==json.loads((work/'applied.json').read_bytes())['mobile']
driver=work/(dest.name+'-driver')
driver.mkdir()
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
(driver/'prepare.py').write_text(script)
(driver/'bindings.ts').write_bytes((ref/'bindings.ts').read_bytes())
native=(ref/'native.mjs').read_text().split('const run=async')[0]+(src/('menu.mjs' if dest.name.startswith('menu')else 'probes.mjs')).read_text()
(driver/'native.mjs').write_text(native)
(driver/'empty').write_bytes(b'')
subprocess.run([sys.executable,'-B',driver/'prepare.py',coach,work/'web1/observed.json',inp,work/'web1/runner',dest,driver/'empty'],check=True)
