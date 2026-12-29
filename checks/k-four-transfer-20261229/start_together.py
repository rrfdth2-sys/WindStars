"""Prepare the existing input-only browser logger for the independent two-diff build."""
import sys,hashlib,shutil,json
from pathlib import Path
if not __debug__:raise RuntimeError("assertions required")
dest=Path(sys.argv[1]).resolve()
src=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
def checked(f,h):
 data=(src/f).read_bytes()
 assert sha(data)==h
 return data
script=checked('touch.mjs','c8fafea66e08ecaa74d86406aff606e80b012a4fecb4d6d85fcbc14482929778').decode()
info=json.loads((src/'together.json').read_bytes())
assert info['flagsExactlyEqual'] and info['separate'] and info['allPinsRechecked']
assert info['manifest']=='edbf3e0ec3b67006ddf0bb33b161d1f20184698d147fc8fbdce6489cd283e31d'
def replace(old,new):
 global script
 assert script.count(old)==1,old
 script=script.replace(old,new)
replace('exact extracted Four package','separately rebuilt Four crest and station candidate')
replace('647b797d0bbc33dfe15cd4480c93fc97de7715c207150233fbe2c34b4179c749',info['launcher'])
replace('c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06',info['manifest'])
replace('ws-four-transfer-','ws-four-crest-')
replace('info.offline&&info.high','(info.offline||doc===2)&&info.high')
replace("errors.length||r.broken?.length", "errors.length||r.broken?.some(k=>k!=='settings'||r.offline)")
replace("const r={doc,n,p:h.p,anim:h.anim,", """const r={doc,n,p:h.p,anim:h.anim,act:h.action,context:q('#context')?.textContent,
    visiblePerf:q('#ws-full-perf-copy')?.getClientRects().length,""")
dest.mkdir(mode=0o700)
(dest/'touch.mjs').write_text(script)
for n in ['driving.mjs','crestcontrols.mjs']:shutil.copyfile(src/n,dest/n)
print('Isolated logger',sha(script.encode()))
