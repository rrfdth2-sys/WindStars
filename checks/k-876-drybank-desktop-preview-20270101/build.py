"""One exact offline production build, with an independent rollback and source comparison."""
import json,sys,os,importlib.util,subprocess,hashlib,re
from pathlib import Path
if not __debug__:raise SystemExit('enable assertions')
os.umask(0o077)
here=Path(__file__).resolve().parent
kit,public,w=map(lambda x:Path(x).resolve(),sys.argv[1:])
job=w/'candidate'
code=job/'coach'
patch=here/'preview.patch'
builder=kit/'tools/build128.py'
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
assert sha(builder)=='6e7d609d5973b0c2f2be51ea4a70f2582a4aaf4d53795c57ae3696d3276de224'
assert sha(patch)=='2d7f789049a30340bd2286cf82bb060e66d40bd9952e8a9b8087acf823f7dab7'
s=importlib.util.spec_from_file_location('prod',builder)
x=importlib.util.module_from_spec(s);s.loader.exec_module(x)
inputs=x.read(w/'inputs.json')
stock=inputs['players']['DryBank']
app=w/'DryBank'
original=x.inventory(app/'web')
assert x.manifest(original)==stock['web']
assert x.catalog(original)==x.read(w/'expected/manifest.json')
assert x.manifest(x.inventory(public))==inputs['art']
assert sha(job/'flags.json')=='c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1'
before=x.inventory(code)
assert x.digest(before)==stock['source']
name='src/core/manage.ts'
def apply(reverse=False):
 args=['git','apply','--no-index','--whitespace=error']+(['-R']if reverse else [])
 for sub in [['--check'],[]]:subprocess.run(args+sub+[patch],cwd=code,check=True)
apply()
after=x.inventory(code)
assert before.keys()==after.keys()and [k for k in after if after[k]!=before[k]]==[name]
assert x.sha(after[name])=='4e3af22f5ef72899e083e023ea6f87e966097b9bd89a1876bde9b2d7b9e2d8a3'
apply(True);assert x.inventory(code)==before
apply();assert x.inventory(code)==after
print('Verified single delta, rollback and reapplication',x.digest(after),flush=True)
out=w/'production'
x.build(kit/'Four',job,kit/'inputs',public,kit/'ref',w/'reference',out)
proof=x.read(out/'proof.json')
assert proof['source']==x.digest(after)and proof['sourceFiles']==876 and proof['pins']==102 and proof['effective']==57
assert proof['entries']==101 and proof['identicalAssets']==70 and not proof['flagsAdded']
assert proof['typecheck']and proof['storage']==30 and proof['rejected']==6
assert sha(out/'observed.json')==sha(w/'expected/observed.json')
runner=out/'runner'
web=x.inventory(runner/'web')
assert x.manifest(web)==proof['manifest']!=stock['web']
assert x.inventory(runner/'runtime')==x.inventory(app/'runtime')
assert x.inventory(app/'web')==original and x.inventory(code)==after
def entry(data):return re.search(rb'src="\./(assets/index-[\w-]+\.js)"',data['index.html']).group(1).decode()
def names(d):return {re.sub(r'-[\w-]{8}\.js$','.js',k):k for k in d}
a=names(original);b=names(web)
assert len(a)==len(b)==101 and a.keys()==b.keys()
changed=[]
for tag,k in sorted(a.items()):
 v=b[tag]
 if k!=v or original[k]!=web[v]:
  assert tag=='index.html'or tag.startswith('assets/') and tag.endswith('.js')
  changed.append(dict(source=k,target=v,prior=x.sha(original[k]),now=x.sha(web[v]),oldBytes=len(original[k]),newBytes=len(web[v])))
assert entry(web)!=entry(original)
assert x.inventory(public).items()<=web.items()
result=dict(before=stock['source'],priorWeb=stock['web'],source=proof['source'],manifest=proof['manifest'],index=entry(web),oldIndex=entry(original),
            sourceChanges=[name],sourceFiles=len(after),oldManage=x.sha(before[name]),manage=x.sha(after[name]),patch=sha(patch),reverse=True,
            fixedCount=101-len(changed),changed=changed,observer=sha(out/'observed.json'),builder=sha(builder),flags=sha(job/'flags.json'),
            checks={k:proof[k]for k in ('effective','pins','entries','storage','rejected','typecheck','identicalAssets','runtime','flagsAdded')})
x.save(w/'build.json',result)
print('DELTA',len(changed),result['source'],result['manifest'],flush=True)
