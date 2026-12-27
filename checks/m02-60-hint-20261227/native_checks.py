"""Run the approved synthetic native checks serially. Modify test adapters only."""
from rebuild import *
from audit import guard
from time import monotonic
drv=P/'drivers';b0=B/'private/drivers';cand=P/'candidate'
cold0='a2b5a89978246cb8584e14a135bcb8c518be91a6ef12a921c2edfbcbb76c22ca'
candSource='1039fa1e1825adff7ad44ea817e3c03f993ff712fce70c8131929a51191792cc'
candWeb='64218a2c28f8b38d6701ceeca1da8e215aead23d1f445aff0c6179ca47d1ed64'
def prepare():
    check()
    build=j(cand/'result.json')
    assert (build['source'],build['web'])==(candSource,candWeb)
    for k in ['before.json','before.tsv','station.patch']:
        assert (b0/k).read_bytes()==(D/k).read_bytes()
        put(drv/k,(D/k).read_bytes())
    put(drv/'build.json',(cand/'result.json').read_bytes())
    cold=pin(b0/'cold.mjs',cold0).decode()
    cold=swap(cold,"'"+meta['source']+"'", "'"+meta['source']+"','"+candSource+"'")
    cold=swap(cold,"'"+meta['web']+"'", "t.hash==='"+meta['source']+"'?'"+meta['web']+"':'"+candWeb+"'")
    put(drv/'cold.mjs',cold.encode())
    auth=h(drv/'cold.mjs')
    raw=pin(b0/'native.mjs','e9ce1db97ebd0087e42cde9a539f56e73e8b1680510c9974e029fee4637b6a7e').decode()
    raw=swap(swap(raw,cold0,auth),'build.patch,sha','build.stationPatch,sha')
    raw=swap(raw," const events=[],refused=[],travel=[],transfer=[]",r""" const events=[],refused=[],travel=[],transfer=[]
 const counters={ui:0,stand:0,insideUI:0,shape:0,remote:0,release:0,scan:0,rideStand:0,rideTicks:0}
 const checks=[],snap=(k)=>checks.push({event:k,n:stats.ticks,...counters,index:ctxIndex(),trains:calls()[0]})
 const ctxIndex=()=>canvas.__p0SealedRead().fullIndexes
 let ui=false,ride=false,press=false
 counters.lockRays=0
 Error.stackTraceLimit=30
 const wrap=(obj,key,fn)=>{const f=obj[key];obj[key]=function(...args){return fn(()=>f.apply(this,args),args)}}
 wrap(r,'updateUI',run=>{ui=true;counters.ui++;try{return run()}finally{ui=false}})
 wrap(r,'tick',run=>{ride=r.calling();if(ride)counters.rideTicks++;try{return run()}finally{ride=false}})
 wrap(phys,'canStand',run=>{counters.stand++;if(ui)counters.insideUI++;if(ride)counters.rideStand++;return run()})
 wrap(w,'intersectionsWithShape',run=>{counters.shape++;return run()})
 wrap(phys,'stream',(run,args)=>{if(args[1])counters.remote++;else if(args[1]===null)counters.release++;return run()})
 wrap(w,'castRay',run=>{if(press&&new Error().stack.includes('stockSafe'))counters.lockRays++;return run()})
 wrap(w,'castShape',run=>{counters.scan++;return run()})
 snap('start')
""")
    raw=swap(raw,'async({service,stats','async({canvas,service,stats')
    raw=swap(raw,'events.push(e);console.log','snap(name);events.push(e);console.log')
    raw=swap(raw,"r.updateUI();dry();refused.push(name)","snap(name);r.updateUI();dry();refused.push(name)")
    raw=swap(raw,"   call.click();assert(r.calling()","""   snap('press')
   press=true;try{call.click()}finally{press=false}snap('dispatch');assert(r.calling()""")
    raw=swap(raw,"   if(delta&&!firstMotion)firstMotion=stats.ticks","""   if(delta&&!firstMotion){firstMotion=stats.ticks;snap('first-motion')}
   if(tickId===192)snap('acceleration')""")
    raw=swap(raw," const trace=tsv(",""" snap('end-run')
 assert.equal(counters.insideUI,0);assert.equal(counters.rideTicks,travel.length)
 assert.equal(counters.rideStand,travel.length)
 put('counters.json',JSON.stringify(checks,null,2))
 const trace=tsv(""")
    put(drv/'native.mjs',raw.encode())
    leave=swap(swap((K/'leave.mjs').read_text(),cold0,auth),meta['source'],candSource)
    put(drv/'leave.mjs',leave.encode())
    save(P/'drivers.json',{k:h(drv/k) for k in ['cold.mjs','native.mjs','leave.mjs','build.json','before.json','before.tsv','station.patch']})
def run(mode):
    check()
    if mode=='prepare':return prepare()
    assert all(h(drv/k)==v for k,v in j(P/'drivers.json').items())
    assert tree(inventory(cand/'coach'))==candSource and webhash(inventory(cand/'runner/web'))==candWeb
    if mode in ('full','brake'):
        args=[drv/'native.mjs',T,cand,P/mode,F/'local/cue',drv/'cold.mjs']+(['brake'] if mode=='brake' else [])
    elif mode=='leave':args=[drv/'leave.mjs',T,cand,P/mode]
    elif mode=='deny':args=[receipt/'deny.mjs',T,cand,P/mode]
    elif mode.startswith('idle-') or mode.startswith('time-'):
        key=mode.split('-')[1]
        args=[receipt/'sample.mjs',T,{'108':orig,'60':base,'fix':cand}[key],P/mode]
    else:raise ValueError(mode)
    start=monotonic()
    subprocess.run(['node',*args],check=True,env=env(P))
    g=guard(P/mode)
    print('PASS',mode,'s',round(monotonic()-start,3),'ticks',g['ticks'],'indexes',g['indexes'],'remote',g['remote'],'windows',g['windows'],flush=True)
    if mode in ['full','brake']:
        for k in ['motion.tsv','copy.local.json']+(['transfer.tsv'] if mode=='full' else []):
            assert h(P/mode/k)==h(B/'private'/mode/k)
    assert tree(inventory(cand/'coach'))==candSource
if __name__=='__main__':
    for m in sys.argv[1:]:run(m)

