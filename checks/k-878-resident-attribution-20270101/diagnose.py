"""Run an isolated, pinned 1399-solve observation. Discard all temporary storage after inspection."""
import os,sys,json,hashlib,shutil,subprocess
from pathlib import Path
if not __debug__:raise SystemExit("enable assertions")
here=Path(__file__).resolve().parent
base,app,fixtures,mods,out=map(lambda s:Path(s).resolve(),sys.argv[1:6])
mode=sys.argv[6]
assert mode in ('baseline','quiet','drain','baseline2','drain2')
assert not out.exists()
out.mkdir(mode=0o700)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def once(s,a,b):
 assert s.count(a)==1,a
 return s.replace(a,b)
for f,d in {'trip.mjs':'9ddf0a04d507144a56c2e47e14c964d523a3748910e4ad9ed3210eacdfa2cd3e','route.txt':'70afda7a494a9c8d12e150c8349453c2861cd70b332b6a7ff10a28837b75c617','run.py':'6d28116da8bceece132637c56825eb151c8b7f5b5742149f3852c66d37e0980b'}.items():assert sha(base/f)==d
assert sha(mods/'@napi-rs/canvas/index.js')=='bbdad32cab670261983ea56d4625fc7d07b1382f8bb7d6d31232bb2834861597'
assert sha(mods/'@napi-rs/canvas-linux-x64-gnu/skia.linux-x64-gnu.node')=='059a0873c1114a8a59195f6c4bc76eab9c4e928251003cd501b59bc8aaaf3fa0'
assert sha(app/'web/assets/rapier-wasm-DtoftTa9.js')=='39ad97eeb000b7faed71a38e1f9e9f793a2c112277493626d251349c126cd9e5'
for f in ('probe.mjs','radar-drain.mjs'):shutil.copyfile(here/f,out/f)
s=(base/'trip.mjs').read_text()
s=once(s,'const env=host(root),el=env.id',"""import {bind,solution,paint,seal} from './probe.mjs'
import {drainRadar} from './radar-drain.mjs'
const mode='"""+mode+"""',logging=mode!=='quiet'
const env=host(root),el=env.id
const drained=mode.startsWith('drain')?drainRadar(env):()=>0
bind(globalThis.HTMLElement.prototype,env)""")
# Quiet removes serialization, hashing and emissions of the original log only.
s=once(s,"function log(event,data={}){append(","function log(event,data={}){if(logging)append(")
s=once(s,"const line=J(row)+'\\n';stepHash.update(line);append(written,line)","solution(row);if(logging){const line=J(row)+'\\n';stepHash.update(line);append(written,line)}")
s=once(s,"const line=J(f)+'\\n';frameHash.update(line);append(frames,line)","paint(f,env);if(logging){const line=J(f)+'\\n';frameHash.update(line);append(frames,line)}")
s=once(s,'const say=(what,f=last)=>console.log','const say=(what,f=last)=>logging&&console.log')
s=once(s,' if(op===\'start\'){',""" if(op==='seal'){
  assert(n===1399&&last.layer==='L0'&&stationary(last)&&!dialog().open&&pressed.size===0&&held===-1)
  assert(stepCount===n&&frameCount===233&&landed&&checks===1&&dist(last.p,-79.33,-97.93)<.25)
  dispatchEvent(new Event('pagehide'));await tick()
  assert(!env.errors.length)
  const a=view()
  seal({mode,logging,drains:drained(),n,retries,checks,errors:env.errors.length,assets:env.loaded.size,index:pin.indexSHA,
    build:pin.web,source:pin.source,driver:pin.driver,commands:pin.commands,observed:sha(observed),save:{quality:a.quality,visits:a.visits,stars:a.stars,region:a.region,xyz:a.xyz,layer:a.layer,mirror:a.mirror===a.sha,keys:a.keys.length},
    stepLog:logging?stepHash.digest('hex'):null,frameLog:logging?frameHash.digest('hex'):null})
  console.log('SEALED',mode,n);process.exit(0)
 }else if(op==='start'){""")
(out/'trip.mjs').write_text(s)
(out/'route.txt').write_text('\n'.join((base/'route.txt').read_text().splitlines()[:4]+['wait 6','wait 84','wait 84','seal'])+'\n')
shutil.copyfile(base/'run.py',out/'run.py')
with (out/'route.txt').open('rb')as fd:
 os.dup2(fd.fileno(),0)
 os.execv(sys.executable,[sys.executable,'-B',str(out/'run.py'),str(app),str(fixtures),str(mods),str(out/'work')])
