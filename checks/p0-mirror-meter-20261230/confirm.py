"""Add only GC observation to a freshly assembled A or B host and stop after the first region."""
import sys
from pathlib import Path
assert __debug__
out=Path(sys.argv[1]).resolve()
def once(s,a,b):
 assert s.count(a)==1
 return s.replace(a,b)
host=out/'host.mjs'
s=host.read_text()
assert 'meter": "8de798' not in s
# No GC request, V8 option, simulation control, sample filter or timer injection.
s=once(s,'    rail.updateUI();\n    for (let j = 0; j < 6; j++)',"""
    const {PerformanceObserver}=require('node:perf_hooks')
    const gc=[]
    const note=list=>{for (const e of list)gc.push([e.startTime,e.duration,e.detail.kind,e.detail.flags])}
    const observer=new PerformanceObserver(list=>note(list.getEntries()))
    observer.observe({entryTypes:['gc']})
    const timedCode=sha(String(timed))
    rail.updateUI();
    for (let j = 0; j < 6; j++)""")
s=once(s,"        flush('run.json', output);\n        console.log(cfg.mode, region, 'complete', sealed().steps, fix(performance.now() / 1e3));", """
        assert.equal(region,'plain')
        await next();await next()
        note(observer.takeRecords())
        observer.disconnect()
        assert.equal(output.rows.length,128)
        // First read is after all independent timings.
        output.history={count:canvas.__p0Frames55().length}
        assert.equal(output.history.count,cfg.mode==='B'?0:164)
        output.gc=gc
        output.timedCode=timedCode
        output.ok=true
        flush('run.json',output)
        console.log('plain check',cfg.mode,output.rows.length,gc.length)
        return""")
assert 'global.gc(' not in s
(out/'confirm.mjs').write_text(s)
