"""Verify the private readback by identity and bytes, returning only non-identifying evidence."""
from baseline import *
from html.parser import HTMLParser
import base64,os,re
class Entry(HTMLParser):
    def __init__(self):
        super().__init__()
        self.refs=[];self.styles=[];self.inside=False;self.scripts=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='style':self.inside=True
        if tag=='script':self.scripts.append(a['src'])
        if tag in ['script','link'] and (name:=a.get('src') or a.get('href')) and not name.startswith('data:'):
            self.refs.append(name)
    def handle_data(self,s):
        if self.inside:self.styles.append(s)
    def handle_endtag(self,tag):
        if tag=='style':self.inside=False
def readback(folder,old,orig96,wasm):
    r=j(folder/'create-receipt.json');receipt=j(here/'zip.json')
    assert r['status']=='succeeded' and r['operation']=='create_library_file' and r['directory_id']=='personal-root:v1'
    assert r['file_name']==receipt['archive'] and r['file_id'] and r['library_file_id']
    a,b=(folder/q/r['file_name'] for q in ('delivery','readback'))
    assert not a.samefile(b) and not a.is_symlink() and not b.is_symlink()
    for p in (a,b):
        assert os.getxattr(p,'user.library-file-id').decode()==r['library_file_id']
        assert os.getxattr(p,'user.library-file-version').decode()==str(r['current_version_number'])
    assert a.read_bytes()==b.read_bytes() and h(b)==receipt['sha256']
    assert b.stat().st_size==r['file_size_bytes']==receipt['bytes']
    assert h(old)==j(here/'baseline.json')['zip'] and h(orig96)==j(here/'baseline.json')['archive96']
    def read(p):
        with ZipFile(p) as z:
            assert not z.testzip() and len(z.namelist())==123
            assert all(k.startswith(p.stem+'/') for k in z.namelist())
            return {k.split('/',1)[1]:z.read(k) for k in z.namelist()}
    left,right=read(old),read(b)
    assert sorted(left)==sorted(right) and sha(manifest(right))==receipt['inventory']
    assert sorted(k for k in left if left[k]!=right[k])==sorted(receipt['changed'])
    original=Entry();current=Entry()
    original.feed(left['web/index.html'].decode());current.feed(right['web/index.html'].decode())
    assert not original.styles and current.styles==[(here/'walk.css').read_text()]
    assert current.refs==original.refs and current.scripts==original.scripts and len(current.scripts)==1
    assert all(k.startswith('./assets/') and left['web/'+k[2:]]==right['web/'+k[2:]] for k in current.refs)
    # Six candidate identifier substrings are inside one encoded WASM module.
    # Compare all decoded bytes with the installed dependency and all bundled bytes with R8-96.
    key=next(k for k in right if 'rapier-wasm-' in k)
    raw=right[key]
    assert read(orig96)[key]==raw and sha(raw)=='39ad97eeb000b7faed71a38e1f9e9f793a2c112277493626d251349c126cd9e5'
    payload=re.search(br'[a-zA-Z0-9+/]{1024,}={0,2}',raw).group()
    module=base64.b64decode(payload,validate=True)
    assert module==wasm.read_bytes() and module.startswith(b'\0asm\x01\0\0\0')
    assert sha(module)=='ed77ae07ee0177f8128a4c2e3b4321b31ac8f424e7d894bbec2e7acc1d546447'
    assert len(re.findall(br'AKIA[A-Z0-9]{16}',payload))==6
    scan=right.copy();scan[key]=raw.replace(payload,module)
    assert not any(re.search(br'-----BEGIN (?:RSA |EC |OPENSSH |ENCRYPTED )?PRIVATE KEY-----|ghp_[a-zA-Z0-9]{32}|github_pat_[a-zA-Z0-9_]{55}|AKIA[A-Z0-9]{16}|sk-(?:proj-)?[a-zA-Z0-9_]{36,}',v) for v in scan.values())
    return dict(scope='Personal Library, new ZIP, exact saved revision retrieved separately. No IDs or accounts exported.',
        sameBytes=True,sameIdentity=True,version=r['current_version_number'],bytes=b.stat().st_size,sha256=h(b),members=len(right),
        inventory=sha(manifest(right)),identicalRefs=len(current.refs),CSS=sha(current.styles[0].encode()),
        unchangedRapier96=sha(raw),decodedWasmMatchesDependency=sha(module),decodedBytes=len(module))
if __name__=='__main__':print(json.dumps(readback(*map(Path,sys.argv[1:])),indent=2))
