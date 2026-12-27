"""Retain the four approaches and the unassisted home run. Add an actual dismount, walk and return."""
from station import *
def setup():
    check()
    root=N/'private/drivers'
    pins=j(assist/'drivers.json')
    code=pin(root/'host.mjs',pins['host.mjs']).decode()
    for k in ('source','web','baseSource','reference','launcher'):code=swap(code,other[k],result[k])
    code=swap(code,'     counts[sample.active]',"""     assert(!r.calling()&&!phys.railWindow&&phys.chunks.size===9)
     counts[sample.active]""")
    put(drv/'host.mjs',code.encode())
    put(drv/'explore.mjs',(receipt/'explore.mjs').read_bytes())
    code=pin(assist/'native.mjs',pins['native.mjs']).decode()
    code=swap(code,"import {host}", "import {explore} from './explore.mjs'\nimport {host}")
    code=swap(code,'w,R,T,r,p,d,game,service','w,R,T,r,p,d,game,world,service')
    code=swap(code,' let last=s()', ' let revision=1\n let last=s()')
    code=swap(code,'t.rev===1','t.rev===revision')
    code=swap(code,'assert.equal(+d.m02RideRevision,1)','assert.equal(+d.m02RideRevision,revision)')
    code=swap(code,'    if(r.mounted()){',"""    if(r.mounted()){
     assert(custom('call').hidden&&custom('call').disabled&&!r.calling())
     if(d.m02StopMode)assert(custom('trial').hidden)""")
    code=swap(code,"   assert.equal(state().trial,'取消试停')","""   assert.equal(state().trial,'取消试停')
   custom('call').onclick();assert(!r.calling()&&r.mounted()&&!d.m02Target)""")
    code=swap(code," driveAway(1,83.18);",""" const walk=explore({r,d,p,game,phys,world,frame,stats,tick,btn,custom,s,v,others,trains,put})
 revision=3
 driveAway(1,83.18);""")
    code=swap(code," return {status:'PASS',mark,"," return {status:'PASS',walk,mark,")
    put(drv/'rider.mjs',code.encode())
    files=['rider.mjs','explore.mjs','host.mjs']
    for name in files:subprocess.run(['node','--check',drv/name],check=True)
    save(P/'rider-drivers.json',{k:h(drv/k) for k in files})
def ride():
    assert all(h(drv/k)==v for k,v in j(P/'rider-drivers.json').items())
    assert tree(inventory(cand/'coach'))==result['source'] and webhash(inventory(cand/'runner/web'))==result['web']
    subprocess.run(['nice','-n','15','node',drv/'rider.mjs',T,cand,P/'native'],check=True,env=env(P))
    x=j(P/'native/result.json')
    assert x['status']=='PASS' and x['walk']==j(P/'native/walk.json') and x['stats']['source']==result['source']
    assert all(abs(q['errorM'])<.02 for q in x['runs']) and len(x['runs'])==4
    assert tree(inventory(cand/'coach'))==result['source']
if __name__=='__main__':
    for arg in sys.argv[1:]:{'prepare':setup,'ride':ride}[arg]()

