"""R8 81. Verify the archived baseline or export an allowlist from private runs."""
import csv, json, math, sys
from collections import Counter
from pathlib import Path
assert __debug__
HERE = Path(__file__).resolve().parent
BASE = 'f9ce431b961a466cb44cfa655973a391966fcc55'
SRC = '87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f'
WEB = '809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a'
STATE = '4529f8d2103c8f1be0a03e1aebd67abe8be1ffee952c91e68f04bd7147ecb2a1'
def read(p): return json.loads(p.read_bytes())
def save(p, data):
    with p.open('x') as f: json.dump(data, f, indent=2, ensure_ascii=False); f.write('\n')
def dump(p, names, rows):
    with p.open('x',newline='') as f:
        w=csv.writer(f,lineterminator='\n'); w.writerow(names.split()); w.writerows(rows)
def table(p):
    with p.open() as f: return [{k:int(v) for k,v in r.items()} for r in csv.DictReader(f)]
def us(x): return round(x*1000)
def stats(v):
    return dict(meanMs=round(sum(v)/len(v)/1000,4),p95Ms=sorted(v)[math.ceil(.95*len(v))-1]/1000)
def run(d):
    r=read(d/'private.json')
    assert r['source']==SRC and r['state']=='PASS_RIDE' and r['arm72']=='A'
    assert r['ticks']==len(r['samples'])==r['path']['worldSteps']==r['solver']['steps']
    assert r['end72']['legacy']==8 and r['path']['noRescueWarp'] and r['bootstrap']['buffers']==[True,True]
    assert all(x['solves']==x['outers']==1 and x['health']==100 for x in r['samples'])
    return r
def export(w,d):
    a=run(w/'clock'); b=run(w/'trace')
    assert not b['errors81'] and a['ticks']==b['ticks']==1932
    assert a['state67']==b['state67']==STATE
    for k in ['end72','audit67','guards','path','firstFallback','bootstrap']: assert a[k]==b[k]
    assert a['firstFallback']['why']=='new-attachment' and a['firstFallback']['tick']==1645
    assert a['audit67']['ungrounded']==a['audit67']['penetrations']==0
    assert a['end72']['hold']=='user-stop' and a['end72']['lock'] and not a['end72']['door']
    s=a['samples']; t=b['trace81']
    for i,(x,y) in enumerate(zip(s,b['samples']),1):
        assert i==x['tick']==y['tick'] and x['trees']==x['full']-(s[i-2]['full'] if i>1 else 1)
        for k in 'dist v phase permitted heads shapes position ground health body72 point seat door cap lock parts gap controls active full trees reads solves'.split():
            assert x.get(k)==y.get(k),(i,k)
    assert all(x['dist']==s[1901]['dist'] and x['v']==0 and x['lock'] and not x['door'] for x in s[1902:])
    assert s[1377]['phase']=='docked' and s[1377]['v']==0 and s[1377]['ls']==1
    assert s[1376]['dist']==s[1377]['dist']==18.73928984933547
    rows=[]; times=[]; positive=[]
    fields='trainReads grant permit boxes rays seams trainFeedback trainEast trainEastReads cartFeedback cartEast cartEastReads repeatS repeatGeometry prepareEastReads deskEastReads uiEastReads positive empty'
    for i in range(687,1378):
        x=s[i-1]; y=s[i-2]; q=Counter(t[str(i)])
        assert x['phase']=='calling' and x['active']==106 and not x['fallback'] and not x['door'] and not x['lock']
        assert q['train']==q['cart']==q['prepare']==q['desk']==q['ui']==1
        assert q['prepareEast']==q['deskEast']==q['uiEast']==1 and q['east']==3 and q['feedback']==2
        assert q['eastReads']==q['prepareEastReads']+q['deskEastReads']+q['uiEastReads']
        assert q['trainReads']==q['inside'] and q['otherReads']==q['rebuildInCart']==0
        assert x['heads']-y.get('heads',0)==12*q['grant'] and x['shapes']-y.get('shapes',0)==q['boxes']
        rows.append([i,*[q[k] for k in fields.split()]])
        times.append([i,x['reads'],x['trees'],*[us(x[k]) for k in ['sim','cpu','query','tree','solve']]])
    for i in range(1645,1903):
        q=Counter(t[str(i)]); x=s[i-1]
        assert x['phase']=='outbound' and x['lock'] and x['seat']=='seated' and not x['cap'] and not x['door']
        assert q['cart']==1 and q['grant']==q['permit'] and not q['rebuildInCart']
        positive.append([i,*[q[k] for k in 'grant cartFeedback cartEast cartEastReads cartEmpty cartPositive'.split()]])
    dump(d/'empty.csv','step '+fields,rows)
    dump(d/'clock.csv','step reads trees wall_us cpu_us query_us tree_us solve_us',times)
    dump(d/'seated.csv','step grant cartFeedback cartEast cartEastReads cartEmpty cartPositive',positive)
    save(d/'proof.json',dict(base=BASE,source=SRC,web=WEB,clockDriver=a['test'],traceDriver=b['test'],state=a['state67'],
         ticks=a['ticks'],equalSteps=len(s),callM=s[1377]['dist'],lastMotionStep=1377,arrivalStep=1378,
         preWindowM=s[715]['dist'],endWindowM=s[1345]['dist'],noWarp=a['path']['noRescueWarp'],held=30,keys=a['end72']['legacy'],
         buffers=a['bootstrap']['buffers'],checks=a['audit67']['checks'],penetrations=a['audit67']['penetrations'],
         firstFallback=a['firstFallback']['tick'],fallback=a['firstFallback']['why']))
