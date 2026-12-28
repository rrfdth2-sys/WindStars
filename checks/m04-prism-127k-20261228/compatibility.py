"""Check local permissions, complementary patch order, and old menu fixtures on copies."""
from pathlib import Path
from probe import here,rootsha,prior,sha
import sys,json,shutil,subprocess,os
assert __debug__
q,t,prev,raw,landing,work=map(lambda s:Path(s).resolve(),sys.argv[1:])
os.umask(0o077)
work.mkdir()
a=here/'prism.patch';b=landing/'landing.patch'
assert rootsha(q/'coach')==prior and rootsha(t/'coach')==json.loads((here/'stage.json').read_text())['candidate']
assert sha(b)=='768ea3231e387f8dc6c4d581fb6724cd10a550a735714e0c379ef9db51922328'
def combo(label,first,second):
 x=work/label
 shutil.copytree(q/'coach',x,symlinks=True)
 for p in (first,second):subprocess.run(['git','apply','--no-index','--whitespace=error-all',p],cwd=x,check=True)
 source=rootsha(x)
 pins=json.loads((x/'tools/m04-69.mjs').read_text().split('const proof=',1)[1].split('\nfunction attachRidge',1)[0])['files']
 assert len(pins)==83 and all(sha(x/k)==v for k,v in pins.items())
 for p in (second,first):subprocess.run(['git','apply','--no-index','--reverse',p],cwd=x,check=True)
 assert rootsha(x)==prior
 return source
ab=combo('a',a,b)
assert combo('b',b,a)==ab
for filename in ('menu.cjs','tea-xyz.csv.gz'):shutil.copyfile(prev/filename,work/filename)
shutil.copyfile(here/'stage.json',work/'stage.json')
res=json.loads(subprocess.check_output(['node',work/'menu.cjs',q/'coach',t/'coach',raw/'field-habitat-v1/districts.json',raw/'flora.json'],cwd=work))
assert res==json.loads((prev/'menu.json').read_text())
print(json.dumps(dict(menu=res,menuSource=sha(work/'menu.cjs'),other=sha(b),combinedSource=ab,bothOrders=True,combinedPins=83,rollback=prior,scope='Combined source only. No linked runtime test or merge.'),indent=1))
