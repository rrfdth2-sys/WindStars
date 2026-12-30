"""Reuse the previous stage's unmodified mobile input, camera and LOD harness."""
from pathlib import Path
import os,hashlib,subprocess,sys
if not __debug__:raise RuntimeError('assertions required')
os.umask(0o077)
here=Path(__file__).resolve().parent
common=here.parent/'m04-silver-step-20261230'
mobile,public,inputs,temp=map(lambda k:Path(k).resolve(),sys.argv[1:5])
name=sys.argv[5]
assert name in ('survey','windward')
temp.mkdir(parents=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(common/'native.py')=='5ae138e2c79123db9843df6ddf256b33cbc4dd98653329823f8c43979b630e90'
assert sha(common/'trail.mjs')=='888071ba1c31987668c982ce430463be6dbf11b3198d0934dccb77470f9817cc'
adapter=(common/'native.py').read_text()
route=(common/'trail.mjs').read_text().split(' // Coverage counts only.')[0]
if name=='survey':
 route=route.split(' const localItems=')[0].replace('last=game.p.clone(),moved=0','last=game.p.clone(),moved=0,side=0')
 route+=""" tick(72)
 mark("observe")
 leg("KeyS",.36)
 tick(32)
 mark("back")
 assert(phys.grounded&&base.distanceTo(game.p)<1.08)
 finish()
}
await withHost(null,null,run,'tour')
"""
 extra=[]
else:
 adapter=adapter.replace("'survey','windward','roost','perch'","'survey','windward'")
 route+=(here/'peak.mjs').read_text()
 extra=[Path(sys.argv[6]).resolve()]
(temp/'native.py').write_text(adapter)
(temp/'trail.mjs').write_text(route)
if name=='windward':
 assert sha(temp/'native.py')=='f33041a9df415d42c29f8203dfa529d935d112b4eac7785f020bb07ff007c977'
 assert sha(temp/'trail.mjs')=='e43ec3ecd1bf8aeeb8db77f714fb82bf519f3c78170ecad3c384a509ad55d380'
subprocess.run([sys.executable,'-B',temp/'native.py',mobile,public,inputs,temp/'run',name,*extra],check=True)
