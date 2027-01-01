"""Disposable QA. Pin the actual W01 ZIP before checking its code without loading the game."""
from pathlib import Path
import hashlib,json,os,subprocess,sys,tempfile,zipfile
assert __debug__
os.umask(0o077)
h=lambda b:hashlib.sha256(b).hexdigest()
zipname='WindStars-K876-DryBank-Windows-Trace-Private-20270101'
here=Path(__file__).resolve().parent
def prepare(zp,folder):
    assert zp.stat().st_size==19835058
    assert h(zp.read_bytes())=='ab3f017068bf1bbd0a067d23b1dd5db04d3dbf1d9d7694d9959d13dc2bc88b51'
    with zipfile.ZipFile(zp) as z:
        assert len(z.infolist())==len(set(z.namelist()))==156
        assert sum(e.file_size for e in z.infolist())==41744545
        manifest=z.read(zipname+'/SHA256SUMS')
        assert h(manifest)=='73f1416d8a494e424c6c77334317aeb82c5f36ea13ebd5ee9ba7097f78df5772'
        expected={row.split('  ',1)[1]:row.split('  ',1)[0]for row in manifest.decode().splitlines()}
        assert len(expected)==155
        for k,digest in [*expected.items(),('SHA256SUMS',h(manifest))]:
            assert not Path(k).is_absolute() and '..' not in Path(k).parts and '\\' not in k
            content=z.read(zipname+'/'+k)
            assert h(content)==digest
            dst=folder/k
            dst.parent.mkdir(parents=True,exist_ok=True)
            with dst.open('xb')as f:f.write(content)
        return expected
def test(root,prior,frame):
    original=prepare(Path(sys.argv[1]),root)
    def run(*args):
        return subprocess.check_output(['node',*map(str,args)],cwd=here,timeout=40).decode()
    assert run('w01-spans.mjs').startswith('node w01-spans.mjs --check')
    receipt=json.loads(run('w01-spans.mjs','--check',root))
    assert receipt['members']==155 and receipt['stockWeb']==101
    if prior is None:
        print(json.dumps(receipt,indent=1));return
    result=json.loads(run('contract.mjs',root,prior,frame))
    for k,digest in original.items():assert h((root/k).read_bytes())==digest
    assert h((root/'SHA256SUMS').read_bytes())==receipt['pin']['manifest']
    print(json.dumps(dict(stock=receipt,unchanged=156,contract=result),ensure_ascii=False,indent=1))
if __name__=='__main__':
    arg=sys.argv[2:]
    if not arg:arg=[here.parent/'p0-876-drybank-rail-structure-20270101/frame-audit.mjs',here.parent/'p0-876-drybank-frame-cpu-20270101/A1.gz.b64']
    if arg==['--pins-only']:arg=[None,None]
    assert len(arg)==2
    with tempfile.TemporaryDirectory(prefix='w01-s1-') as d:
        test(Path(d),*arg)
