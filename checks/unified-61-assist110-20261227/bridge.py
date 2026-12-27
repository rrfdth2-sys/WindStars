"""One continuous 52 origin → assisted stop → C waypoints → call → ordinary transfers."""
from station import *
def prepare():
    check()
    src=N/'private/drivers/host.mjs'
    code=pin(src,j(assist/'drivers.json')['host.mjs']).decode()
    for k in ['source','web','baseSource','reference','launcher']:code=swap(code,other[k],result[k])
    put(drv/'bridge-host.mjs',code.encode())
    put(drv/'bridge.mjs',(receipt/'bridge.mjs').read_bytes())
    for name in ['bridge-host.mjs','bridge.mjs']:subprocess.run(['node','--check',drv/name],check=True)
def export_ticks(raw):
    outputs={}
    # Record synthetic train telemetry only. Keep full positions and world state private.
    for n,rows in enumerate([raw[:1500],raw[1500:]],1):
        dest=receipt/f'bridge-{n}.tsv'
        with dest.open('x') as out:
            print('step','rail_um','speed_um_s','bits','tiles','active',sep='\t',file=out)
            for t in rows:
                assert len(t)==12 and set(t[3:10])<={0,1}
                state=sum(v<<i for i,v in enumerate(t[3:10]))
                print(t[0],round(t[1]*1e6),round(t[2]*1e6),state,t[10],t[11],sep='\t',file=out)
        outputs[dest.name]=h(dest)
    return outputs
def test():
    assert (drv/'bridge.mjs').read_bytes()==(receipt/'bridge.mjs').read_bytes()
    subprocess.run(['nice','-n','15','node',drv/'bridge.mjs',T,cand,P/'bridge'],env=env(P),check=True)
    x=j(P/'bridge/result.json')
    assert x['stats']['source']==result['source'] and x['stats']['web']==result['web']
    raw=j(P/'bridge/ticks.local.json');obs={r['name']:r for r in x['records']}
    assert len(raw)==x['stats']['ticks']-6==x['stats']['solves']-6
    assert all(row[0]==i and not (row[3] and row[4]) and not (row[8] and row[9]) for i,row in enumerate(raw,7))
    assert all(row[1]==obs['trial-stopped']['s'] and row[2]==0 for row in raw if obs['trial-stopped']['n']<=row[0]<=obs['dispatch']['n'])
    assert obs['arrived']['n']-obs['dispatch']['n']==x['queries']==x['seen']
    assert all(row[6:8]==[1,1] and not row[4] for row in raw if obs['trial-ground']['n']<=row[0]<=obs['arrived']['n'])
    assert obs['station-seated']['riding'] and obs['station-ground']['ground']
    x['stats'].pop('origin')
    x['stats']['activeRange']=[min(map(int,x['stats']['activeSteps'])),max(map(int,x['stats'].pop('activeSteps')))]
    x['adapter']=h(drv/'bridge-host.mjs')
    x['raw']=h(P/'bridge/ticks.local.json')
    x['tracks']=export_ticks(raw)
    save(receipt/'bridge.json',x)
if __name__=='__main__':
    for k in sys.argv[1:]:{'prepare':prepare,'test':test}[k]()

