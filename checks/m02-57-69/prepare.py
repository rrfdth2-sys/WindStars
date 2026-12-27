"""Prepare the small local native drivers from pinned existing 54 and 55 checks."""
from pathlib import Path
from hashlib import sha256
from subprocess import run
import sys,os
if not __debug__:raise SystemExit('assertions required')
os.umask(0o077)
h,f,out=map(lambda x:Path(x).resolve(),sys.argv[1:4])
here=Path(__file__).parent.resolve()
def read(p,d):
    b=p.read_bytes()
    assert sha256(b).hexdigest()==d,p
    return b.decode()
def put(name,s):
    with (out/name).open('x') as fp:fp.write(s)
out.mkdir()
put('host.mjs',read(h/'host.mjs','c387345aa322f17c7626f6b3bd79b42d30456c2b5f3e79e5f79d135b30a5e776'))
run(['git','apply','-'],cwd=out,input=read(f/'host.patch','becb854311b549d1263125dc2909e2e8663a50802d3cf45e4464bd273c42cafe').encode(),check=True)
read(out/'host.mjs','2ba18d324008cf4520da00993455cc60d03c267c364e5e23c3e969ff2ecf2e00')
put('disk.mjs',read(h/'disk.mjs','516bf40966a0bb0669c8d35056e2f4e1e7b3ce1f090ad348660d60f6590f3504'))
base=read(h/'drive.mjs','5d60dc166d2a418023cb478a38e9276da83d2ed6a0d9082d5913703842b39c66')
src=read(f/'m02-dry-step.ts','cb05b8750c82b1ffe8fa986e4dfd3ae4fca1c7ba7528c4f409b94e5bac011ff1')
def patch(a,b):
    global base
    assert base.count(a)==1,a
    base=base.replace(a,b)
# Diagnostic only. Extract the very same moving-body test, with the actual world and physics.
pred=src[src.index(' function motionSafe'):src.index(' function clear(')].replace('a:Vec,b:Vec,duration:number','a,b,duration')
patch('out,land,put})','out,land,put,mod})')
patch('assert(stats.original)',"""assert(!stats.original&&stats.source==='e455a0a25030079109ea056bdd078e02d4ab746ef02803a4d4d03cd22d8643a2')
 const {entersCorridor}=await mod('cartography/m02-dry-step')""")
patch('assert(stats.ticks<5200)','assert(stats.ticks<7000)')
patch('  const other=g=>',pred+'\n  const other=g=>')
patch('  const body=new R.Cuboid',"""  const opposite=f.p.clone().addScaledVector(f.u,1.01).addScaledVector(f.right,-side*.58)
  const siblings=rim.parent.children.filter(m=>m.isMesh&&m.material?.color?.getHex()===0xcd9b59&&m.getWorldPosition(new V()).distanceTo(opposite)<.00001)
  assert(siblings.length===1&&siblings[0].visible&&rim.visible&&siblings[0].getWorldScale(new V()).distanceTo(size)<1e-6&&siblings[0].getWorldQuaternion(new T.Quaternion()).angleTo(rot)<1e-5)
  const body=new R.Cuboid""")
patch('const result={scene:[],body:[],rim:[],minimum:1','const result={scene:[],body:[],rim:[],far:[],motion:motionSafe(a,b,62/60),minimum:1')
patch('for(let j=1;j<=8;j++){','for(let j=1;j<=36;j++){')
patch('const t=j/8,next=a.clone().lerp(b,t).addScaledVector(up,.897+.2*Math.sin(t*Math.PI))','const t=j/36,next=a.clone().lerp(b,t).addScaledVector(up,.897+.40*4*t*(1-t))')
patch('if(edge)result.rim.push(j)','if(edge)result.rim.push(j);if(cargo.castShape(previous,Q,delta,rimBody,opposite,rot,zero,.01,1,true))result.far.push(j)')
patch('result.at=(j-1+mid)/8','result.at=(j-1+mid)/36')
patch("const directions=[]","const directions=[]")
patch("for(const angle of [Math.PI,0,Math.PI/2,3*Math.PI/4,Math.PI/4])","for(const angle of [Math.PI/2,3*Math.PI/4,Math.PI/4])")
patch('const y=z.foot',"""if(z.region!==goal.region||!z.clear){row.failed='region';break}
      const y=z.foot""")
patch("for(const [target,label] of [[39.31,'foothills'],[80.98,'north'],[91.55,'lake'],[114.5,'east']])", """const shortlist=[71,72,73,74,75,76,77,78,78.3,78.6,79,79.4,79.8,80.03,80.25,80.55,80.85,81.01]
 for(const [target,label] of [[39.31,'foothills'],...shortlist.map(x=>[x,'ring-'+x]),[91.55,'lake'],[114.5,'east']])""")
base=base[:base.index('   refuse(label)')]+"""
   const s=q()[0][1],f=frame(s),edge=service.line.routes.main.at(s).edgeId
   assert(!d.m02Station&&r.mounted()&&speed().dataset.arm==='brake'&&q()[0][2]===0)
   const tests=label.startsWith('ring')?[[3.15,.02],[2.02,0]]:[[3.15,.02],[2.02,0],[3.30,.02]]
   const c=tests.map(([lat,a])=>test(lat,-1,a,true))
   const record={label,edge,state:snap(),guard:guard(),c}
   details.push(record);put(label+'.json',JSON.stringify(record,null,2)+'\\n')
   console.log('survey',s,edge,c.map(x=>[x.goal.reason,x.center,x.goal.id,x.goal.rise,x.exit?.minimum,x.exit?.scene.length,x.exit?.motion,x.corridors?.map(z=>z.n)]))
 }
 assert.equal(JSON.stringify(save()),validSave)
 return {status:'SURVEY_ONLY',events,details,trace:sha(JSON.stringify(trace)),peak:Math.max(...trace.map(t=>Math.abs(t[2]))),others}
})
"""
put('survey.mjs',base)

