"""Create & independently re-open a reviewed offline web showcase. No editor
assets, signing keys, server files or unapproved models enter web/."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import argparse, hashlib, json, subprocess, sys, tempfile

parser=argparse.ArgumentParser()
parser.add_argument("delivery",type=Path)
parser.add_argument("destination",type=Path)
args=parser.parse_args()
data=json.loads((args.delivery/"delivery.json").read_text("utf-8"))
if data.get("kind")!="standalone-core-web": raise ValueError("Expected a compiled core delivery")
blobs={}
for filename,sha in data["compiled"]["tree"].items():
    if filename.startswith("/") or ".." in Path(filename).parts or "\\" in filename: raise ValueError("Unsafe path")
    p=args.delivery/"web"/filename
    if not p.is_file() or p.is_symlink(): raise ValueError("Missing verified asset")
    b=p.read_bytes()
    if hashlib.sha256(b).hexdigest()!=sha: raise ValueError("Altered game asset: "+filename)
    blobs["web/"+filename]=b
blobs["delivery.json"]=(args.delivery/"delivery.json").read_bytes()
for name in ["Start.py","README.txt","Start-Windows.cmd","Start-Mac.command"]:
    first=next((s.get("id") for s in data["showcase"] if s.get("study") is True),None)
    guidance={"selenite-west-study":"West.txt","windstars-underground-review":"FullMine.txt"}
    chosen=guidance.get(first,"Mine.txt") if name=="README.txt" and first else name
    raw=(Path(__file__).parent/"showcase"/chosen).read_bytes()
    blobs[name]=raw.replace(b"\r\n",b"\n").replace(b"\n",b"\r\n") if name.endswith(".cmd") else raw
args.destination.parent.mkdir(parents=True,exist_ok=True)
with ZipFile(args.destination,"x",compression=ZIP_DEFLATED) as z:
    for name,data in sorted(blobs.items()):
        info=ZipInfo(name,(2026,12,13,12,29,2))
        info.external_attr=(0o100755 if name.endswith(".command") else 0o100644)<<16
        z.writestr(info,data,compress_type=ZIP_DEFLATED,compresslevel=7)
with tempfile.TemporaryDirectory() as d, ZipFile(args.destination) as z:
    if z.testzip() or set(z.namelist())!=set(blobs): raise ValueError("ZIP verification failed")
    for name,data in blobs.items():
        if z.read(name)!=data: raise ValueError("ZIP altered files")
    z.extractall(d)
    subprocess.run([sys.executable,"Start.py","--check"],cwd=d,check=True)
print(args.destination.name,args.destination.stat().st_size,hashlib.sha256(args.destination.read_bytes()).hexdigest())
