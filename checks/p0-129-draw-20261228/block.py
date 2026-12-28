"""Use complete fresh-launch A and B runs. Preserve unsampled frames between the trusted input events."""
from pathlib import Path
import sys,csv,json,math,itertools
import score
from identity import BASE,ROOT,WEB,BOOT,j,h
from score import triple,rnd,records,initcheck
assert __debug__
PHASES=['still','sweep','walk']
def group(rows,field):
    return {k:[r for r in rows if r[field]==k] for k in PHASES}
def summary(rows,span,device=False):
    values={}
    frames={r['serial']:r for r in span}
    for name,samples in group(rows,'phase').items():
        start=samples[0]['serial'];end=samples[-1]['serial']
        seq=[frames[n] for n in range(start,end+1)]
        assert len(samples)>0 and len(seq)>=len(samples)
        if name!='sweep':assert len(seq)==len(samples)
        assert all(all(frames[s['serial']][k]==s[k] for k in ['draw','tri','programs','raf'])for s in samples)
        measured=['draw','tri','renderCpu','callbackCpu','renderWall','frameWall','raf','sim','programs','mirrorDraw','mainDraw','mirrorTri','mainTri']
        allkeys=['draw','tri','renderWall','frameWall','raf','sim','programs']
        whole={'n':len(seq),**{k:triple([s[k]for s in seq])for k in allkeys}}
        if device:whole['intervalFps']=rnd(1000*len(seq)/sum(s['raf']for s in seq))
        values[name]={'n':len(samples),**{k:triple([s[k]for s in samples])for k in measured},'contiguous':whole}
    return values
def launch(folder,arm,meta,idx):
    info=j(folder/'protocol.json');config=j(folder/'warm.json')
    assert info['isolated'] and info['verbosity']=='isolated' and info['poses']=='still,sweep,walk'
    n=len(info['schedule'])
    assert 4<=n<=64 and info['schedule']==arm*n and info['web']==meta['web'] and info['launcher']==meta['launcher']
    assert config['available']==(arm=='B')
    if arm=='B':assert config['active'] and config['fine'] and config['pair']
    data=j(folder/'timed.json')
    assert [d['phase'] for d in data]==[p for p in ['still','right','left','walk'] for _ in range(n)]
    assert all(d['path']==arm for d in data)
    rows=records(data,idx)
    for r,d in zip(rows,data):
        r['serial']=d['state']['f']['serial']
    serial=[r['serial']for r in rows]
    assert serial==sorted(set(serial))
    history={r['serial']:r for r in j(folder/'span.json')};span=[]
    for i in range(serial[0],serial[-1]+1):
        f=history[i]
        assert f['pins'] and not f['fallback'] and f['steps']==f['solverCalls'] and f['colliders']==21798
        assert f['draw']>0 and f['tri']>0 and history[i+1]['raf']>0
        span.append(dict(session=idx,arm=arm,serial=i,draw=f['draw'],tri=f['tri'],renderWall=rnd(f['render']),
                         frameWall=rnd(f['frame']),sim=rnd(f['sim']),programs=f['programs'],raf=rnd(history[i+1]['raf'])))
    t=meta['trusted']
    assert t['down']==t['up']==t['key']==t['release']==1 and t['move']>=2*n
    motion=rnd(math.dist(data[-n]['state']['at'],data[-1]['state']['at']))
    assert motion>0
    res={'n':n,'arm':arm,'env':meta,'walkMetres':motion,'warm':config['warm'],
         'sources':{f:h(folder/(f+'.json')) for f in ['protocol','end','timed','trace','span']},
         'phases':summary(rows,span,score.rx)}
    return res,rows,span,data
def compare(left,right):
    a,x,_,d=left;b,y,_,e=right
    assert a['arm']=='A' and b['arm']=='B' and a['n']==b['n']
    for k in ('gpu','browser','settings','size','sample','depth','dpr'):
        assert a['env'][k]==b['env'][k]
    assert [(u['phase'],u['angle'],u['direction']) for u in x]==[(v['phase'],v['angle'],v['direction'])for v in y]
    pairs=[(u,v)for u,v in zip(d,e)if u['phase'] in ('left','right','still')]
    gaps={k:max(abs(u[k]-v[k])for u,v in pairs) for k in ['yaw','pitch']}
    yaw=[u['yaw'] for u,v in pairs]
    gaps['span']=max(yaw)-min(yaw)
    assert gaps['span']>.5 and max(gaps['yaw'],gaps['pitch'])<.002
    gaps['maxPlayerGapMetres']=rnd(max(math.dist(u['state']['at'],v['state']['at'])for u,v in pairs))
    return gaps
def export(where,rows):
    with where.open('x')as fp:
        w=csv.DictWriter(fp,fieldnames=list(dict.fromkeys(k for r in rows for k in r)),lineterminator='\n')
        w.writeheader();w.writerows(rows)
if __name__=='__main__':
    if sys.argv[1]=='--rx7700s':score.rx=True;sys.argv.pop(1)
    proof=j(Path(sys.argv[1]))
    assert proof['base']==BASE and proof['baseRoot']==ROOT and proof['oldWeb']==WEB and proof['mode']=='on' and not proof['identicalWeb']
    dest=Path(sys.argv[2])
    sessions=[];rows=[];span=[];checks=[]
    assert len(sys.argv[3:])>=2 and len(sys.argv[3:])%2==0
    for idx,folder in enumerate(map(Path,sys.argv[3:]),1):
        arm=j(folder/'protocol.json')['schedule'][0]
        meta=initcheck(folder,{'web':WEB,'launcher':BOOT} if arm=='A' else proof)
        result=launch(folder,arm,meta,idx)
        sessions.append(result[0]);rows.extend(result[1]);span.extend(result[2])
        if idx%2:prev=result
        else:checks.append(compare(*(sorted((prev,result),key=lambda x:x[0]['arm']))))
        print(idx,arm,[(k,d['draw'][0],d['renderCpu'][:2],d['contiguous']['raf'][:2])for k,d in result[0]['phases'].items()])
    prefix='rx-block' if score.rx else 'block'
    dest.mkdir()
    files={k:dest/(prefix+'-'+k+'.csv') for k in ['trace','span']}
    export(files['trace'],rows);export(files['span'],span)
    doc={'base':BASE,'patch':proof['patch'],'softwareOnly':not score.rx,'sessions':sessions,'poseChecks':checks,
         'triad':['P50 nearest rank','P95 nearest rank','maximum'],'timeUnit':'ms','raf':'start to next frame start',
         'counts':'sampled frames and complete serial ranges, including unsampled movement between events',
         'sha':{f.name:h(f) for f in files.values()}}
    (dest/(prefix+'.json')).write_text(json.dumps(doc,separators=(',',':'))+'\n')
