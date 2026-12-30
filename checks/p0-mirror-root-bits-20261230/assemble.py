"""Assemble a temporary field-only adapter. The private copied source fragments stay outside evidence."""
import sys,subprocess,os
from pathlib import Path
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
p=Path(sys.argv[1]).resolve()
target=sys.argv[2]
assert target in ['bake','check','time']
def load(f):return (here/f).read_text()
parts=[(p/'prefix').read_text(),load('format.mjs'),load('adapter.mjs')]
if target=='check':parts.append((p/'checks').read_text())
parts.append(load(target+'.mjs'))
out=p/(target+'.mjs')
out.write_text('\n'.join(parts))
subprocess.run(['node','--check',out],check=True)
