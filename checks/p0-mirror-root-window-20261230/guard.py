"""Build the isolated guard in the private directory. Use the same feature defines as B."""
from pathlib import Path
import subprocess,sys,hashlib
assert __debug__
here=Path(__file__).resolve().parent
p=Path(sys.argv[1]).resolve()
assert not (p/'guards.json').exists()
pre=(p/'prefix').read_text()
k='define:{__WS_PRIVATE_CREEK__:'
assert pre.count(k)==1
pre=pre.replace(k,'define:{"import.meta.env.VITE_WS_PRIVATE_K_ROOT_WINDOW":JSON.stringify("1"),"import.meta.env.VITE_WS_PRIVATE_K_ROOT_PROFILE":JSON.stringify(meta15.profile),"import.meta.env.VITE_WS_PRIVATE_K_ROOT_EPOCH":JSON.stringify(meta15.epoch),__WS_PRIVATE_CREEK__:')
(p/'checks.mjs').write_text(pre+'\n'+(here/'io.mjs').read_text()+'\n'+(here/'guard.mjs').read_text())
subprocess.run(['node','--check',p/'checks.mjs'],check=True)
