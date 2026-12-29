"""Independent WebGL (Three r180) frustum checks, original data only."""
import math
assert __debug__
def planes(m):
    assert len(m)==16 and all(math.isfinite(x)for x in m)
    for i,s in ((0,-1),(0,1),(1,1),(1,-1),(2,-1),(2,1)):
        p=[m[j+3]+s*m[j+i] for j in range(0,16,4)]
        norm=math.sqrt(sum(x*x for x in p[:3]))
        assert norm>0
        yield [x/norm for x in p]
def intersects(b,ps):
    x,y,z,r=b
    return all(a*x+s*y+d*z+c>=-r for a,s,d,c in ps)

def check_prior(report,raw):
    from identity import BASE,MANIFEST,BOOT,digest
    import json
    assert digest(report)=='08512e2ee84120106d23e2c9f7b924260eb2de50421635b84bae5577ff75dfd9'
    src=json.loads(report.read_bytes())
    assert src['baseline']==BASE and src['environment']['web']==MANIFEST and src['environment']['launcher']==BOOT
    assert len(src['samples'])==5 and src['geometryCount']==1
    out=[]
    for r in src['samples']:
        p=raw/('sample'+str(r['x'])+'.json')
        assert digest(p)==r['witness']
        q=json.loads(p.read_bytes())
        assert len(q['objects'])==993
        for name in ['main','mirror']:
            v=q['lanes'][name];ps=list(planes(v['pv']))
            drawn={row[0]for row in v['rows']};count=0
            for i,a in enumerate(q['objects']):
                u=a['world']
                assert a['visible']and a['layer']==1 and a['culled']and a['ordinary']
                sphere=u[12:15]+[math.sqrt(3)*.5*max(math.hypot(*u[j:j+3])for j in (0,4,8))]
                assert intersects(sphere,ps)==(i in drawn)
                count+=1
            assert len(drawn)==len(v['rows'])
            out.append([r['x'],name,count,len(drawn)])
    return dict(priorReport=digest(report),fields=['x','pass','checks','accepted'],values=out,
        checks=sum(r[2]for r in out),different=0,newBrowserSessions=0)
if __name__=='__main__':
    from pathlib import Path
    import json,sys
    print(json.dumps(check_prior(Path(sys.argv[1]),Path(sys.argv[2])),indent=2))
