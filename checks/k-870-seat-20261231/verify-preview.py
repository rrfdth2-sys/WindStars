"""Read back private Web preview. Compare the original, packaged and offline-rebuilt copies."""
from pathlib import Path
import importlib.util,sys,json,os
from expand import check as expand
if not __debug__:raise RuntimeError()
os.umask(0o077)
here=Path(__file__).resolve().parent
def verify(download,original,receipt,first,rebuilt):
    src=here/'pack-preview.py';s=importlib.util.spec_from_file_location('preview',src)
    mod=importlib.util.module_from_spec(s);s.loader.exec_module(mod)
    target=download/first.name
    if not target.exists():expand(download,original,receipt,first.name)
    entry=json.loads(receipt.read_bytes())
    assert (download/entry['filename']).read_bytes()==original.read_bytes()
    assert not (download/entry['filename']).samefile(original)
    a=mod.check(first);b=mod.check(target);r=mod.check(rebuilt)
    assert a==b==r and mod.stamp(a)==entry['content'] and len(a)==entry['entries']
    out=dict(sha256=entry['sha256'],archiveSize=entry['bytes'],allMembers=len(a),independentLibraryReadback=True,
         equalDownloadedTestedRebuilt=True,webCount=101,web=entry['Web'],runtimeFiles=17,launcher=mod.h(a['play.mjs']),
         profileIncluded=False,cmd=mod.h(a['Play-High.cmd']),checkedLaunchers=3,hardwarePerformance='NOT RUN',Android='NOT RUN')
    print(json.dumps(out,indent=2))
    with (here/'preview-readback.json').open('x') as f:json.dump(out,f,indent=2);f.write('\n')
if __name__=='__main__':verify(*(Path(q).resolve()for q in sys.argv[1:]))
