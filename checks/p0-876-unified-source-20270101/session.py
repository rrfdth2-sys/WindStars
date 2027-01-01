"""Create disposable links to validated 101-entry Web output for CPU list tests only."""
from assemble import *
root,tree,session,drive=map(lambda p:Path(p).resolve(),sys.argv[1:5])
kind=sys.argv[5]
assert kind in ('pc','mobile')
r,proj=load(root)
ref.new_output(session)
session.mkdir()
stage=tree/kind/'build'
info=r.read(tree/(kind+'.json'))
ref.verify_input('Driving',drive)
css=ref.supplemental(drive)[CSSKEY]
files=ref.with_css(r.by(stage/'web')|r.by(root/'job/public'),css)
assert len(files)==101 and r.manifest(files)==info['manifest']
for k,v in files.items():
    src=(stage/'web'/k)if (stage/'web'/k).is_file()else root/'job/public'/k
    p=session/'web'/safe(k)
    p.parent.mkdir(parents=True,exist_ok=True)
    if k==ref.CSS:put(p,v)
    else:os.link(src,p)
assert r.by(session/'web')==files
for k in ('dom.json','package.json'):put(session/k,(stage/k).read_bytes())
base=(root/'qa/trace/qa/env.mjs').read_bytes()
if kind=='mobile':base=swap(base,[('windstars.content.1.mirror-perf-127k','windstars.content.1.drybank876-trace3')])
put(session/'env.mjs',base)
r.call(root,'node','--check',HERE/'world.mjs')
print(kind,'CPU list inputs verified',info['manifest'])
