"""Verify the independently downloaded archive and expand it into a fresh directory."""
from pathlib import Path
import hashlib,json,sys,zipfile,os
if not __debug__:raise RuntimeError()
os.umask(0o077)
def check(download,original,receipt,prefix):
    record=json.loads(receipt.read_bytes())
    name=record['filename'];fresh=download/name
    assert fresh!=original and not fresh.samefile(original)
    assert fresh.stat().st_size==record['bytes'] and fresh.read_bytes()==original.read_bytes()
    assert hashlib.sha256(fresh.read_bytes()).hexdigest()==record['sha256']
    assert not (download/prefix).exists()
    with zipfile.ZipFile(fresh) as z:
        assert z.testzip() is None and len(z.namelist())==len(set(z.namelist()))==record['entries']
        for f in z.infolist():
            assert f.filename.startswith(prefix+'/') and '..' not in Path(f.filename).parts and '\\' not in f.filename and ':' not in f.filename
            assert (f.external_attr>>16)&0o170000!=0o120000
        z.extractall(download)
    print('Independent ZIP verified',record['sha256'],record['entries'],flush=True)
if __name__=='__main__':check(*(Path(x).resolve() for x in sys.argv[1:4]),sys.argv[4])
