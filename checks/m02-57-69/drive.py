"""Generate an input-only ride check using 55's original host, steering, and skinned-vertex audit."""
import sys,json
from pathlib import Path
from hashlib import sha256
if not __debug__:raise SystemExit("assertions required")
folder,drivers=map(Path,sys.argv[1:3])
mode=sys.argv[3]
assert mode in ['cue','legacy']
base=(folder/'drive.mjs').read_text()
assert sha256(base.encode()).hexdigest()=='92e3a8198b53dc229ee6b58b6226cf382c25cde0307881fff149db9f36641c69'
survey=(drivers/'survey.mjs').read_text()
def sub(a,b):
    global base
    assert base.count(a)==1,a
    base=base.replace(a,b)
def cut(a,b,text):
    global base
    i=base.index(a)
    j=base.index(b,i)
    base=base[:i]+text+base[j:]
sub("import assert", "import {disk} from './disk.mjs'\nimport assert")
sub(" log('station')",survey[survey.index(' const test='):survey.index(" log('station')")]+" log('station')")
sub('assert(stats.ticks<5200)','assert(stats.ticks<7500)')
if mode=='cue':
    sub('for(let i=0;projected()<target;i++){assert(i<1500);step()}',"""if(label==='north'){
     let slow=false
     while(!snap().notice.includes('建议制动')){
       assert(q()[0][1]<79.5,'missing visible brake cue')
       step()
       if(!slow&&snap().notice.includes('前方试停')){log('slow-notice');slow=true}
     }
     assert(slow)
     log('brake-cue')
     step(12)
     key('KeyW',false)
     step(6)
     log('coast-before-brake')
   }else for(let i=0;projected()<target;i++){assert(i<1500);step()}""")
    sub("   key('KeyW',false)\n   const brake", "   if(label!=='north')key('KeyW',false)\n   const brake")
    sub("assert.equal(s,81.00395234690369)","assert(s>78.32&&s<80.76&&snap().notice.includes('点下车检查'))")
    sub(" const dir=f.right.clone().negate()"," const dir=f.f.clone().sub(f.right).setY(0).normalize()")
sub("!inPatch(80.759999)","!inPatch(78.319999)")
sub(" const from=new V(1,0,-1)", """ const probe=test(3.15,-1,.02,true),shoulder=test(2.02,-1,0)
 assert(probe.carFree&&!probe.goal.reason&&probe.center==='1,-3'&&probe.goal.id===probe.center)
 assert(probe.exit.motion&&probe.board.motion&&probe.corridors[2].n===16)
 assert.equal(shoulder.goal.reason,'owner')
 put('landing.local.json',JSON.stringify({probe,shoulder}))
 const from=new V(1,0,-1)""")
sub('assert(landing.distanceTo(new V(36.342713891,3.510489304,-66.67440593))<.0001)','assert(landing.distanceTo(probe.goal.foot)<.00001)')
sub(" assert(game.localUse());transfer('board')", """ assert(game.localUse());transfer('board')""")
sub('for(let i=0;q()[0][1]>80.54;i++){assert(i<155);step()}',"for(let i=0;q()[0][1]>78.25;i++){assert(i<300);step()}")
sub('assert(q()[0][1]<80.76)','assert(q()[0][1]<78.32)')
sub(" log('refuse-adjacent')",""" const adjacent=test(3.15,-1,.02,true)
 log('refuse-adjacent',{center:adjacent.center,footChunk:adjacent.goal.id,reason:adjacent.goal.reason})""")
sub("return {status:'NATIVE_COMPLETED',steps:","return {status:'NATIVE_COMPLETED',probe,shoulder,adjacent,steps:")
with (drivers/(mode+'.mjs')).open('x') as dest:dest.write(base)
