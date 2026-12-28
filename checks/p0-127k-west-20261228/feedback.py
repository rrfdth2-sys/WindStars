"""Read and reverse the HUD-only patch against the pinned K tree.
Stage only its three touched files. The in-place Vite root remains immutable.
"""
from pathlib import Path
import json, subprocess
from run import inventory,sha,rootsha,sub
assert __debug__
here=Path(__file__).resolve().parent
K='3a8ccc194980a9706a8b7b443d3d3ccf09ccb30b82b38595d233e1b09fc1e7c9'
PATCH='df56c169697f683b16c499dc993c326fb92d21515590b4169627585372ce45c9'
FILES=['src/cartography/m02-shaft-entry.ts','src/cartography/m02-world-ride.ts','tools/m04-69.mjs']
def stage(root,out,src,meta):
 base=inventory(root)
 assert len(base)==854 and rootsha(base)==K
 diff=(here/'feedback.patch').read_bytes()
 assert sha(diff)==PATCH
 d=out/'overlay';d.mkdir()
 for path in FILES:
  file=d/path
  file.parent.mkdir(exist_ok=True,parents=True)
  file.write_bytes(base[path])
 def apply(reverse=False):
  cmd=['git','apply','--no-index','--whitespace=error-all']
  if reverse:cmd.append('--reverse')
  for opt in [['--check'],[]]:subprocess.run(cmd+opt+['-'],input=diff,cwd=d,check=True)
  return inventory(d)
 small=apply()
 assert set(small)==set(FILES)
 touched={path:sha(small[path]) for path in FILES}
 assert all(sha(base[path])!=touched[path]for path in FILES)
 pin=small[FILES[-1]].decode()
 for path in FILES[:2]:
  assert pin.count('"'+path+'": "'+touched[path]+'"')==1
 undone=apply(True)
 assert all(undone[p]==base[p]for p in FILES)and rootsha(base|undone)==K
 assert apply()==small
 receipt=dict(parent=K,patch=PATCH,virtualSource=rootsha(base|small),reversed=K,
              sourceFiles=len(base),changed=touched,loaded=FILES[:2])
 meta['ui']=receipt
 (out/'overlay.json').write_text(json.dumps(receipt,indent=1)+'\n')
 # Return the exact patched sources to Vite using their unmodified module IDs.
 # No state injection, access to closure data, or changes to the input program.
 src=sub(src,'const v = await createServer({',"""const overlay=JSON.parse(here('overlay.json')),seenUI=new Set()
  assert.equal(overlay.parent,report.source)
  report.overlay=overlay
const v = await createServer({""")
 src=sub(src,"      enforce: 'pre',","""      load(id){
        const name=overlay.loaded.find(k=>join(root,k)===id)
        if(!name)return null
        const text=here('overlay/'+name)
        assert.equal(sha(text),overlay.changed[name])
        seenUI.add(name)
        return text
      },
      enforce: 'pre',""")
 src=sub(src,'  const checks=report.west=',"""  assert.deepEqual([...seenUI].sort(),overlay.loaded)
  const checks=report.west=""")
 return src
