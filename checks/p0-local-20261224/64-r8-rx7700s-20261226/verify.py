"""python verify.py [--write] [--q2-only]. Standard library, no private game files."""
from pathlib import Path
import hashlib,json,math,sys,collections
from statistics import mean
HERE=Path(__file__).resolve().parent
P=HERE/'evidence' if (HERE/'evidence'/'q2a1.json').exists() else HERE
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def nearest(x,q): return sorted(x)[math.ceil(len(x)*q)-1]
def compact(x): return round(x,4) if isinstance(x,float) else x
def stats(rows):
    col=lambda k:[r[k] for r in rows]
    raf=col('raf')
    res=dict(n=len(rows),fps=len(rows)*1000/sum(raf),p50=nearest(raf,.5),p95=nearest(raf,.95),max=max(raf),over250=sum(t>250 for t in raf),over500=sum(t>500 for t in raf))
    for k in ['render','sim','frame','rapier','solver','draw','tri','steps']:
        x=col(k);res[k]=mean(x)
        if k in ['render','sim']:res.update({k+'95':nearest(x,.95),k+'Max':max(x)})
        if k in ['draw','tri']:res[k+'50']=nearest(x,.5)
    res.update(programs=[min(col('programs')),max(col('programs'))],moved=sum(v>0 for v in col('cameraMoves')))
    return {k:compact(v) for k,v in res.items()}
def run():
    driver=sha(HERE/'run.mjs')
    out={'runs':{},'pooled':{},'sha256':{k:sha(HERE/k) for k in ('run.mjs','verify-packages.py','export.py','verify.py')}}
    groups=collections.defaultdict(list)
    gpu=browser=last=None
    moves={}
    for q in ([2] if '--q2-only' in sys.argv else [2,1]):
        for ab in ('a1','b1','b2','a2'):
            tag='q'+str(q)+ab
            p=P/(tag+'.json');o=json.loads(p.read_bytes());out['sha256'][p.name]=sha(p)
            assert o['tag']==tag and o['driver']==driver and o['v']==(62 if ab[0]=='a' else 64) and o['q']==q and o['scale']==1
            assert o['expected']==('6f2223615d19f01edcb743856b0f5e839c0a575d4c82ff1b991b9e7346570707' if ab[0]=='a' else '21ca3067338376477ff5ee986e548487e6e620011e3cdf1595ff860c894b91a2')
            gpu=gpu or o['gpu'];browser=browser or o['browser']
            assert gpu==o['gpu'] and 'RX 7700S' in gpu and 'D3D11' in gpu and browser==o['browser']
            assert last is None or o['start']>=last
            last=o['end']
            assert o['start']<last
            assert all(x[6]==1182 and math.dist(x[-3:],[0,18.298,115])<.35 for x in o['checks'])
            assert all((b[4]-a[4])==232*(b[3]-a[3]) for a,b in zip(o['checks'],o['checks'][1:]))
            assert o['checks'][-1][1]==len(o['links'])
            frames=[dict(zip(o['columns'],row,strict=True)) for row in o['frames']]
            assert all(r['serial']==i+1 and r['pins']==1 and r['active']<7784 for i,r in enumerate(frames))
            assert list(o['windows'])==(['idle','out','away','back','return'] if q==2 else ['idle','turn'])
            down=False;paths=[]
            for kind,x,y,n in o['input']:
                if kind==1:
                    assert not down and x==730 and y==340
                    down=True;paths.append([])
                elif kind==3:
                    assert down
                    down=False
                elif down:
                    assert y==340
                    paths[-1].append(x-730)
            assert not down
            if q==2: assert paths==[[56,112,168,224,280],[-56,-112,-168,-224,-280]]
            else:
                target=[round(72*math.sin((i+1)*math.pi/9)) for i in range(36)]
                noDup=lambda x:[v for i,v in enumerate(x) if i==0 or v!=x[i-1]]
                assert len(paths)==1 and noDup(paths[0])==noDup(target)
            links=collections.defaultdict(list)
            for t,ms,n in o['links']: links[n+1].append(ms)
            pre=o['checks'][0]
            z=out['runs'][tag]={'prePrograms':pre[2],'preLinks':pre[1],'preLinkWall':compact(sum(x[1] for x in o['links'][:pre[1]])),'preLinkMax':max(x[1] for x in o['links'][:pre[1]]),'totalLinks':len(o['links']),'windows':{},'newPrograms':[]}
            for n,arr in links.items():
                if n<=pre[0]: continue
                r=frames[n-1]
                z['newPrograms'].append([n,len(arr),compact(sum(arr)),max(arr),r['programs'],r['render'],r['sim'],frames[n]['raf'] if n<len(frames) else None])
            for name,(a,b,thread,host,free) in o['windows'].items():
                rows=frames[a-1:b]
                assert len(rows)==b-a+1 and all(r['raf']>0 and r['draw']>0 and r['tri']>0 and r['render']>0 for r in rows)
                s=stats(rows)
                assert (s['moved']>0)==(name in ('out','back','turn'))
                if name in ['away','return']:assert len(rows)==20
                if name in ('out','back','turn'):
                    m=[r for r in rows if r['cameraMoves']]
                    assert len(m)==(36 if q==1 else 5) and all(r['cameraMoves']==1 for r in m)
                    moves[tag,name]=m
                z['windows'][name]=s
                groups[f'Q{q}-{name}-{o["v"]}'].extend(rows)
                if name=='idle':
                    # rAF is the gap leading into a frame. Also map the same work to the following gaps.
                    assert b<len(frames) and frames[b]['cameraMoves']==0
                    shifted=frames[a:b+1]
                    z['firstGap']=rows[0]['raf'];z['followingGap']=shifted[-1]['raf']
                    z['nextGaps']=[stats(shifted)[k] for k in ('fps','p95','max')]
                    groups[f'Q{q}-next-{o["v"]}'].extend(shifted)
    for k,rows in groups.items():out['pooled'][k]=stats(rows)
    out['byInput']={}
    for name in ['out','back']+([] if '--q2-only' in sys.argv else ['turn']):
        q='q1' if name=='turn' else 'q2'
        for i in ['1','2']:
            a,b=[moves[q+c+i,name] for c in 'ab']
            diffs=[x['draw']-y['draw'] for x,y in zip(a,b)]
            pairs=dict(drawSaved=diffs,drawMeans=[compact(mean(x['draw'] for x in z)) for z in [a,b]],triMeans=[compact(mean(x['tri'] for x in z)) for z in [a,b]],renderMeans=[compact(mean(x['render'] for x in z)) for z in [a,b]],renderFaster=sum(x['render']>y['render'] for x,y in zip(a,b)))
            out['byInput'][name+i]=pairs
    return out
if __name__=='__main__':
    out=run()
    for k,v in out['pooled'].items():
        print(k,*[v[z] for z in ['n','fps','p50','p95','max','render','render95','sim','draw','tri','programs','moved']])
    for tag,r in out['runs'].items():
        print(tag,r['prePrograms'],r['preLinks'],r['preLinkWall'],r['preLinkMax'],r['newPrograms'])
        for name,z in r['windows'].items():print(' ',name,*[round(z[k],2) for k in ('fps','p95','max','render','sim')])
    if '--q2-only' not in sys.argv:
        path=P/'results.json'
        if '--write' in sys.argv and not path.exists():path.write_bytes((json.dumps(out,indent=1)+'\n').encode())
        assert out==json.loads(path.read_bytes())
        print('VERIFIED',len(out['runs']),sha(path))
