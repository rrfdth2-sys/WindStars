"""Instrument copies of 61's adapter. No simulation file or replay input is changed."""
from station import *
games={'108':orig,'61':base,'join':cand}
def setup():
    check()
    # Exact 61 counters, identical host and input across versions.
    sample=pin(prior.receipt/'sample.mjs','5d0a07be90ec8706131b264fa9449cc500a41a141f80f1a05c3da9417193a6ed').decode()
    sample=swap(sample,prior.meta['source'],meta['source'])
    sample=swap(sample,"'"+meta['source']+"'].indexOf", "'"+result['source']+"'].indexOf")
    sample=swap(sample,"['108','60','fix']","['108','61','join']")
    sample=swap(sample,'rev===2&&offer','rev>0&&offer')
    sample=swap(sample,'if(instrument&&rev!==1)','if(instrument)')
    auth=h(drv/'cold.mjs')
    assert auth==j(P/'station-drivers.json')['cold.mjs']
    sample=swap(sample,cold0,auth)
    sample=swap(sample,'  const stacks=[]',"""  const trial=document.body.children.flatMap(u=>u.children).find(u=>u.dataset.m02==='trial')
  assert.equal(!!trial,rev===2)
  const stacks=[]""")
    sample=swap(sample,'    assert.equal(trains,d.m02DualTrains)','    assert(!trial||trial.hidden)\n    assert.equal(trains,d.m02DualTrains)')
    sample=swap(sample,"  let inUI=0","  let totals={}\n  let inUI=0")
    sample=swap(sample,"        if(measured&&ui){","        if(measured)totals[key]=(totals[key]||0)+1\n        if(measured&&ui){")
    sample=swap(sample,"    measured={};","    totals={};measured={};")
    sample=swap(sample,"    if(instrument)summary.inUI=measured","    if(instrument){summary.inUI=measured;summary.all=totals}")
    sample=swap(sample,"'intersectionWithShape','castRay'","'intersectionWithShape','castRay','castShape'")
    put(drv/'counter.mjs',sample.encode())
    # Mark exact phase boundaries in the host's tick. Keep query wrappers out of timing.
    cold=(drv/'cold.mjs').read_text()
    cold=swap(cold,'  const tick=(n=1,q=nil)=>{',"""  const stamp=()=>{
    const z=process.threadCpuUsage()
    globalThis.measurements?.push(performance.now(),(z.user+z.system)/1000)
  }
  const tick=(n=1,q=nil)=>{""")
    cold=swap(cold,'     r.restoreHero()','     stamp();r.restoreHero()')
    cold=swap(cold,'     world.tick(p);school.tick(1/60,p,0)','     stamp();world.tick(p);school.tick(1/60,p,0);stamp()')
    cold=swap(cold,'r.draw(1);r.updateUI();stats.ticks++','r.draw(1);stamp();r.updateUI();stamp();stats.ticks++')
    cold=swap(cold,'     assert.equal(r.busy(),!phys.capsule.isEnabled())','     assert.equal(r.busy(),!phys.capsule.isEnabled());stamp()')
    put(drv/'phase-host.mjs',cold.encode())
    sample=swap(sample,'drivers/cold.mjs','drivers/phase-host.mjs')
    sample=swap(sample,auth,h(drv/'phase-host.mjs'))
    sample=swap(sample,"import {createHash}", "import {execFileSync} from 'node:child_process'\nimport {createHash}")
    sample=swap(sample,"  const V=T.Vector3",r"""  assert(!instrument)
  const cpu=Number(process.argv[6])
  assert(Number.isInteger(cpu)&&cpu>=0)
  execFileSync('taskset',['-pc',String(cpu),String(process.pid)])
  const sched=()=>{
    const here=Number(read('/proc/thread-self/stat','utf8').split(') ')[1].split(' ')[36])
    assert.equal(here,cpu)
    const [used,wait,slices]=read('/proc/thread-self/schedstat','utf8').trim().split(/\s+/).map(Number)
    const ticks=read('/proc/stat','utf8').split('\n').find(l=>l.startsWith('cpu'+cpu+' ')).trim().split(/\s+/).slice(1,9).map(Number)
    return {cpu:here,used,wait,slices,ticks}
  }
  const V=T.Vector3""")
    i=sample.index('  }else{\n    // No wrappers')
    e=sample.index('  const step=',i)
    sample=sample[:i]+"  }\n"+sample[e:]
    sample=swap(sample,'    tick(1,v)','    globalThis.measurements=[];tick(1,v)')
    sample=swap(sample,'    perStep.push([stats.ticks,count()-index,+offer,sealed().active,elapsed,uiMs-ui])',"""    const a=globalThis.measurements
    assert.equal(a.length,12)
    const parts=[]
    for(let i=2;i<12;i+=2)parts.push(a[i]-a[i-2],a[i+1]-a[i-1])
    perStep.push([stats.ticks,count()-index,+offer,sealed().active,a[10]-a[0],a[11]-a[1],...parts,elapsed])""")
    sample=swap(sample,'    const c0=process.threadCpuUsage()','    const cpuBefore=sched(),c0=process.threadCpuUsage()')
    sample=swap(sample,'    const c=process.threadCpuUsage(c0)','    const c=process.threadCpuUsage(c0),cpuAfter=sched()')
    sample=swap(sample,'      summary.ms={tick:stat(4),ui:stat(5),threadCpu:(c.user+c.system)/1000}',"""      const dt=cpuAfter.ticks.map((x,i)=>x-cpuBefore.ticks[i])
      summary.scheduler={cpu:cpuAfter.cpu,runningMs:(cpuAfter.used-cpuBefore.used)/1e6,
        waitMs:(cpuAfter.wait-cpuBefore.wait)/1e6,slices:cpuAfter.slices-cpuBefore.slices,
        ticks:dt.reduce((a,b)=>a+b,0),idle:dt[3],steal:dt[7]}
      summary.ms={tick:stat(4),cpu:stat(5),ui:stat(12),uiCpu:stat(13),threadCpu:(c.user+c.system)/1000}""")
    put(drv/'timed.mjs',sample.encode())
    for k in ['counter.mjs','timed.mjs','phase-host.mjs']:subprocess.run(['node','--check',drv/k],check=True)
    save(P/'probe-drivers.json',{k:h(drv/k) for k in ['counter.mjs','timed.mjs','phase-host.mjs','cold.mjs']})
