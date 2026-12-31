"""Build one stand-alone exploration driver. Use the original launcher, a new work directory and a new test profile."""
import os,sys,hashlib,subprocess
from pathlib import Path
if not __debug__:raise RuntimeError()
os.umask(0o077)
here=Path(__file__).resolve().parent
h=lambda b:hashlib.sha256(b).hexdigest()
def derive():
    desk=(here/'desk.mjs').read_text()
    once=(here/'once.py').read_text()
    assert h(desk.encode())=='82633b11c6d1ee22cf57a9ec3d1973ace42978215a1e7cb0e38ab3d74f834c24'
    assert h(once.encode())=='663f498283c65d38fa62e05aa01d10828f0b2ffab224c576dce553bb0c031208'
    a=desk.index(" await tap('#map')",desk.index(" mark('empty',fresh)"))
    b=desk.index(' await explore()',a)
    desk=desk[:a]+" mark('standalone-exploration',{n:seen().n})\n"+desk[b:]
    assert 'station-complete' not in desk and 'await act(' not in desk
    walk=(here/'dew-pass.mjs').read_bytes()
    once=once.replace('09e0e6edd22ab7d89bea70b92f0ffca21e183de12a3687d4f097d099f1f55d8a',h(walk))
    return {'desk.mjs':desk.encode(),'walk.mjs':walk,'once.py':once.encode(),'host.json':(here/'host.json').read_bytes()}
if __name__=='__main__':
    source,binary,out,app=map(lambda s:Path(s).resolve(),sys.argv[1:])
    assert not out.exists()
    out.mkdir();driver=out/'driver';driver.mkdir()
    for k,data in derive().items():(driver/k).write_bytes(data)
    raise SystemExit(subprocess.run([sys.executable,'-B',driver/'once.py',source,binary,out/'run',app]).returncode)
