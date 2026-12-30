"""After the sole A/B/A, attach the same menu bindings to a field-only negative check."""
from pathlib import Path
import hashlib,sys,subprocess
here=Path(__file__).resolve().parent
w=Path(sys.argv[1]).resolve()
assert __debug__ and not (w/'negative.attempt').exists()
for arm in ['A1','B','A2']:
 assert (w/(arm+'.exit')).read_text().strip()=='0'
driver=(w/'engine.ts').read_text()
assert hashlib.sha256(driver.encode()).hexdigest()=='a5aa9b38271bbcf225dbb0f0cb60194058ce66c1c1c2685e9e5f0529191dbc32'
menu=driver[driver.index(' const slice='):driver.index(' const {open}=')]
assert 'archive15,quality' in menu and 'dialog=new UI()' in menu
menu=menu.replace('menu.mjs','negative-menu.mjs')
s=(here/'negative.mjs').read_text()
assert s.count('/* original menu binder */')==1
(w/'negative.mjs').write_text((w/'host').read_text()+'\n'+s.replace('/* original menu binder */',menu))
subprocess.run(['node','--check',w/'negative.mjs'],check=True)
