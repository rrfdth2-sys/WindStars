"""One short reversed-order launch-only check after the A/B/A callback outlier.
Generate the observer from route.mjs. No product file or asset is rewritten."""
from pathlib import Path
import sys
if not __debug__:raise RuntimeError('assertions required')
s=Path(__file__).with_name('route.mjs').read_text()
s=s[:s.index('function click(id)')]+s[s.index('async function launch()'):s.index(" click('settings');assert.equal(el('quality')")]+"""
 await clock();await clock();obs.disconnect()
 assert.equal(pres.length,6);assert.equal(gps.length,6);assert.equal(callbacks.length,1)
 assert.equal(B,!!run.tree);assert.equal(segments.length,10)
 Object.assign(run,{pres,gc,events,gps,solves,steps,callbacks,segments,peakKiB:process.resourceUsage().maxRSS,routeMemory:process.memoryUsage()})
 run.webAfter=verifyFileSet()
 write(join(out,'birth.json'),J(run)+'\\n',{flag:'wx'})
 console.log('birth-only',mode,segments,run.tree)
 if(process.argv[8]){assert(B);const {compare}=await import(pathToFileURL(process.argv[8]));compare(__compiled,out)}
}
try{await launch();process.exit(0)}
catch(e){console.error(String(e.stack||e).slice(0,1400));process.exit(1)}
"""
def replace(a,b):
 global s
 assert s.count(a)==1,a
 s=s.replace(a,b)
replace('run.hooked=sha(observed)',"""
const segments=[]
let measure
globalThis.__cut=label=>{
 const w=performance.now(),c=process.threadCpuUsage()
 if(measure)segments.push([label,r(w-measure[0]),(c.user+c.system-measure[1])/1000])
 measure=[w,c.user+c.system]
}
globalThis.__treeCost=(fn,a,b)=>{
 assert(!run.tree)
 const start=begin(),result=fn(a,b)
 run.tree=delta(start);assert(result);globalThis.__compiled={cells:a,registry:b,tree:result,build:fn};return result
}
observed=patch(observed,'b.simBegin(),','__cut("enter"),b.simBegin(),')
observed=patch(observed,'b.simEnd();','b.simEnd();__cut("steps");')
observed=patch(observed,'v(i.position.x,i.position.z,h),z(i.position.x,i.position.z,h,i.position.y,i.zoom),gl.forEach(',
'__cut("presentation"),v(i.position.x,i.position.z,h),__cut("eco"),z(i.position.x,i.position.z,h,i.position.y,i.zoom),__cut("cover"),gl.forEach(')
observed=patch(observed,'b.renderBegin(),','__cut("hud"),b.renderBegin(),')
observed=patch(observed,'a.render(d,i),J.active()', '__cut("mirror"),a.render(d,i),__cut("list"),J.active()')
observed=patch(observed,'b.end(O),','b.end(O),__cut("post"),')
run.hooked=sha(observed)""")
replace('run.seal=sha(source);',"""if(B)source=patch(source,'Z=x&&we&&z?ut(l,z):void 0','Z=x&&we&&z?__treeCost(ut,l,z):void 0')
  run.seal=sha(source);""")
replace(' env.raf(at)',' __cut("start");env.raf(at);__cut("exit")')
with Path(sys.argv[1]).open('x')as f:f.write(s)
