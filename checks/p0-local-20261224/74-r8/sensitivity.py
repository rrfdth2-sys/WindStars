"""Sensitivity of tail direction to round and estimator. This never changes the release decision."""
import sys,statistics as st,csv,json
sys.dont_write_bytecode=True
from timing import p,q,ms,order,sha,obj
assert __debug__
def check():
    meta={v['id']:v['file'] for v in obj('native.json')}
    sets={'grass':('grass',31,300),'Q':('grass',109,156),'walk':('grass',223,252),'flight':('grass',271,300),
          'lower':('lower',31,192),'lowerWalk':('lower',91,180)}
    data={}
    for name,digest in meta.items():
        f=p/'raw'/(name+'.csv')
        assert sha(f)==digest
        with f.open() as s:data[name]=list(csv.DictReader(s))
    result={'unit':'ms','order':['A','B'],'slots':['A1-B1','A2-B2'],'rounds':[1,2,3],
        'exclusion':['none','exclude1','exclude2','exclude3'],'summary':{}}
    for label,(lane,lo,hi) in sets.items():
        out=result['summary'][label]={}
        for field in ['cpu_us','sim_us','solve_us']:
            vals={(j,k):[int(v[field]) for v in data[f'{j}-{lane}-{k}'][lo-1:hi]] for j in [1,2,3] for k in order}
            def pick(arm,skip=None):
                return [x for (j,k),batch in vals.items() if k.startswith(arm) and j!=skip for x in batch]
            def pair(fn,skip=None):
                return [ms(fn(pick(arm,skip))) for arm in 'AB']
            test={'p95ByExclusion':[pair(q,skip) for skip in range(4)],
                  'p95LinearAll':pair(lambda xs:st.quantiles(xs,n=100,method='inclusive')[94])}
            for name,fn in [('p95',q),('mean',st.mean)]:
                pairs=[[ms(fn(vals[j,arm+i])) for arm in 'AB'] for j in (1,2,3) for i in ('1','2')]
                test[name+'Pairs']=pairs
                test[name+'LowerB']=sum(b<a for a,b in pairs)
            if label=='Q':
                test['above100ms']=[sum(x>100000 for x in pick(arm)) for arm in 'AB']
            out[field]=test
    return result
if __name__=='__main__':print(json.dumps(check(),indent=1))