def measure(mode):
    assert all(h(drv/k)==v for k,v in j(P/'probe-drivers.json').items())
    count=mode.startswith('idle-')
    game=games[mode.split('-')[1]]
    m=j(game/'result.json')
    assert tree(inventory(game/'coach'))==m['source'] and webhash(inventory(game/'runner/web'))==m['web']
    args=[drv/('counter.mjs' if count else 'timed.mjs'),T,game,P/mode,'full',os.environ.get('CORE','3')]
    print('RUN',mode,flush=True)
    start=monotonic()
    subprocess.run(['nice','-n','15','node',*args],check=True,env=env(P))
    g=guard(P/mode);x=j(P/mode/'result.json')
    ref=j(prior.receipt/'idle.json')['108' if game==orig else 'fix']
    assert g['ticks']==g['solves']==689 and g['remote']==0 and g['windows']=={'9':689}
    assert x['instrument']==count and x['samples']==683 and x['trace']==ref['trace'] and x['byStep']==ref['byStep']
    assert [q['indexes'] for q in x['periods']]==[4,7,2,7,2]
    assert all(q['steps']==z['steps'] and q['offers']==z['offers'] for q,z in zip(x['periods'],ref['periods'],strict=True))
    print('PASS',mode,round(monotonic()-start,2),flush=True)
if __name__=='__main__':
    for mode in sys.argv[1:]:
        if mode=='prepare':setup()
        else:measure(mode)

