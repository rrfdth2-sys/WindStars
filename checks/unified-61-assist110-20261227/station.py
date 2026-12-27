"""Run the 61 native call adapters against exactly the joined source. Never write gameplay state."""
from join import *
from audit import guard
from time import monotonic
cand=P/'candidate'
drv=P/'drivers'
result=j(cand/'result.json')
assert result==j(receipt/'build.json')
here=Z/'private-final'
cold0='a5995aac1d96c3e32af638d8c828892b3746f0617e25e589cd239d272e84958b'
def prepare():
    check()
    src=here/'drivers'
    for name in ('before.json','before.tsv','station.patch'):
        assert (src/name).read_bytes()==(D/name).read_bytes()
        put(drv/name,(src/name).read_bytes())
    put(drv/'build.json',(cand/'result.json').read_bytes())
    cold=pin(src/'cold.mjs',cold0).decode()
    cold=swap(cold,"'"+meta['source']+"']", "'"+meta['source']+"','"+result['source']+"']")
    cold=swap(cold,"'"+meta['web']+"'", "t.hash==='"+meta['source']+"'?'"+meta['web']+"':'"+result['web']+"'")
    put(drv/'cold.mjs',cold.encode())
    auth=h(drv/'cold.mjs')
    code=pin(src/'native.mjs','89459d2610d0d0806f1e8e862b62172ccc58c9084e7ecefcc27008e5a407c692').decode()
    code=swap(code,cold0,auth)
    code=swap(code," const visible=k=>",''' const trial=document.body.children.flatMap(a=>a.children).find(a=>a.dataset.m02==='trial')
 assert(trial&&call&&trial!==call)
 const visible=k=>''')
    code=swap(code,"   const snapshot=calls()",'''   assert(trial.hidden)
   if(r.calling())assert(!r.mounted()&&!r.busy())
   const snapshot=calls()''')
    code=swap(code,"   call.onclick();assert(r.calling()&&!r.board())",'''   trial.onclick({isTrusted:true});assert(trial.hidden&&!r.mounted())
   call.onclick();assert(r.calling()&&!r.board())''')
    put(drv/'station.mjs',code.encode())
    leave=pin(src/'leave.mjs','ae2dd0f8d7d1513dd606058c4d7dd95c4217343118f54870ec9f86e1d0da12ed').decode()
    put(drv/'leave.mjs',swap(swap(leave,cold0,auth),meta['source'],result['source']).encode())
    put(drv/'deny.mjs',swap((prior.receipt/'deny.mjs').read_text(),cold0,auth).encode())
    save(P/'station-drivers.json',{p.name:h(p) for p in sorted(drv.iterdir())})
def run(mode):
    if mode=='prepare':return prepare()
    assert all(h(drv/k)==v for k,v in j(P/'station-drivers.json').items())
    assert tree(inventory(cand/'coach'))==result['source'] and webhash(inventory(cand/'runner/web'))==result['web']
    if mode in ('full','brake'):
        args=[drv/'station.mjs',T,cand,P/mode,F/'local/cue',drv/'cold.mjs']+(['brake'] if mode=='brake' else [])
    elif mode in ('leave','deny'):args=[drv/(mode+'.mjs'),T,cand,P/mode]
    else:raise ValueError(mode)
    start=monotonic()
    subprocess.run(['nice','-n','15','node',*args],check=True,env=env(P))
    g=guard(P/mode)
    print('PASS',mode,'s',round(monotonic()-start,3),'ticks',g['ticks'],'indexes',g['indexes'],'remote',g['remote'],'windows',g['windows'],flush=True)
    if mode in ['full','brake']:
        for k in ['motion.tsv','copy.local.json','counters.json']+(['transfer.tsv'] if mode=='full' else []):
            assert h(P/mode/k)==h(here/mode/k)
    assert tree(inventory(cand/'coach'))==result['source']
if __name__=='__main__':
    for m in sys.argv[1:]:run(m)

