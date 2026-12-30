"""Offline targeted comparison. The new display delta was not run in the browser."""
from pathlib import Path
import gzip, json, math, sys
from target import gesture, program, web, C, T, sha
if not __debug__:raise RuntimeError('assertions required')
versions=('held','released','candidate')
patch=T.parents[1]/'forge/c03-mirror-joint-web/front.patch'
def read(f):return json.loads(f.read_bytes())
def degrees(x):return round(math.degrees(x),5)
def evaluate(data):
    m=read(C/'turn.json')
    assert sha((C/'turn.json').read_bytes())=='2fc3d68d060643c5f9a8f10e1fbee250d608d78f814eb8df386f9e5063680458'
    assert m['parent']==m['restored']==read(C/'lineage.json')['proof']['source'] and m['duplicateRejected']
    assert m['files']==861 and m['pins']==87 and m['typecheck']
    assert sha(patch.read_bytes())==m['patch'] and [s[6:] for s in patch.read_text().splitlines() if s.startswith('+++ b/')]==list(m['changed'])==['src/main.ts','tools/m04-69.mjs']
    a,b,c=data
    for name,d in zip(versions,data):
        cfg=d['config']
        assert cfg['source']==m['source' if name=='candidate' else 'parent'] and cfg['scenario']==name
        assert cfg['game']==m['game'] and cfg['main']==m['changed']['src/main.ts'][int(name=='candidate')]
        assert cfg['schedule']==sha(program(name).encode()) and cfg['frame']==a['config']['frame']
        assert cfg['model']==read(C/'lineage.json')['model'] and cfg['flags']==57
        assert [e['edge']for e in d['events']]==gesture(3)+gesture(4)
        assert len(d['rows'])==156 and d['frames'][-1]['fixed']==156
        assert [r['n'] for r in d['rows'] if r['anim']=='lunge' and r['age']==0]==[61]
        assert [r['n'] for r in d['rows'] if r['anim']=='dodge' and r['age']==0]==[127]
        assert [r['n'] for r in d['rows'] if r['anim']=='dodge']==list(range(127,152))
        assert all(r['guarded'] and r['buffers']==[True,True] and r['n']==r['solver'] for r in d['rows'])
        assert [x['ms'] for x in d['frames'] if x['phase']=='front']==([50,50] if name=='held' else [350])+[100]*4
        assert d['cases']==a['cases'] and d['rows'][:126]==a['rows'][:126]
        assert all(x['grounded'] and x['hp']==100 for x in d['rows'][125:])
    assert all(b[k]==c[k] for k in ('beforeArm','events','frames','cases'))
    h,old,new=[d['rows'] for d in data]
    changed=lambda u,v:{k for k in u[0] if any(x[k]!=y[k]for x,y in zip(u,v))}
    assert changed(h,old)=={'stickY','stickId','directed','facing','body'}
    assert changed(old,new)=={'turn','body'}
    assert [i['n']for i,j in zip(old,new)if i!=j]==list(range(127,152))
    assert [s['n']for s in h[126:] if s['directed']]==[127,128,129]
    assert not any(s['directed'] for s in old[126:]+new[126:])
    assert all(x['facing']==-math.pi/2 and x['body'][0]==x['facing'] for x in old[126:])
    assert all(x['facing']==-math.pi/2 for x in new[126:]) and new[-1]['body'][0]==-math.pi/2
    error=max(abs(i-j) for x,y in zip(h[126:139],new[126:139]) for i,j in zip(x['body'],y['body']))
    assert error<1e-12
    for r in new[126:151]:
        t=min(1,max(0,r['left']/.2))
        expect=-math.pi/2+math.pi/2*(1-.79**min(3,1+r['age']*60))*t*t*(3-2*t)
        assert abs(r['body'][0]-expect)<1e-12
    forward=[x for x in web['rows'] if x['step']>270 and x['anim']=='dodge']
    assert [x['step']for x in forward]==[276,282,288,294]
    for x in forward:
        baseline=old[125+x['step']-270]
        assert x['age']==baseline['age'] and x['modelYaw']==baseline['body'][0] and x['controlYaw']==baseline['facing']
    start=web['events'][25]['p']
    finish=next(r['p'] for r in web['rows'] if r['step']==300)
    return dict(status='HOLD',newWebRun=False,stepsPerTrace=len(new),eventsPerTrace=len(c['events']),
       columnsUnchanged=len(new[0])-len(changed(old,new)),onlyChanged=sorted(changed(old,new)),
       earlyBoneMaxErrorRad=error,oldAndNewControlDeg=degrees(new[-1]['facing']),
       webForwardMetres=start[2]-finish[2],nativeForwardMetres=-c['cases'][1]['delta'][2],
       nativeVsWebInitialXZ=math.dist(start[::2],new[125]['p'][::2]),
       atDodgeStep={str(i):{label:list(map(degrees,r[125+i]['body'])) for label,r in zip(versions,(h,old,new))}
                    for i in (1,2,3,6,12,13,18,24,25,30)})
if __name__=='__main__':
    f=C/'target.jsonl.gz'
    summary=C/'target.json'
    if len(sys.argv)==3 and sys.argv[1]=='--collect':
        path=Path(sys.argv[2])
        chunks=[(path/k/'sample.json').read_bytes() for k in versions]
        raw=b''.join(chunks)
        assert all(s not in raw for s in (b'/workspace/',b'/home/',b'localStorage',b'Bearer ',b'file://'))
        result=evaluate(list(map(json.loads,chunks)))
        result['traces']={k:sha(s) for k,s in zip(versions,chunks)}
        f.write_bytes(gzip.compress(raw,compresslevel=9,mtime=0))
        summary.write_text(json.dumps(result,indent=2)+'\n')
    elif len(sys.argv)!=1:raise SystemExit('verify_turn.py [--collect WORK/target]')
    chunks=gzip.decompress(f.read_bytes()).splitlines(keepends=True)
    result=evaluate(list(map(json.loads,chunks)))
    result['traces']={k:sha(s) for k,s in zip(versions,chunks)}
    assert result==read(summary)
    print('Q then forward dodge. Three short native traces verified. Candidate Web NOT RUN. HOLD.')
