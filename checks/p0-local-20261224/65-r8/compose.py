"""Flatten the upstream install-point changes without placing the legacy queue in a build."""
from pathlib import Path
import sys, subprocess, os, hashlib, difflib, tempfile
assert __debug__ and len(sys.argv)==5,'python3 compose.py WORK62 WARM59_PATCH READINESS_PATCH WORK61R > readiness-on-62.patch'
os.umask(0o077)
w62,warm,ready,w63=map(lambda x:Path(x).resolve(),sys.argv[1:])
def pin(p,h):
    b=p.read_bytes()
    assert hashlib.sha256(b).hexdigest()==h,p
    return b
orig=pin(w62/'coach/src/main.ts','5d370ff5837a4f5fc5c269af89585ac7b1ba3c77291c70103fad485dcb101a47')
assert not (w62/'coach/src/world/p0-warm59.ts').exists()
a=pin(warm,'f21a9bffe33ac21d274002768c4acc59f9e2a9e4508c7a065d76e7f0f106bcb0')
b=pin(ready,'fd6a1c3c858f3f673b5bdf6706c1b04be4f500a95dcda0fec1ffe813e24c780d')
files={'src/main.ts':'f00620bc84832c8274f7cbc38c85ebf0d11499a0c336833b38d3a0db1eec1607',
       'src/world/p0-warm59.ts':'f86988139df78e95ff875a626a7fdfbc2c62fd30cdd6094dab0d77b7714f0cff'}
with tempfile.TemporaryDirectory(prefix='compose65-') as td:
    d=Path(td)
    (d/'src/world').mkdir(parents=True)
    (d/'src/main.ts').write_bytes(orig)
    for data in [a,b]:
        for args in [['--check'],[]]:
            subprocess.run(['git','apply','--whitespace=error',*args,'-'],input=data,cwd=d,check=True)
    out=''
    for k,h in files.items():
        end=pin(d/k,h)
        assert end==pin(w63/'coach'/k,h)
        start=orig if k=='src/main.ts' else b''
        out+=f'diff --git a/{k} b/{k}\n'
        if not start:out+='new file mode 100644\n'
        out+=''.join(difflib.unified_diff(start.decode().splitlines(True),end.decode().splitlines(True),'a/'+k if start else '/dev/null','b/'+k,n=2))
    sys.stdout.buffer.write(out.encode())
