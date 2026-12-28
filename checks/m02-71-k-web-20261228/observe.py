"""Offline only. Verify an existing K, use one locked browser at a time.
Usage: python3 -B observe.py C A K KON PUBLIC CHROME SHORT SEED OUT probe|full UTC_STOP_EPOCH_MS
"""
from pathlib import Path
import sys,os,json,datetime,time,hashlib,tempfile,fcntl,shutil,subprocess
assert __debug__
os.umask(0o077)
HERE=Path(__file__).resolve().parent
KWEB='ea9cdc2033594a1835f7bce6ebffd2a6a4114c74378d2f351baf99a04af9e209'
KROOT='3a8ccc194980a9706a8b7b443d3d3ccf09ccb30b82b38595d233e1b09fc1e7c9'
BASE='84b734187b5d1213b64965e5cae3a1ad08b603a232fc51af2a4362e9a13f90cb'
RT='a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99'
def sha(b):return hashlib.sha256(b).hexdigest()
def hashfile(p):return sha(p.read_bytes())
def load(p):return json.loads(p.read_bytes())
def manifest(d):
 rows=[dict(name=k,bytes=len(v),sha256=sha(v)) for k,v in sorted(d.items())]
 return sha(json.dumps(rows,separators=(',',':'),ensure_ascii=False).encode())
def verify(c,a,k,b,public,chrome,short,seed):
 assert hashfile(c/'grid.py')=='b5a88c260d0f50a946ad6ad58d2bbace3ae649f936739a87f0dd2c71f0f0339c'
 assert hashfile(c/'run.py')=='e8e2a15b7e540a72fcfa2afa9c4a7d3ab3bfe3054c5fd942307008bd49840a40'
 assert hashfile(c/'patchcheck.py')=='0f2cea4c7ad9355f440fec5fcb952b51b714db5726a2b58a4479b3ab5d83d1a5'
 sys.path.insert(0,str(c))
 from run import inventory,rootsha
 import patchcheck
 chain=patchcheck.verify(a/'coach',[c/'motion.patch',c/'kinematic.patch'])
 files=inventory(k/'coach')
 assert len(files)==854 and rootsha(files)==chain['chain'][-1]['source']==KROOT==load(k/'result.json')['source']
 flags=load(b/'flags.json')
 plus={'VITE_WS_PRIVATE_P0_RAIL_127':'1','VITE_WS_PRIVATE_P0_TIDE_127K':'1'}
 assert flags==load(k/'flags.json')==load(a/'flags.json')|plus and len(flags)==40
 obs=load(b/'observed.json')
 assert obs==load(k/'result.json')['observed'] and obs['effective']==load(a/'result.json')['observed']['effective']|plus and len(obs['effective'])==57
 assert hashfile(b/'proof.json')=='9237b564f310beae1419e15040ce01f7e886e0e7e4e9b37fd6eda8b138fb85de'
 proof=load(b/'proof.json')
 assert proof['source']==KROOT and proof['manifest']==KWEB and proof['baseManifest']==BASE
 game=b/'runner'
 web=inventory(game/'web');base=inventory(a/'runner/web');static=inventory(public);runtime=inventory(game/'runtime')
 assert len(web)==len(base)==101 and manifest(web)==KWEB and manifest(base)==BASE==hashfile(a/'manifest.json')
 assert len(runtime)==17 and manifest(runtime)==RT
 assert len(static)==70 and all(base[k]==web[k]==v for k,v in static.items())
 assert sum(base.get(key)==val for key,val in web.items())==82
 assert hashfile(game/'play.mjs')==proof['launcher']=='fe941781e329c7e0771bddf425aab3e9789a9be20b48fe9fb928f717746600b7'
 entry=next(v for key,v in web.items() if key.startswith('assets/index-')and key.endswith('.js'))
 assert sha(entry)=='39883d99f7e8364547924058ba05742f403f0aad5b081a1fb417774a33716ba0'
 for token in [b'f1=1/60',b'Y5=$-G0,G0=$',b'D2+=ol;D2>=f1;',b'so(f1),D2-=f1',b'($-G0)/1e3,0,.1']:assert token in entry
 assert hashfile(chrome)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
 assert hashfile(short/'input.json')=='490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6'
 assert hashfile(seed)=='c64ae69d60628d943c991247f6f513e050419756c9abcebb6309933e3f856ed0'
 assert subprocess.check_output(['node','play.mjs','--verify'],text=True,cwd=game).strip()=='OK 101 '+KWEB
 return dict(roots=chain['chain'],reversed=chain['reverse'],web=[len(web),KWEB],runtime=[len(runtime),RT],fixed=[len(static),manifest(static)],entry=sha(entry),boot=proof['launcher'],flags=plus,observed=len(obs['effective']),chrome=hashfile(chrome),node=subprocess.check_output(['node','-v'],text=True).strip(),python=sys.version.split()[0])
