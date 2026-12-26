"""Generate or independently replay just the isolated R20 runtime patch."""
from pathlib import Path
import argparse, difflib, hashlib, json, subprocess, tempfile
def digest(b):
    return hashlib.sha256(b).hexdigest()
def blob(b):
    return hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()
d=Path(__file__).resolve().parent
base=Path("reference")
src=Path("source")
names=["src/main.ts","src/cartography/m03-moon-walk.local.ts","src/cartography/m03-mirror-north.local.ts"]
p=argparse.ArgumentParser()
p.add_argument("out",type=Path)
p.add_argument("--make",action="store_true")
args=p.parse_args()
original={n.relative_to(base).as_posix():n.read_bytes() for n in base.rglob("*")
          if n.is_file() and "node_modules" not in n.parts}
assert len(original)==797
assert digest(original[names[0]])=="950f78f1ba228b864ea1bf771da105dfcb32258e2cdfafb29d666d1c447d7220"
assert {n for n,b in original.items() if (src/n).read_bytes()!=b}=={names[0]}
for n in ("src","studio","tools"):
    assert sorted(str(x.relative_to(src)) for x in (src/n).rglob("*") if x.is_file() and
                  str(x.relative_to(src)) not in original)==sorted(x for x in names[1:] if x.startswith(n+"/"))
amended={n:(src/n).read_bytes() for n in names}
assert blob(amended[names[-1]])=="a9992697989976ce34a96b710f46dba5c28e2055"
patch=d/"runtime.patch"
if args.make:
    chunks=[]
    for n,content in amended.items():
        a=original.get(n,b"")
        chunks.append(f"diff --git a/{n} b/{n}\n")
        if not a:
            chunks.append("new file mode 100644\n")
        chunks.append("index "+(blob(a) if a else "0"*40)+".."+blob(content)+(" 100644" if a else "")+"\n")
        chunks.extend(difflib.unified_diff(a.decode().splitlines(True),content.decode().splitlines(True),
                         "a/"+n if a else "/dev/null","b/"+n,n=3))
    with patch.open("x",encoding="utf8") as f:f.write("".join(chunks))
def check(cwd,*flags,success=True):
    proc=subprocess.run(["git","-c","core.autocrlf=false","apply","--whitespace=error-all",*flags,str(patch)],
                        cwd=cwd,capture_output=True)
    assert (proc.returncode==0)==success,proc.stderr[:500]
    return proc.returncode
with tempfile.TemporaryDirectory(dir="private") as tmp:
    root=Path(tmp)
    for n,b in original.items():
        f=root/n
        f.parent.mkdir(exist_ok=True,parents=True)
        f.write_bytes(b)
    inv=lambda:{f.relative_to(root).as_posix():f.read_bytes() for f in root.rglob("*") if f.is_file()}
    check(root,"--check")
    check(root)
    assert inv()=={**original,**amended}
    duplicate=check(root,"--check",success=False)
    check(root,"-R","--check")
    check(root,"-R")
    assert inv()==original
    assert root.exists()
result={"archive":"26b33bf6d49e63a65ec6a7366d24fec174cf86bd56b508af6a9cec0656665811",
        "actualEntry":"tools/m02-unified-web.mjs","sourceFiles":len(original),"replay":"exact",
        "patch":digest(patch.read_bytes()),"bytes":patch.stat().st_size,
        "before":{n:digest(original[n]) if n in original else None for n in names},
        "after":{n:digest(b) for n,b in amended.items()},
        "oldControllers":{n:digest(original[n]) for n in ("src/game.ts","src/physics.ts","src/controls.ts",
           "src/cartography/m02-world-ride.ts","src/cartography/m02-dual-entry.ts","vite.m02-world.config.ts")},
        "duplicateApplyExit":duplicate,"reverseFilesRestored":len(original)}
with args.out.open("x") as f:json.dump(result,f,indent=2);f.write("\n")
print(result["bytes"],result["patch"],"duplicate rejected, reversed all",len(original))
