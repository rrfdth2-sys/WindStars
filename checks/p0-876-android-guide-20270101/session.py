"""Link validated Android project assets into a disposable CPU-only DOM harness."""
from bind import *
root,stage,session=map(lambda p:Path(p).resolve(),sys.argv[1:4])
r,proj=load(root)
ref.new_output(session)
session.mkdir()
meta=r.read(stage/'handoff/android.json')
assert meta['web']==r.read(stage/'mobile.json')['manifest']
assert meta['source']==r.read(stage/'source.json')['canonical']
source=stage/'handoff/AndroidProject/app/src/main/assets'
assert r.manifest(r.by(source))==meta['web']
for k,v in r.by(source).items():
    p=session/'web'/safe(k)
    p.parent.mkdir(parents=True,exist_ok=True)
    os.link(source/k,p)
for k in ('dom.json','package.json'):put(session/k,(stage/'mobile/build'/k).read_bytes())
adapt='windstars.content.1.drybank876-trace'+meta['app'][-1]
put(session/'env.mjs',swap((root/'qa/trace/qa/env.mjs').read_bytes(),[('windstars.content.1.mirror-perf-127k',adapt),('assets/index-7VF0IE2q.css','assets/index-DEWQLl1Z.css')]))
print('Checked',meta['recorder'],meta['web'])
