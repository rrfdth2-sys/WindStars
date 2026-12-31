from pathlib import Path
import hashlib,json,sys,zipfile
folder,original,receipt=map(Path,sys.argv[1:])
q=json.loads(receipt.read_bytes())
fresh=folder/q['name']
assert fresh!=original and not fresh.samefile(original)
assert fresh.stat().st_size==q['bytes'] and fresh.read_bytes()==original.read_bytes() and hashlib.sha256(fresh.read_bytes()).hexdigest()==q['sha256']
top=folder/fresh.stem
assert not top.exists()
with zipfile.ZipFile(fresh) as z:
 assert z.testzip()==None and len(z.namelist())==len(set(z.namelist()))==q['entries']
 for x in z.infolist():
    assert x.filename.startswith(fresh.stem+'/') and '..' not in Path(x.filename).parts and '\\' not in x.filename and (x.external_attr>>16)&0o170000!=0o120000
 z.extractall(folder)
print('Fresh archive matched',q['sha256'],q['entries'],flush=True)
