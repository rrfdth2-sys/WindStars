"""One non-blocking renderer lease, a fresh profile and exact compiled candidate resources."""
from pathlib import Path
import fcntl,hashlib,json,os,shutil,sys,subprocess
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
perf,work,bin=[Path(x).resolve() for x in sys.argv[1:4]]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def once(s,a,b):
 assert s.count(a)==1,a[:50]
 return s.replace(a,b,1)
def section(s,a,b):
 i=s.index(a);return s[i:s.index(b,i+len(a))]
assert sha(perf/'touch.mjs')=='30c741a683622e626eaeee10acf69116e06b980002c52961c3d46bac2f42664b'
assert sha(here/'web-rail.mjs')=='4889477f66966af496c48f43171e71d844e6c421d47770f5912848f480f77e92'
assert sha(bin)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
assert sha(work/'web1/manifest.json')=='1edf6abd7c7048f3163af3dd4f99f20a50c3b22985a57159cfd628000fc62938'
summary=json.loads((work/'summary.json').read_bytes())
assert summary['web']=='867970f517a49d5e4f1ed5514ffd1f33aea1cd527fc5aafe041f4c3e7507b120'
assert summary['candidate']=='2922a1726a93b953ae36c0bb5405dcc22dc75a86f597f551da5016b95c39c4d2'
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=work/'web1/runner',text=True).strip()=='OK 101 '+summary['web']
touch=(perf/'touch.mjs').read_text()
prefix=touch[:touch.index('const arrive=async')]
prefix=once(prefix,prefix[:prefix.index('import fs ')],'// Private candidate served only from its verified Web folder. No release or bridge.\n')
prefix=once(prefix,'import {execFileSync} from "node:child_process";','')
prefix=once(prefix,section(prefix,'const receipt=','const sha='),
 'const receipt=JSON.parse(fs.readFileSync(path.join(work,"summary.json")));\n')
prefix=once(prefix,'assert.equal(sha(fs.readFileSync(apk)),receipt.sha256);','')
prefix=once(prefix,'touch on exact APK assets, SwiftShader cloud; Android, WebMessagePort and handset performance NOT RUN','Candidate Web touch, Chromium SwiftShader, isolated compiled assets. No APK, Android, GPU or native bridge.')
prefix=once(prefix,'apk:receipt.sha256','candidate:receipt.candidate')
prefix=once(prefix,section(prefix,' if(name==="__windstars_installed_build.json")',' if(!manifest.has(name))'),'')
prefix=once(prefix,section(prefix,' const bytes=execFileSync',' assert.equal(sha(bytes)'),
 ' const bytes=fs.readFileSync(path.join(work,"web1/runner/web",name));\n')
rail=(here/'web-rail.mjs').read_text()
part=section(rail,'const entry=origin','const confirm=')
part=once(part,'proof.platformHash=initial.sha;','')
part=once(part,'button,input,summary','button,input,summary,#stick')
part=once(part,'["pointerdown","pointerup","click","change"]','["pointerdown","pointermove","pointerup","click","change"]')
part=once(part,' assert(v.foreign===0&&v.saved?.layer==="L-2"&&v.saved.sameRegion);','')
part=once(part,'const see=async name=>','const see=async (name,low=true)=>')
part=once(part,' assert(v.active===',' if(low)assert(v.active===')
part=once(part,' assert(!v.dialog&&v.high&&!v.fallback&&v.solve===v.n&&v.solve===v.restore&&!v.bypass&&v.sealed&&v.receiver.every(Boolean)&&v.buffers.length===2&&v.buffers.every(Boolean));',
 ' assert(!v.dialog&&v.high&&!v.fallback&&v.solve===v.n&&v.solve===v.restore&&!v.bypass&&v.buffers.length===2&&v.buffers.every(Boolean));\n assert(v.guard[0]===5&&v.guard[1]===2);if(low)assert(v.sealed&&v.receiver.every(Boolean));')
part+=section(rail,'const waitPhase=async','try{\n proof.version')
js=work/'test.mjs'
assert not (work/'touch').exists() and not (work/'status.json').exists()
code=prefix+part+(here/'land-touch.mjs').read_text()
assert all(x not in code for x in ['page.addInitScript','inject','localStorage.setItem','platform.local','setInputFiles','game.warp(','installed_build.json','execFileSync','page.reload','nativeBridge'])
if sys.argv[4:]==['--check']:
 subprocess.run(['node','--input-type=module','--check'],input=code,text=True,check=True)
 print('Prepared private-only touch test',hashlib.sha256(code.encode()).hexdigest())
 sys.exit(0)
assert not js.exists() and len(sys.argv)==4
js.write_text(code)
subprocess.run(['node','--check',js],check=True)
mem=int(next(x.split()[1]for x in Path('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
status=dict(script=sha(js),manifest=summary['web'],singleAttempt=True,started=False,exit=None)
def report(code,msg):
 status.update(exit=code,result=msg)
 (work/'status.json').write_text(json.dumps(status,indent=2)+'\n')
 print(status,flush=True)
 sys.exit(code)
if mem<4*1024**2 or shutil.disk_usage(work).free<800*1024**2:report(72,'NOT RUN - resources')
with open('/tmp/windstars-render-serial.lock','a')as lock:
 try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
 except BlockingIOError:report(73,'NOT RUN - renderer in use')
 check=subprocess.run(['ps','-eo','comm=,state='],check=True,capture_output=True,text=True)
 if any(s.split()[0]in ('chrome','chromium','headless_shell','chrome-headless') and s.split()[-1]!='Z' for s in check.stdout.splitlines() if s.strip()):report(73,'NOT RUN - browser active')
 status['started']=True
 result=subprocess.run(['nice','-n','10','ionice','-c3','taskset','-c','0-5','node',js,work,bin,'touch'])
 report(result.returncode,'HOLD' if result.returncode else 'Web actions completed, pending independent audit')
