"""Separate high-station run. Use the persisted start and the visible call button directly."""
import hashlib,json,sys,os
from pathlib import Path
from seal import restore,here
if not __debug__:raise RuntimeError()
os.umask(0o077)
def replace(s,a,b):
 assert s.count(a)==1,a
 return s.replace(a,b)
def write(name,text):
 q=here/name
 if q.exists():assert q.read_text()==text,q
 else:
  with q.open('x')as f:f.write(text)
 return hashlib.sha256(text.encode()).hexdigest()
p=json.loads((here/'resume-drivers.json').read_bytes())
assert all(hashlib.sha256((here/k).read_bytes()).hexdigest()==v for k,v in p.items())
v=(here/'resume.mjs').read_text()
a=v.index(" if(landingGap(original)>.68)")
b=v.index(" await until('ready',165);snap('upper')",a)
v=v[:a]+""" // This test starts at the autosaved platform. No atlas entry or save import.
 await advance(18)
 const here=seen(),ready=enabled(here.rail,'call')
 mark('initial-button',{n:here.n,position:here.p,rail:here.rail})
 assert(landingGap(here)<4.8&&here.ground&&!here.busy&&here.cap&&!here.call,'saved station required')
 if(!ready&&landingGap(here)>.24){
  await walk(ui,[['to-call-button',-94.56,-194.12,.15,'steady',455]])
 }
"""+v[b:]
v=replace(v,"path.basename(work)==='continuation'","path.basename(work)==='high-station'")
v=replace(v,'landingGap(seen())<.78','landingGap(seen())<4.8')
v=v.replace('(?:drive|stick)','(?:high|stick)')
v=replace(v,"const pick='button[data-layer=\"L+1\"]'\n",'')
v=replace(v,'Second segment on','High-station segment on')
q=(here/'resume-run.py').read_text().replace('resume-drivers.json','high-drivers.json').replace('resume.mjs','high.mjs')
q=replace(q,"assert work.name=='continuation'","""assert work.name=='high-station'
from seal import restore
stopped=restore('map-hold')
trial=work.parent/'continuation'
assert stopped['once']['exit']==1 and stopped['receipt']['hold'] and not stopped['receipt']['errors']
assert json.loads((trial/'once.json').read_bytes())==stopped['once']
assert sha(trial/'touch'/'frames.jsonl')==json.loads((here/'map-hold'/'record.json').read_bytes())['frames']['hash']""")
u=replace((here/'resume-issue.py').read_text(),"d.name=='continuation'","d.name=='high-station'")
md={k:p[k]for k in ['restart-lines.jsonl','stick.mjs']}
for key,body in [('high.mjs',v),('high-run.py',q),('high-issue.py',u)]:
 md[key]=write(key,body)
write('high-drivers.json',json.dumps(md,indent=2)+'\n')
print(md)
