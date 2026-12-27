"""Compose a separate observer, with one unmodified synthetic seed and no former trajectory input."""
from pathlib import Path
import sys,json,hashlib,runpy
assert __debug__
base=Path(__file__).resolve().parent
d65,old,f66,c,out=[Path(k).resolve() for k in sys.argv[1:]]
def sha(b): return hashlib.sha256(b).hexdigest()
def get(p,h):
 b=p.read_bytes()
 assert sha(b)==h,p.name
 return b.decode()
get(f66/'native66.py','67d6371a80ee8bdb254c55f9cad85cdcc7a14cf02c108f91afeb10c00ff945b2')
verify=runpy.run_path(str(f66/'native66.py'))['verify']
s=get(d65/'yard.mjs','acc725e4f750a23f42652c158a565dacb682e312b54c88f397ba7e2f6b673544')
prior=get(old/'yard.mjs','2d16ba19b6618622b3b7dc531c68469968167d93f0c8dde65a30c83ae1429e14')
onfoot=get(f66/'walk66.js','00ca1e9bb4062ec78f2d9194d4c8d9ee702399598f5d7e1d264533ffb6830586')
files={k:get(d65/k,h) for k,h in {
 'input.json':'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6',
 'host.ts':'ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef',
 'down65.mjs':'e69c9ed081473e81f15b064866d0d1803be71b04d0a8fc86e59d85b8654930e8'}.items()}
def swap(a,b):
 global s
 assert s.count(a)==1,a
 s=s.replace(a,b)
s=s[:s.index('  const originStation="high";')]+'''  const originStation="silver";
  report.seedPosition=seedData.position;report.changes=JSON.parse(read(join(root,"../result.json"))).sourceDiff;
  report.scope="M02-67 / native exact 63, original synthetic Silver approach, simulated DOM, no browser or device.";
  report.caseName="positive";
  const messages=[];let goodWeather=true;
'''+s[s.index('  const seed=JSON.stringify(seedData);'):]
swap('      lastInput=[io.read(),pendingInput.splice(0),poseEvery];','      boundary67();lastInput=[io.read(),pendingInput.splice(0),poseEvery];')
swap('  const tick = (n = 1, poseEvery = 1) => {','  let boundary67;\n  const tick = (n = 1, poseEvery = 1) => {')
swap('    const otherNow=readout(\'m02DualTrains\').slice(0,2),yardNow=[status().mine,status().passenger];','''    const otherNow=readout('m02DualTrains').slice(0,2),yardNow=status()?[status().mine,status().passenger]:yardOther;''')
swap('assert(q.same&&q.receiver&&!q.donor&&q.shaft===null&&!q.travel.lastFault,',
     'assert(q.same&&(q.receiver||stage.startsWith("tide-")&&barLive()&&q.phase==="docked"&&q.v===0&&!q.door)&&!q.donor&&q.shaft===null&&!q.travel.lastFault,')
swap('    if(a.mounted)assert(!a.calling&&a.busy&&!a.capsule&&!a.canBoard&&role());','''    observe67(record,a);
    if(a.mounted&&role())assert(!a.calling&&a.busy&&!a.capsule&&!a.canBoard);''')
swap('    pendingInput.push(["rail",k]);b.click();reads.clicks.push([report.ticks,k,recalling()]);','''    logControl67('rail',k,b);pendingInput.push(["rail",k]);b.click();reads.clicks.push([report.ticks,k,recalling()]);''')
swap('    pendingInput.push(["yard",key]);b.click();report.reads.clicks.push([report.ticks,key]);','''    logControl67('yard',key,b);pendingInput.push(["yard",key]);b.click();report.reads.clicks.push([report.ticks,key]);''')
swap('  const click = (key) => {','  let logControl67;\n  const click = (key) => {')
coach=prior[prior.index('  function coach(){'):prior.index('  function leg(label,')]
coach=coach.replace("segmentID='coach';event('outside-coach');","stage='coach';capture('outside-coach');").replace("event('outside-again');","capture('outside-again');")
leg=onfoot[onfoot.index('  function leg66('):onfoot.index('  report.station=')].replace('mark66(label);','capture(label);')
body=(base/'journey67.js').read_text().replace('/*COACH*/',coach).replace('/*WALK*/',leg)
s=s[:s.index('  let sampleHardware;')]+body+s[s.index('  use("call");assert(recalling());'):]
# Positive trip only. Never intervene in movement or call a non-UI board method.
s=s[:s.index('  assert(!rail.board()')]+'''  for(let j=0;j<12700&&recalling();j++)tick(1,6);
  capture("stopped");
  assert(!recalling()&&!phys.railWindow&&car()[2]===0);
  if(car()[1]===highM&&call().fault===""&&d.m02CanBoard==="true"){
'''+s[s.index('    tick(12,3);capture("high");'):]
swap('    use("board");stepUntil','    stage="tide-rider";use("board");stepUntil')
swap('  report.tour.final=guide.snapshot();','''  report.session67.finished=new Date().toISOString();report.session67.end=where67();
  report.tour.final=guide.snapshot();''')
files['yard.mjs']=s
if not out.exists():
 out.mkdir(mode=0o700)
 for k,b in files.items():(out/k).write_text(b)
else:
 for k,b in files.items():assert (out/k).read_text()==b,k
pins=verify(d65,c,out)
pins.update(parent66='3c324550f2d7eea0e8542de2c7dc81fb419226a5',down=sha(files['down65.mjs'].encode()),node='v24.24.0',driver={k:sha((base/k).read_bytes()) for k in ['journey67.js','native67.py','launch.sh']})
if (out/'pins.json').exists():assert json.loads((out/'pins.json').read_text())==pins
else:(out/'pins.json').write_text(json.dumps(pins,indent=2)+'\n')
print('Verified original 63, runtime, and isolated observer',pins['observer']['yard.mjs'],flush=True)
