"""Reuse the verified CPU adapter for a separate station-only, fresh session."""
from pathlib import Path
from merge import setup
import os,re,sys,subprocess
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
e,tr,cpu,out=[Path(p).resolve() for p in sys.argv[1:]]
lib=setup(e)
read,digest,sha,inventory=lib.read,lib.digest,lib.sha,lib.inventory
c=read(cpu/'control.json')
tree=inventory(tr)
assert digest(tree)==c['source']==read(here/'source.json')['states']['combined']
assert c['transform']['pins']==len(lib.verify(tree)['files'])==96
assert read(cpu/'walk.json')['complete']
assert b'body.m02-riding #touch,body.m02-riding #skills,body.m02-riding #context {display:none!important}' in tree['src/style.css']
assert b'<div id="touch">\n      <div id="stick">' in tree['index.html']
assert b'!cab?.coach||cab.seat.phase!=="seated"' in tree['src/cartography/m02-cabin-camera.local.ts']
assert not out.exists() and not out.is_relative_to(tr) and not out.is_relative_to(cpu)
host=(cpu/'host.mjs').read_text()
smoke=(here/'smoke.mjs').read_text()
assert sha(smoke.encode())==c['script']=='43105629615ad9a59c06302e26745986aa33368e70c1d4d6e69e4f2d36ffeb1c'
assert host.endswith(smoke)
prefix=re.sub(r'^  const base=\{"web".+$','  const base=INPUTS;',host[:-len(smoke)],flags=re.M)
assert sha(prefix.encode())=='d84289acc2af41df7cf760a97be818c05e24891e2720e2e392bd03a742e00a5e'
host=host[:host.index(' const guide=words=>')]
def sub(a,b):
 global host
 assert host.count(a)==1
 host=host.replace(a,b)
sub("flush('walk.json',","flush('seat.json',")
sub("One CPU session","Separate low station CPU session")
sub(' const state=()=>{',""" // Read the production CSS switch requests. Preserve the adapter's dummy return value.
 let rideClass=null
 const toggler=document.body.classList.toggle.bind(document.body.classList)
 document.body.classList.toggle=(name,value)=>{if(name==='m02-riding')rideClass=!!value;return toggler(name,value)}
 const lever=k=>{const b=button(k);return !!(b&&!b.hidden&&!b.disabled&&typeof b.onpointerdown==='function')}
 const state=()=>{""")
sub('car:carList()',"""rideClass,forward:lever('forward'),back:lever('back'),stickX:i.stickX,stickY:i.stickY,directed:i.directed,
   held:[el('stick').hasPointerCapture(31),el('attack').hasPointerCapture(32)],hold:game.hold,
   vista:nodes.some(n=>n.dataset?.yard==='vista'&&!n.hidden&&!n.disabled&&!n.parent?.hidden),
   car:carList()""")
host+=(here/'station.mjs').read_text()
out.mkdir()
(out/'node_modules').symlink_to(tr/'node_modules',target_is_directory=True)
for k,pin in [('bindings.ts',c['bindings']),('gestures.json',c['gestures']),('mounted.private.ts',c['transform']['transformed']),('control.json',None)]:
 if pin: assert sha((cpu/k).read_bytes())==pin
 (out/k).symlink_to(cpu/k)
(out/'host.mjs').write_text(host)
env=dict(PATH=os.environ['PATH'],HOME=str(out),LANG='C.UTF-8',NODE_ENV='production',UV_THREADPOOL_SIZE='1',GOMAXPROCS='1',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1',RAYON_NUM_THREADS='1')
subprocess.run(['node','--check',out/'host.mjs'],cwd=tr,env=env,check=True)
subprocess.run(['node','--v8-pool-size=1',out/'host.mjs',out],cwd=tr,env=env,timeout=150,check=True)
assert read(out/'seat.json')['complete'] and inventory(tr)==tree
assert (out/'bindings.mjs').read_bytes()==(cpu/'bindings.mjs').read_bytes()
