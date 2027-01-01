"""Materialize only the exact desktop guide source in a fresh directory. No launcher or dependencies."""
from pathlib import Path
import hashlib,json,sys,os,tempfile
if not __debug__:raise SystemExit('enable assertions')
here=Path(__file__).resolve().parent
shared=here.parent/'p0-876-android-guide-20270101'
os.umask(0o077)
assert hashlib.sha256((shared/'target.py').read_bytes()).hexdigest()=='f92434fe0c985a485baa985e52f95cadb0f947b04063f50715257679984bf935'
sys.path.insert(0,str(shared))
from target import BASE,SEED,CHANGED,LIB,sha,files,dig,apply,put,fill
if len(sys.argv)!=4:raise SystemExit('usage: source.py CLEAN_TERRAIN_COACH PRIVATE_INPUTS NEW_SOURCE')
base,data,dest=[Path(v).absolute() for v in sys.argv[1:]]
assert not dest.exists()and not dest.is_symlink()and dest.parent.is_dir()
assert not any(dest.resolve().is_relative_to(p.resolve())for p in [base,data,here])
src=files(base,True)
assert len(src)==876 and dig(src)==BASE
table=(data/'mounts.table').read_bytes()
seed=(data/'guide-seed.patch').read_bytes()
delta=(data/'guide.patch').read_bytes()
assert sha(seed)=='cd89b068e4d68874455d90ecfad138fa72623b01b307cc06ea71f44f74facc9c'
assert sha(delta)=='15052ff9ad58e314ca4fb6628d8ede21fae2fb8f6de307d38d541b7a9627fd8e'
assert sha(table)=='3eb7f15b3daccda7187c7293a1b2129aa7be9e7d3fd8cf1d8bb035fe3ae763e3'
with tempfile.TemporaryDirectory(dir=dest.parent)as tmp:
    s=apply(src,seed,Path(tmp))
    modified=apply(src,delta,Path(tmp))
    assert dig(s)==SEED and fill(s,table)==modified
assert len(modified)==878 and dig(modified)=='b06fcf9bc53447fcaf01e2b109c134edaf46a5cea001865d553abab5fb2828e8'
assert sorted(k for k in modified if modified[k]!=src.get(k))==CHANGED
assert sorted(k for k in modified if modified[k]!=s[k])==[LIB]
assert sha(table).encode()in modified[LIB] and b'PENDING_MOUNTS' not in modified[LIB]
dest.mkdir()
for k,b in modified.items():put(dest/k,b)
assert files(dest)==modified and files(base,True)==src
print(json.dumps(dict(original=dig(src),written=dig(modified),count=len(modified),patch=sha(delta),table=sha(table),verifiedBothWays=True),indent=1))
