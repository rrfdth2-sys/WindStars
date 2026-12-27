"""Apply the 57 delta *only* to the two private writable 55 files, then reuse the pinned production build."""
from pathlib import Path
from hashlib import sha256
import sys
if not __debug__:raise SystemExit("assertions required")
here57=Path(__file__).resolve().parent
old,prior,source55,output,switch=sys.argv[1:]
f55=Path(source55).resolve()
def pinned(file,digest):
    data=(f55/file).read_bytes()
    assert sha256(data).hexdigest()==digest,file
    return data.decode()
pinned('overlay.patch','ec6efe6763af8508880fbccf18463244178426c69047a1c8d892254acc2ab42d')
pinned('m02-dry-step.ts','cb05b8750c82b1ffe8fa986e4dfd3ae4fca1c7ba7528c4f409b94e5bac011ff1')
pinned('build.json','59bc2b900043a7d5510cf31b2bff88943a362ddeae78be0bd19c3bbf16f4798d')
builder=pinned('build.py','7427bcb75468790cdb0cdffeab6024804c635fd40965a0d9be2e673e34e99569')
# This hook runs before linking any of the other source files.
hook="""
    pin=read(here/'build.json')['on']
    assert tree(base|edited)==pin['source']
    assert {k:h(v) for k,v in edited.items()}==pin['changedSource']
    writable=['src/cartography/m02-dry-step.ts','src/cartography/m02-world-ride.ts']
    diff=(here57/'window.patch').read_bytes()
    assert [x[6:] for x in diff.decode().splitlines() if x.startswith('+++ ')]==writable
    assert all((code/k).stat().st_nlink==1 for k in writable)
    subprocess.run(['git','apply','--check','-'],cwd=code,input=diff,check=True)
    subprocess.run(['git','apply','-'],cwd=code,input=diff,check=True)
    for k in writable:
        data=(code/k).read_bytes()
        assert data!=edited[k]
        edited[k]=data
"""
anchor='\nfor k in base:\n'
assert builder.count(anchor)==1 and builder.count('R8-69-M02-55')==1
builder=builder.replace(anchor,hook+anchor).replace('R8-69-M02-55','R8-69-M02-57')
sys.argv=[str(f55/'build.py'),old,prior,output,switch]
scope={'__file__':sys.argv[0],'here57':here57}
exec(compile(builder,'pinned-55-with-57-hook','exec'),scope)