def check(d):
    p=read(d/'proof.json'); a=table(d/'empty.csv'); t=table(d/'clock.csv'); c=table(d/'seated.csv')
    assert (p['base'],p['state'],p['source'],p['web'])==(BASE,STATE,SRC,WEB)
    assert p['ticks']==p['equalSteps']==1932 and p['callM']==18.73928984933547
    assert p['buffers']==[True,True] and p['noWarp'] and p['keys']==8 and p['checks']==3776 and not p['penetrations']
    assert [x['step'] for x in a]==[x['step'] for x in t]==list(range(687,1378))
    assert [x['step'] for x in c]==list(range(1645,1903))
    for x,y in zip(a,t):
        assert all(v>=0 for v in [*x.values(),*y.values()])
        assert x['trainReads']==x['boxes']+x['rays']+x['seams']<=y['reads']
        assert x['grant']==x['permit']>0 and x['boxes']==2*x['grant'] and x['rays']==12*x['grant']+2*x['seams']
        assert x['prepareEastReads']==x['deskEastReads']==x['uiEastReads'] in (2,25,48)
        assert sorted([x['positive'],x['empty']])==[0,3]
        assert all(x[k]==0 for k in 'trainFeedback trainEast trainEastReads cartFeedback cartEast cartEastReads'.split())
        assert (x['repeatS'],x['repeatGeometry'])==((1,14) if x['step']==1377 else (0,0))
    for x in c:
        assert x['grant']==x['cartEast']==x['cartFeedback']==x['cartEmpty']+x['cartPositive']>1
        assert x['cartEastReads']>=2*x['cartEast']
    def totals(rows):
        return {k:sum(r[k] for r in rows) for k in rows[0] if k!='step' and not k.endswith('_us')}
    def window(lo,hi):
        q=[x for x in a if lo<=x['step']<=hi]; m=[x for x in t if lo<=x['step']<=hi]
        return dict(n=len(q),**totals(q),**totals(m),**{k[:-3]:stats([x[k] for x in m]) for k in m[0] if k.endswith('_us')})
    mid=window(717,1346); whole=window(687,1377)
    assert (mid['reads'],mid['trees'],mid['trainReads'],mid['grant'])==(479945,630,173515,12113)
    assert (whole['trainReads'],whole['grant'])==(177589,12404)
    ctrl=totals(c); steady=totals([x for x in c if 1675<=x['step']<=1866])
    assert ctrl['cartPositive']==377 and ctrl['cartEmpty']==2642 and steady['cartEast']==2311
    return dict(decision='HOLD',patch=False,ABBA=False,window630=mid,all691=whole,control258=ctrl,control192=steady)
if __name__=='__main__':
    if len(sys.argv)==4 and sys.argv[1]=='--private':
        w,d=map(Path,sys.argv[2:]); export(w,d); save(d/'native.json',check(d))
    else:
        assert len(sys.argv)==1
        data=check(HERE); assert data==read(HERE/'native.json')
        print(data['decision'],data['window630'])

