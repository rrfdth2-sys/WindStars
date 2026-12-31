"""Make independent restart drivers from the immutable first attempt.
Only the caller's own disposable test directory from this run is allowed.
No autoloaded player directory, copying a Chromium profile or save imports."""
from pathlib import Path
import sys,os,json,hashlib
from seal import restore
if not __debug__:raise RuntimeError()
base=Path(__file__).resolve().parent
os.umask(0o077)
def digest(b):return hashlib.sha256(b).hexdigest()
def orig(key):return(base/key).read_text()
def replace(s,a,b):
 assert s.count(a)==1,a
 return s.replace(a,b)
def write(name,text):
 q=base/name
 if q.exists():assert q.read_text()==text,q
 else:
  with q.open('x')as f:f.write(text)
 return digest(text.encode())
drivers=json.loads(orig('drivers.json'))
assert all(digest((base/k).read_bytes())==v for k,v in drivers.items())
a=restore('closed')
assert a['receipt']['hold']=='guard advance 6 7493' and a['frames'][-1]['n']==7493
assert a['receipt']['fresh'] and a['receipt']['documents']==1 and a['once']['exit']==1
resume=orig('drive.mjs')
resume=replace(resume,'One fresh,','New process, same test slot,')
resume=replace(resume,'One new Web profile,','Second segment on the same isolated Web test profile,')
resume=replace(resume,"profile=path.join(dir,'Profile')","onlyPrevious=path.resolve(work,'..','trip','touch'),profile=path.join(onlyPrevious,'Profile')")
resume=replace(resume,"assert(p.fresh)","assert(!p.fresh&&path.basename(work)==='continuation')")
resume=replace(resume,'test:{directory:dir','test:{directory:onlyPrevious')
resume=replace(resume,'assert(rootResponse.fresh&&','assert(!rootResponse.fresh&&')
# The physical checks are always required. The separate coach composite
# includes !host.busy() and must not be used as a permanent physical buffer.
resume=replace(resume,"const ok=x=>", """const permitObservation=x=>x.closed.length>0&&(x.closed.every(Boolean)||(
 x.closed.length===3&&x.closed[0]===false&&x.closed.slice(1).every(Boolean)&&
 x.service==='m02.ridge-tide'&&x.tide?.live&&(x.busy||x.call)&&!x.yard.length&&
 x.coach?.brake==='brake'&&x.coach.v===0&&!x.coach.door&&!x.coach.lock&&!x.coach.donor&&!x.coach.shaft))
const ok=x=>""")
resume=replace(resume,'&&x.closed.length>0&&x.closed.every(Boolean)&&x.buffers','&&permitObservation(x)&&x.buffers')
a0=resume.index(' const meadow=await')
b0=resume.index(" await tap('#map')",a0)
resume=resume[:a0]+""" const original=await waitFor(v=>v.n>=24&&v.ground&&!v.dialog&&!v.busy&&v.anim==='idle',244,'restarted')
 assert(ok(original)&&original.stick&&original.cap&&!original.call&&original.car[2]===0)
 mark('reopen',{n:original.n,position:original.p,slot:await progress(),fresh:rootResponse.fresh})
 const landingGap=q=>Math.hypot(q.p[0]+94.56,q.p[2]+194.12,q.p[1]-29.07)
 if(landingGap(original)>.68){
 // Only the start of segment B may use the UI map if the save came up elsewhere.
 mark('separate-origin-needed',{n:seen().n,p:seen().p})
"""+resume[b0:]
resume=replace(resume,'target=[-61.76425,-202.82183]','target=[-94.56,-194.12]')
a0=resume.index(" await advance(18);snap('platform')")
b0=resume.index(" let consumed=0",a0)
resume=resume[:a0]+""" await advance(18);snap('separate-origin')
 }
 await advance(18)
 const here=seen()
 if(landingGap(here)>.24&&landingGap(here)<.76&&!enabled(here.rail,'call')){
  await walk(ui,[['to-call-button',-94.56,-194.12,.15,'steady',295]])
 }
 await until('ready',165);snap('upper')
 assert(landingGap(seen())<.78&&seen().tide?.live&&!seen().tide?.fault&&seen().car[2]===0&&!seen().board)
 mark('progress',{n:seen().n,slot:await progress()})
"""+resume[b0:]
# Capture steps of passive render advances while closing; restart separate.
resume=replace(resume,'p.last=await progress();p.lastAt=seen().p;write()','p.last=await progress();p.lastAt=seen().p;p.lastN=seen().n;write()')
md={'resume.mjs':write('resume.mjs',resume),'restart-lines.jsonl':digest((base/'restart-lines.jsonl').read_bytes()),'stick.mjs':drivers['stick.mjs']}
launcher=orig('once.py').replace('drive.mjs','resume.mjs').replace('drivers.json','resume-drivers.json').replace('start.jsonl','restart-lines.jsonl')
launcher=replace(launcher,'assert not work.exists()',"""# Require the exact stopped run, with fresh first-session provenance.
assert work.name=='continuation'
import stat
prev=work.parent/'trip'
assert not prev.is_symlink()
saved=prev/'touch'
assert not saved.is_symlink() and stat.S_ISDIR((saved/'Profile').lstat().st_mode)
assert json.loads((prev/'once.json').read_bytes())==json.loads(__import__('lzma').decompress((here/'closed'/'once.json.xz').read_bytes()))
record=json.loads((here/'closed'/'record.json').read_bytes())
assert sha(saved/'frames.jsonl')==record['frames']['hash'] and sha(prev/'orders.jsonl')==record['orders']['hash']
rc=json.loads((saved/'receipt.json').read_bytes())
assert rc['fresh'] and rc['documents']==1 and rc['hold']=='guard advance 6 7493' and not rc['errors']
assert rc['source']==b['source'] and rc['manifest']==b['manifest']
assert not work.exists()""")
md['resume-run.py']=write('resume-run.py',launcher)
issuer=replace(orig('issue.py'),"and p['fresh'] and","and not p['fresh'] and d.name=='continuation' and")
issuer=replace(issuer,"assert all(r['closed']) and","""assert all(r['closed']) or (
 r['closed']==[False,True,True] and r['service']=='m02.ridge-tide' and r['tide']['live'] and
 (r['busy'] or r['call']) and not r['yard'] and r['coach']['brake']=='brake' and not r['coach']['v'] and
 not r['coach']['door'] and not r['coach']['lock'] and not r['coach']['donor'] and not r['coach']['shaft'])
assert""")
md['resume-issue.py']=write('resume-issue.py',issuer)
write('resume-drivers.json',json.dumps(md,indent=2)+'\n')
print(md)