def make(mode):
 from grid import origin
 from run import sub
 assert mode in ('probe','full')
 s=origin()
 assert sha(s.encode())=='126379609341875ac035a840305873cc2c3e57ada4db3f888942e51580074539'
 # Probe only: force the first real crossing within four callbacks.
 if mode=='probe':s=sub(s,'a.now=Math.round(t)+100000','a.now=130700+Math.round(t)%100')
 s=sub(s,'a.current=fn;a.now=','a.current=fn;a.rawNow=t;a.now=')
 s=sub(s,'a.loop=a.current;a.stamp=a.now','a.loop=a.current;a.rawLoop=a.rawNow;a.stamp=a.now')
 s=sub(s,'(done,fail)=>raw(()=>{','(done,fail)=>raw(rawTime=>{')
 s=sub(s,'const q={wall,','const q={timeInput:a.stamp,rawTime,storage:Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]),wall,')
 s=sub(s,' async function step(tag=',(HERE/'clock.inc.mjs').read_text()+'\n async function step(tag=')
 s=sub(s,'  q.tag=tag',"""  q.tag=tag
  q.clock={...await readClock(),raw:q.rawTime,input:q.timeInput,elapsed:performance.now()-controlledStart}
  q.storage={count:q.storage.length,sha256:sha(JSON.stringify(q.storage))}
  delete q.rawTime;delete q.timeInput""")
 s=sub(s,'  row=q;return q','  acceptClock(q)\n  row=q;return q')
 s=sub(s," report.status='CAPTURED'",""" if(mode==='probe')assert(report.boundary&&report.boundary.frame<=4)
 report.controlledMs=performance.now()-controlledStart
 report.status='CAPTURED'""")
 s=sub(s,' save();await ctx.close();console.log',' save();await ctx.close();report.closed=true;save();console.log')
 if mode=='full':
  s=sub(s,'b.dataset.m02,e.isTrusted','b.dataset.m02||b.dataset.m02Shaft||b.dataset.m02Destination,e.isTrusted')
  s=sub(s,' a.step=(photo=false)',""" for(const ty of ['keydown','keyup'])document.addEventListener(ty,e=>{
  if(e.code==='KeyS')a.input.push([document.querySelector('#world').__p0SealedRead().steps,ty,e.code,e.isTrusted,'keyboard'])
 },true)
 a.step=(photo=false)""")
  s=sub(s,'const q={timeInput:',"""const q={rail:{target:d.m02Target,mode:d.m02StopMode,reverse:j('m02TideReverseBrake'),noPublic:j('m02TideShaft').noPublicRouting,closed:!j('m02RecoveredForge').routable,offline:!navigator.onLine},timeInput:""")
  s=sub(s,'  acceptClock(q)',"""  assert(q.rail.noPublic&&q.rail.closed&&q.rail.offline)
  if(q.points.real.occupied)assert(!q.points.real.moving&&q.points.real.proved&&q.points.real.locked==='west'&&q.points.real.seated==='west')
  if(q.n>=156)assert(q.lift&&q.lift.phase!=='fault')
  if(q.lift&&Math.abs(q.lift.dy)>1e-9){
   assert(q.lift.owner==='m02.ridge-tide.loaded'&&!q.lift.permit&&q.lift.deckFit)
   if(q.lift.dy<0)assert(q.phase==='ride'&&q.lift.rider&&q.lift.brake==='brake')
  }
  acceptClock(q)""")
  s=sub(s,' report.controlledMs=',(HERE/'return.inc.mjs').read_text()+'\n report.controlledMs=')
 return s
def main():
 c,a,k,b,public,chrome,short,seed,out=[Path(x).resolve()for x in sys.argv[1:10]]
 mode,stop=sys.argv[10:]
 assert mode in ('probe','full') and not out.exists() and out.parent.is_dir() and int(stop)>time.time()*1000
 pre=verify(c,a,k,b,public,chrome,short,seed)
 print('VERIFIED',pre,flush=True)
 if mode=='full':
  trial=load(out.parent/'probe/report.json')
  assert trial['status']=='CAPTURED' and trial['closed'] and not trial['errors'] and trial['web']==KWEB
  assert trial['boundary']['solves']==6 and trial['boundary']['delta']==100 and trial['observer']==sha(make('probe').encode())
  assert load(out.parent/'probe/verified.json')==pre
 with open(Path(tempfile.gettempdir())/'windstars-render-serial.lock','a')as lock,tempfile.TemporaryDirectory(prefix='k71-')as home:
  fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
  assert not list(Path(tempfile.gettempdir()).glob('playwright-artifacts-*'))
  avail=int(next(s for s in Path('/proc/meminfo').read_text().splitlines()if s.startswith('MemAvailable:')).split()[1])//1024
  assert avail>4200 and shutil.disk_usage(out.parent).free>512*2**20
  out.mkdir(mode=0o700)
  (out/'verified.json').write_text(json.dumps(pre,indent=1)+'\n')
  observer=out/'observer.mjs'
  observer.write_text(make(mode))
  env=dict(HOME=home,PATH=os.environ['PATH'],LANG='C.UTF-8',WS_OUT=str(out),CHROMIUM_BIN=str(chrome),WS_INPUT=str(short/'input.json'),WS_SEED=str(seed),WS_CASE=mode,WS_UTC_STOP=stop)
  print('LOCKED',mode,avail,'MiB',datetime.datetime.now(datetime.timezone.utc).isoformat(),flush=True)
  with (out/(mode+'.log')).open('x')as f:
   rc=subprocess.run(['nice','-n','12','node',observer],cwd=b/'runner',env=env,stdout=f,stderr=subprocess.STDOUT).returncode
  print('CLOSED',rc,(out/(mode+'.log')).read_text()[-1300:],flush=True)
  assert rc==0 and load(out/'report.json')['closed']
if __name__=='__main__':main()
