"""Build only an isolated stock CPU observer with one source delta. Never rewrite an existing project."""
import hashlib,os,json,sys,subprocess
from pathlib import Path
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
observer,kit,job,stockSrc,out=map(lambda p:Path(p).resolve(),sys.argv[1:])
h=lambda v:hashlib.sha256(v).hexdigest()
def save(p,b):
 p.parent.mkdir(exist_ok=True,parents=True)
 with p.open('xb') as f:f.write(b)
def apply(*args,ok=True):
 r=subprocess.run(['git','apply','--no-index','--whitespace=error',*args,'-'],cwd=out/'delta',input=patch,capture_output=True)
 assert (r.returncode==0)==ok,r.stderr.decode()[:100]
p='src/cartography/props.ts'
source=job/'brook/coach'
assert h((source/p).read_bytes())=='1e17a19041eb8af60acbf41c5330f6426123e52a7c0de53606148de09bcc6322'
assert h((source/'src/cartography/world.json').read_bytes())=='1d1a555e5e3470e30f849f63c75c312d689146e6111be237b9433456cb768eb7'
assert h((job/'public/scenery.glb').read_bytes())=='b5de759d07ade14caf8d92b6ad65337afbaf355716fd659b2b14836ff75a6ed7'
assert h((job/'public/liora.glb').read_bytes())=='cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'
assert stockSrc!=source and stockSrc.is_dir()and(stockSrc/p).read_bytes()==(source/p).read_bytes()
base=(source/p).read_bytes();patch=(here/('surface.patch'if out.name=='surface'else'stone.patch')).read_bytes()
out.mkdir()
single=out/'delta'/p
save(single,base)
apply('--check');apply();changed=single.read_bytes();assert changed!=base
apply('--check',ok=False);apply('-R');assert single.read_bytes()==base
apply();assert single.read_bytes()==changed
pins={'build.py':'306c1620c8fd696c049670aa51ffa0555d0c8efc8522661a30ac91a588f008be',
 'overlay.mjs':'99938ca04e0907f23103cdede68d8c7bad8ec2b7267b322bd7cb06051134ba8a',
 'frame-core.mjs':'1715a10778689614e30214e69f8d456f91acd61306549d6fc0ae6e198444a79a'}
for k,v in pins.items():
 b=(observer/k).read_bytes();assert h(b)==v
 save(out/('original-overlay.mjs'if k=='overlay.mjs'else k),b)
# Reuse a read-only verified test source tree. Apply the reviewed patch to one module in memory.
(out/'source').symlink_to(stockSrc,target_is_directory=True)
hook="""import {probe as stock,verify as baseCheck} from './original-overlay.mjs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
let visits=0
const sha=x=>createHash('sha256').update(x).digest('hex')
const next=readFileSync(new URL('./delta/src/cartography/props.ts',import.meta.url),'utf8')
assert.equal(sha(next),'AFTER')
export const probe={...stock,transform(s,id){
 if(id===resolve('src/cartography/props.ts')){
  assert.equal(sha(s),'BEFORE');visits++
  return next
 }
 return stock.transform(s,id)
}}
export function verify(){baseCheck();assert.equal(visits,1)}
""".replace('BEFORE',h(base)).replace('AFTER',h(changed))
save(out/'overlay.mjs',hook.encode())
subprocess.run([sys.executable,'-B',out/'build.py',kit,job,out,'stock'],check=True)
assert base==(source/p).read_bytes()==(stockSrc/p).read_bytes()
receipt=json.loads((out/'stock/trace-build.json').read_bytes())
proof=dict(scope='OPTIONAL TEST ONLY. Same CPUOnly platform and inputs. One in-memory module changed.',before=h(base),after=h(changed),file=p,patch=h(patch),reverseExact=True,duplicateRejected=True,reapplyExact=True,observer=pins,inventory=receipt)
save(out/'pilot.json',(json.dumps(proof,indent=1)+'\n').encode())
