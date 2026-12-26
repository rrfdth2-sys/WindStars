"""Cross-check the independent timer sessions against native summary hashes."""
from verify import check,load,digest,A,B
def timed(name,web):
    d,keys=check(name+'.json',web)
    g=load(name+'-time.json')
    assert g['summarySHA']==digest(name+'.json') and g['frameColumns']==['id','elapsedNs']
    assert g['start']<g['end'] and g['khrEnum']==37297 and g['quality']==1 and g['schema']==2 and g['seed']==73491
    assert not any(g[k] for k in 'disjoint conflict incomplete pending hidden lost'.split())
    assert all(g[k] for k in 'supported closed sealed stationary no62'.split())
    assert (g['ends'],g['clips'],g['bones'])==(2,28,65)
    ns=dict(g['rows'])
    assert len(ns)==len(g['rows'])==g['queried'] and all(i>0 for i in ns.values())
    lo=d['moves'][0][2];hi=d['moves'][-1][2]
    assert set(range(lo,hi+2))<=set(ns)
    print(name,'queried',len(ns),'after report cut',sum(n>len(d['frames']) for n in ns))
    for j in [0,12]:
        first=d['moves'][j][2];last=d['moves'][j+11][2]
        print('lap',1+j//12,'GPU max/last ms',round(max(ns[n] for n in range(first,last+1))/1e6,3),round(ns[last]/1e6,3))
        for i in (0,1,2,6,11):
            m=d['moves'][j+i]
            print(m[0],m[1],'submit / interval / GPU / log ms',m[8],m[7],round(ns[m[2]]/1e6,3),m[16])
    return g,keys
if __name__=='__main__':
    b,bk=timed('gpu-61-r',B)
    a,ak=timed('gpu-61',A)
    assert b['end']<a['start'] and ak==bk
    assert ak==check('q1-61.json',A)[1]
    print('Paired native timer records agree with the main Q1 shader keys.')
