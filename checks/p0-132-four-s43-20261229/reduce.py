"""Public counts and timings only. Keep transforms, profiles and raw trace local."""
import json,sys,hashlib,math,itertools,statistics,datetime
from pathlib import Path
from identity import BASE,BOOT,MANIFEST,sha,pack,digest
assert __debug__
here=Path(__file__).resolve().parent
def read(p):return json.loads(p.read_bytes())
def dump(p,r):
    with p.open('x') as f:json.dump(r,f,separators=(',',':'));f.write('\n')
def check_state(s):
    f=s['f']
    assert s['safe'] and s['size']==[478,237] and s['settings']==[2,True,True,9.1,0,True,False]
    assert f['fixed']==f['steps']==f['solverCalls'] and f['pins'] and not f['fallback'] and f['colliders']==19636
def environment(root,mode):
    end=read(root/'end.json');wall=read(root/'wall.json')
    m=end['init'];b=read(here/('identity.json'if mode=='survey'else 'on.json'))
    assert end['mode']==mode and end['web']==b['web'] and end['launcher']==b['launcher']
    assert end['warm']=='complete' and not end['errors'] and not end['end']['lost'] and end['end']['error']==0
    assert wall['code']==wall['foreignBrowsers']==0
    assert m['fresh'] and m['offline'] and not m['debug'] and m['renderer'] and 'SwiftShader'in m['gpu']
    assert m['dpr']==1 and m['sample']==4 and m['depth']==24 and m['bone']==65 and m['clips']==28 and m['total']==7784
    assert m['buffers']==[True,True]and m['lifts']==2 and m['vehicles']==5 and m['prevented']and not m['routable']and m['switches']>=2
    for x in [m['state'],end['end']['state']]:check_state(x)
    return dict(mode=mode,web=end['web'],launcher=end['launcher'],size=end['size'],gpu='SwiftShader',browser=end['browser'],
        offline=True,fresh=True,warm=end['warm'],settings=m['state']['settings'],msaa=m['sample'],depth=m['depth'],dpr=m['dpr'],
        bodies=m['bodies'],colliders=m['colliders'],buffers=m['buffers'],blocked=True,errors=0,loaded=end['seen'],
        input=end['end']['state']['input'],process=wall)
def span(root,first,last):
    frames={a['serial']:a for a in read(root/'span.json')}
    rows=[]
    for j in range(first+1,last+1):
        a=frames[j]
        assert a['fixed']==a['steps']==a['solverCalls'] and a['pins']and not a['fallback']and a['colliders']==19636
        assert a['ownerSteps']-frames[j-1]['ownerSteps']==a['steps']
        rows.append([j-1,round(a['raf'],3),a['steps'],a['solverCalls']])
    t=sum(a[1]for a in rows)/1000;n=sum(a[2]for a in rows)
    return dict(columns=['start','nextRAFms','steps','solves'],intervals=rows,steps=n,advanceSec=round(n/60,6),wallSec=round(t,6),
        advancePerWallSec=round(n/60/t,8))
def survey(root):
    e=environment(root,'survey')
    assert e['input']==dict(down=1,move=4,up=1,key=0,release=0)
    assert e['web']==MANIFEST and e['launcher']==BOOT
    results=[];first=None;stock=None
    expected=[(c,n)for n in (49,42,40,32) for hand in (-1,1)for c in range(3)]
    for j,x in enumerate([0,147,196,245,294]):
        p=root/('sample'+str(x)+'.json');d=read(p)
        assert d['x']==x and d['order']==['mirror','main','grade']
        check_state(d['state']);f=d['state']['f']
        assert d['state']['input']['move']==j
        o=d['objects'];assert len(o)==993 and d['parent']==[int(i%5==0)for i in range(16)]
        seq=[(k,len(list(v)))for k,v in itertools.groupby(o[:978],lambda a:a['material'])]
        assert seq==expected and all(a['material']>2 for a in o[978:])
        assert all(a['geometry']==0 and a['ordinary'] and a['host']and a['front'] and a['depth'] and
            not a['caster']and not a['receiver']and a['visible']and a['layer']==1 and a['order']==0 and a['culled'] for a in o)
        for a in o[:786]:
            assert a['local']==a['world'] and all(map(math.isfinite,a['world']))
            assert tuple(round(math.hypot(*a['local'][n:n+3]),5)for n in (4,8))==[(.024,.105),(.062,.038),(.032,.077)][a['material']]
        if first is None:first=f['serial'];stock=o[:786]
        assert stock==o[:786]
        lanes={}
        for name,l in d['lanes'].items():
            rows=l['rows'];opaque=len(rows)>0;cross=0;g=l['groups']
            assert sum(v[0]for v in g.values())==l['calls'] and sum(v[1]for v in g.values())==l['tri']
            assert len(rows)==(993 if x>=196 and name in ('main','mirror')else 0)
            if opaque:
                assert sorted(y[0]for y in rows)==list(range(993))
                assert all(y[1]==o[y[0]]['material']and y[2]==0 and y[4:]==[1,12] for y in rows)
                m=l['pv']
                z=[sum(a['world'][k+12]*m[4*k+2]for k in range(4))for a in o]
                for t in range(3):
                    v=[y for y in rows if y[1]==t]
                    assert len(v)==326 and v[-1][3]-v[0][3]==325 and [z[y[0]]for y in v]==sorted(z[y[0]]for y in v)
                    dynamic=[z[y[0]]for y in v if y[0]>=786]
                    assert len(dynamic)==64
                    cross+=sum(min(dynamic)<=z[y[0]]<=max(dynamic)for y in v if y[0]<786)
            lanes[name]=dict(calls=l['calls'],tri=l['tri'],groups=g,shared=326*3 if opaque else 0,
                fixed=786 if opaque else 0,live=192 if opaque else 0,other=15 if opaque else 0,overlap=cross)
        assert f['draw']==sum(q['calls']for q in lanes.values())and f['tri']==sum(q['tri']for q in lanes.values())
        results.append(dict(x=x,serial=f['serial'],steps=f['steps'],active=f['active'],calls=f['draw'],tri=f['tri'],lanes=lanes,witness=digest(p)))
    return dict(environment=e,baseline=BASE,rootChildren=993,geometryCount=1,materialCounts=[326]*3+[5,4,4,1,1],
        profileLengths=expected,staticTransformDigest=sha(pack(stock)),samples=results,duration=span(root,first,f['serial']))
if __name__=='__main__':
    mode,raw,dest=sys.argv[1:]
    assert mode in ('survey',)
    result=globals()[mode](Path(raw));dump(Path(dest),result)
    print(mode,result['duration']['steps'],result['duration']['advanceSec'],result['duration']['wallSec'])
