"""R8 stock and isolated delta through their own launchers. Echo fixed-step telemetry only."""
from pathlib import Path
import sys,hashlib
assert __debug__
H110=Path(__file__).resolve().parent
C=Path(sys.argv.pop(1)).resolve()
P=Path(sys.argv.pop(1)).resolve()
assert hashlib.sha256((C/'web107.py').read_bytes()).hexdigest()=='f3f1440e6352461805be35fafde14f2e96589a268896624a16dfb2d56ae2a1a9'
assert hashlib.sha256((P/'station.js').read_bytes()).hexdigest()=='8ad89125d7132c31dbb8dbb71832d140227ea82061876db507e605db8438a915'
source=(C/'web107.py').read_text()
source=source.replace('42feaa8eb47709a91c06c19a49a1e296ed464ec902a45502ebaba044652db4f1','2776ec1b3ee2026b1a964aeeb47a9b282f3b01ebd503c769e8c497c5c0923634')
source=source.replace('27168a50b9383ae40a201559f4681d87e987e417095a49f807074dee3f433daa','8b27107dde75699c894605ba9bd2983449a119000882e51f8748449c47d6120e')
source=source.replace('near-A/input.json','ride-A/input.json')
source=source.replace(' edits[0][1]=t',""" t=one(t,'this.steps.push(r)','''{const c=document.querySelector("#world"),s=c.__p0SealedRead(),g=c.__p0Guard53();
 const q=c.dataset.m02Coach?JSON.parse(c.dataset.m02Coach):null;
 const y=!q&&c.dataset.m02UnifiedYard?JSON.parse(c.dataset.m02UnifiedYard):null;
 r.ok=!!(s.buffers.length===2&&s.buffers.every(Boolean)&&!s.fallback&&g.vehicles===5&&g.lifts===2&&!g.fallbacks&&s.total===7784&&
    (q?(q.receiver&&!q.donor&&q.shaft===null&&q.same&&!q.hold):y?(y.receiver.closed&&y.receiver.bufferSolid&&y.receiver.bufferEnabled&&!y.receiver.authority&&!y.routeGrant):false));
 r.tick=s.steps;r.active=s.active;
 if(q)r.rail={phase:q.phase,s:q.s,v:q.v,brake:q.brake,body:q.body,h:q.travel.headChecks,b:q.travel.shapeChecks,
   pre:q.travel.motion83.samples,miss:q.travel.motion83.surveyMiss,cert:q.travel.support110,door:q.door};
 this.steps.push(r)}''')
 edits[0][1]=t""")
source=source[:source.index("e=one(e,\"variant===")]
source+="""
e=e[:e.index('try{\\n assert(fresh&&host.entry')]
station=(P/'station.js').read_text()
station=station[:station.index(" await page.locator(")]
station=station.replace("'call'","'passenger'").replace('105 ','110 ')
# Trace only the ascent via the original M02 readout. Switching to the coach removes the yard panel.
e+=station+(H110/'webcut110.mjs').read_text()
putSame(L/'entry.mjs',e.encode())
putSame(L/'serial.py',(A/'serial.py').read_bytes())
subprocess.run(['node','--check',str(L/'entry.mjs')],check=True)
print(json.dumps(info))
"""
exec(compile(source,'<pinned-launcher-observer>','exec'))

