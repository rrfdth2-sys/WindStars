"""Strict, separate control comparison. No frames from either browser are substituted."""
from pathlib import Path
import hashlib,json,math,sys
from edge import top
if not __debug__:raise SystemExit('enable assertions')
root=Path(__file__).resolve().parent
def h(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def j(p):return json.loads(p.read_bytes())
def extract(p,candidate,name):
    d=p/name;w=j(d/'web.json');log=d/'frames.local.jsonl'
    raw=list(map(json.loads,log.read_text().splitlines()))
    assert len(raw)==w['frames'] and w['fresh'] and w['status']=='PASS' and not w['errors']
    assert w['events']==list(map(json.loads,(d/'events.local.jsonl').read_text().splitlines()))
    assert w['before']==w['after'] and w['before']['preserved']==6
    db=j(p/(name+'-closed.json'));assert db.pop('unchanged')==w['before']['hashes']
    assert h(d/'walk-hud.png')==w['images']['walk-hud']['sha256']
    path=candidate/'coach/studio/examples/m02/silver-foothills.earthwork.json'
    assert h(path)=='b23da4199b00a1949c24685118af967e798a46451520481de229307a335fa4c5'
    assert 'faces.push(j,j+1,j+2,j+1,j+3,j+2)' in (candidate/'coach/src/cartography/m02-earthwork-mount.ts').read_text()
    strips=j(path)['strips']
    events={q['name']:q['step'] for q in w['events']}
    assert h(candidate/'manifest.json')==w['web'] and h(candidate/'runner/play.mjs')==w['launcher']
    driver=p/('old.mjs' if name=='old' else 'base108.mjs')
    action=driver.read_bytes().split(b'const save=',1)[1]
    action=hashlib.sha256(b'const save='+action).hexdigest()
    by={q['step']:q for q in raw};pts=[];last=None
    initial=by[events['home-ground']]['actor']
    for q in raw:
        assert q['guard']==q['step']+1 and q['fixed']==q['steps']==q['solves']==6
        assert not q['call'][0] and not q['trial'][0] and not q['oldErrors'] and not q['dead']
        assert q['train'][0]=='m02.silver-foothills' and q['other']==raw[0]['other']
        assert q['owned']==7784 and q['vehicles']==5 and q['lifts']==2 and q['buffers']==[True,True]
        assert not any(q.get(k) for k in ('motion83Fault','cabin85Fault','block','full','fallback','lost','interventions'))
        if last:assert q['serial']==last['serial']+1 and q['step']==last['step']+6
        last=q
        if q['step']<events['home-ground']:continue
        assert q['train'][2]==0 and abs(q['train'][1]-3.6)<.04 and q['phase']=='walk'
        assert (q['revision'],q['owner'])==((2,'m02.silver-foothills') if q['panels'] else (0,''))
        pos=q['actor'];hits=[]
        for s in strips:
            for i,(a,b) in enumerate(zip(s['rows'],s['rows'][1:])):
                for tri in [(a['left'],a['right'],b['left']),(a['right'],b['right'],b['left'])]:
                    y=top(pos,*tri)
                    if y is not None:hits.append((y,s['kind'],i))
        height,kind,index=max(hits)
        pts.append([q['step'],q['serial'],q['foot'],q['collider'],q['busy'],q['hp'],q['board'],q['panels'],
                    pos[1],pos[0]-initial[0],pos[2]-initial[2],kind,height,index])
    assert raw[0]['train'][1]==3.6 and by[events['rejected']]['train'][2]>0
    assert by[events['back']]['train'][2]<0 and by[events['return']]['mode']=='AUTO'
    assert by[events['home']]['station']=='m02.silver-foothills.foot'
    assert all(v[3] and v[4]=='touch' and v[9]==by[v[0]]['train'][1:3] for v in w['inputs'])
    return dict(base=w['base'],web=w['web'],source=w['source'],checkpoint=w['checkpoint'],driver=h(driver),actions=action,
                viewport=w['viewport'],version=w['version'],offline=w['environment']['offline'],assets=w['assets'],
                first=raw[0]['step'],last=raw[-1]['step'],frames=len(raw),solves=sum(x['solves'] for x in raw),
                start=w['startUTC'],finish=w['utc'],raw=h(log),receipt=h(d/'web.json'),picture=w['images']['walk-hud'],
                stockM=by[events['home']]['train'][1],events=events,closed=db,reads=w['audit']['reads'],
                input=[[v[0],v[1],v[2],v[3],v[4],v[6],v[7]] for v in w['inputs']],samples=pts)
def verify(out,pair):
    versions=j(out/'identity.json')['versions'];old=j(out/'old.json')
    a,b=pair['108'],pair['113']
    assert a['base']=='7310308a10c8249d77dec1e48e71d0f444754ebd' and b['base']==old['base']
    assert b['raw']==old['rawFrames'] and b['receipt']==old['rawReceipt'] and b['driver']==old['driver']
    assert a['driver']=='f74590c73943742ffa4185ca5f5937fde4bd23f42c6472756bdb7d0b7fa4d6ab'
    assert b['finish']<a['start'] and a['raw']!=b['raw']
    assert [v[1:] for v in a['input']]==[v[1:] for v in b['input']]
    summary={}
    for key,r in pair.items():
        assert r['actions']=='55c1cc1c4868408a9bab16fda49403bf513c15d71d1ced688bc91895ce877294'
        assert r['checkpoint']==old['checkpoint'] and r['viewport']==old['viewport'] and r['offline'] and r['version']==old['version']
        assert r['web']==versions[key]['web'] and r['source']==versions[key]['source']
        assert r['frames']*6==r['solves']==r['last']-r['first']+6 and abs(r['stockM']-3.6)<.04
        assert r['closed']['originals']==6 and r['closed']['status']=='PASS' and not r['closed']['legacyOverwrites'] and not r['closed']['deletions']
        assert [v[2] for v in r['input'] if v[1]=='pointerdown']==['board','forward','exit','back','brake','auto','m02.silver-foothills.foot','exit','stick']
        assert all(v[3] and v[4]=='touch' and v[1]!='pointercancel' for v in r['input'])
        down,up=[v[0] for v in r['input'] if v[2]=='stick' and v[1]!='click']
        rows=r['samples'];air=[q for q in rows if not q[2]]
        assert rows[0][0]==r['events']['home-ground']<=down<up<=rows[-1][0] and rows[-1][0]==r['last']
        assert rows[0][6] and rows[0][2] and rows[-1][2] and len(air)==3
        assert air[1][0]==air[0][0]+6==air[2][0]-6
        assert all(q[3] and not q[4] and q[5]==100 for q in rows)
        assert all(not q[6] and not q[7] and q[11]=='formation' for q in air)
        assert rows[0][11:13]==['platform',5.9805] and rows[-1][11:13]==['formation',5.4405]
        for prev,nxt in zip(rows,rows[1:]):
            assert nxt[0]==prev[0]+6 and nxt[1]==prev[1]+1
            if not nxt[2] or not prev[2]:assert nxt[8]<prev[8]
        for q in rows:
            if q[0]<down or q[0]>air[-1][0]:assert q[2] and abs(q[8]-q[12]-.0121)<.0003
        drop=rows[0][8]-rows[-1][8]
        assert abs(drop-.54)<.001 and rows[-1][0]-air[-1][0]>=18
        summary[key]=dict(held=up-down,air=[q[0] for q in air],relativeAir=[q[0]-down for q in air],
                          reground=air[-1][0]+6,dropM=drop,strictGroundAll=all(q[2] for q in rows))
    # Compare every common row from the first settled foot position. Include the three airborne samples.
    x,y=a['samples'],b['samples']
    assert len(x)==28 and len(y)==27
    assert all(u[0]-x[0][0]==v[0]-y[0][0] and u[2:]==v[2:] for u,v in zip(x,y))
    for result in summary.values():
        assert result['held']==48 and result['relativeAir']==[42,48,54] and not result['strictGroundAll']
    summary['commonExactSamples']=len(y)
    return summary
if __name__=='__main__':
    if len(sys.argv)>1:
        p,a,b=map(Path,sys.argv[1:])
        pair={'108':extract(p,a,'return108'),'113':extract(p,b,'old')}
        with (root/'comparison.json').open('x') as f:
            f.write('{\n'+',\n'.join(json.dumps(k)+':'+json.dumps(v,ensure_ascii=False,separators=(',',':')) for k,v in pair.items())+'\n}\n')
    else:pair=j(root/'comparison.json')
    print(verify(root,pair))

