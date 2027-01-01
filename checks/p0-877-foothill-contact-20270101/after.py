"""Inspect actual source trees, installed material and both launchers after the runs."""
from pathlib import Path
import hashlib,sys,json,subprocess
assert __debug__
old,qa,public,walk=map(lambda p:Path(p).resolve(),sys.argv[1:])
root=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def check(root):
 return {p.relative_to(root).as_posix():p.read_bytes()for h in root.iterdir()if h.name!='node_modules'for p in ([h] if h.is_file()else h.rglob('*')) if p.is_file()}
def digest(data):
 h=hashlib.sha256()
 for k,v in sorted(data.items()):h.update(k.encode()+b'\0'+v+b'\0')
 return h.hexdigest()
def manifest(g):
 return sha(json.dumps([dict(name=k,bytes=len(b),sha256=sha(b))for k,b in sorted(g.items())],ensure_ascii=False,separators=(',',':')).encode())
def load(k):return json.loads((root/k).read_bytes())
I=load('identity.json')
assert I==json.loads(subprocess.check_output([sys.executable,'-B',str(root/'identity.py'),str(old)]))
a=check(old/'source/coach');b=check(qa/'source/coach')
S=load('dock-source.json');B=load('dock-build.json')
assert digest(a)==S['stock']==I['source'] and digest(b)==S['candidate']==B['source']
changes={k:[sha(a[k]) if k in a else None,sha(b[k])]for k in sorted(set(a)|set(b))if a.get(k)!=b.get(k)}
assert changes==S['changed'] and len(changes)==9
assert (old/'source/flags.json').read_bytes()==(qa/'source/flags.json').read_bytes()
assert b['src/world/rail-footing.ts']==(root/'live-footing.ts').read_bytes()
assert S['patch']==sha((root/'dock.patch').read_bytes())
subprocess.run(['git','apply','--reverse','--check','--no-index','--whitespace=error',str(root/'dock.patch')],check=True,cwd=qa/'source/coach')
orig=old/'WindStars-South-Coach-20270101'
trial=qa/'production/runner'
x=check(orig/'web');y=check(trial/'web');p=check(public)
assert manifest(x)==I['build']['manifest'] and manifest(y)==B['manifest']
assert len(x)==len(y)==101 and len(p)==70 and p.items()<=x.items() and p.items()<=y.items()
assert sha(y[I['build']['css']])==I['build']['cssSHA']
assert check(orig/'runtime')==check(trial/'runtime')
assert sha((trial/'play.mjs').read_bytes())==B['launcher']
index=next(k for k in y if k.startswith("assets/index-") and k.endswith(".js"))
assert sha(y[index])==load('pins-dock.json')['B']['main']
# build128.py assembles 31 generated inputs, the pinned walk.css and 70 public resources.
generated=check(qa/'production/web')
css=walk.read_bytes()
assert len(generated)==31 and generated.keys().isdisjoint(p)
assert sha(css)=='b99270039b3c72021364d5f138268beae98242d75c7ad03ae82980d6c664cfcd'
marker=b'  </head>'
assert generated['index.html'].count(marker)==1
generated['index.html']=generated['index.html'].replace(marker,b'    <style>'+css+b'</style>\n'+marker)
assert y==(generated|p)
assert x['index.html'].replace(I['build']['index'].encode(),index.encode())==y['index.html']
verify=subprocess.check_output(['node',str(trial/'play.mjs'),'--verify']).decode().strip()
assert verify=='OK 101 '+B['manifest']
print(json.dumps(dict(stock=digest(a),candidate=digest(b),stockWeb=manifest(x),candidateWeb=manifest(y),stockVerify=I['verification'],testVerify=verify,css=sha(y[I['build']['css']]),testIndex=index,testIndexSHA=sha(y[index]),commonPublic=manifest(p),unchangedArt=len(p),unchangedWeb=sum(x.get(k)==v for k,v in y.items()),commonRuntime=manifest(check(trial/'runtime')),flags=sha((qa/'source/flags.json').read_bytes()),untouched=len(a)-len(changes)+1,rollbackApplicable=True,htmlEqualExceptEntry=True),indent=1))
