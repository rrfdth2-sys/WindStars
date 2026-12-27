"""Read-only projected support cross-check for the separate departure from the home deck."""
import hashlib,json,sys,csv
from pathlib import Path
if not __debug__:raise SystemExit('enable assertions')
def top(p,a,b,c):
    def cross(a,b,c):return (b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0])
    det=cross(a,b,c)
    assert abs(det)>1e-6
    u,v=cross(a,p,c)/det,cross(a,b,p)/det
    if min(u,v,1-u-v)<-1e-7:return None
    return (1-u-v)*a[1]+u*b[1]+v*c[1]
def probe(candidate,old):
    f=(candidate/'coach/studio/examples/m02/silver-foothills.earthwork.json').read_bytes()
    assert hashlib.sha256(f).hexdigest()=='b23da4199b00a1949c24685118af967e798a46451520481de229307a335fa4c5'
    assert 'faces.push(j,j+1,j+2,j+1,j+3,j+2)' in (candidate/'coach/src/cartography/m02-earthwork-mount.ts').read_text()
    strips=json.loads(f)['strips']
    record=json.loads((old/'web.json').read_bytes())
    assert record['status']=='PASS' and record['web']=='a82849a4eb75cba38844d927b3016443fd21ef51ba24597cb2a134079646041b'
    steps={q['name']:q['step'] for q in record['events']}
    result=[]
    for line in (old/'frames.local.jsonl').read_text().splitlines():
        q=json.loads(line)
        if q['step']<steps['home-ground']:continue
        p=q['actor'];heights=[]
        for s in strips:
            for i,(a,b) in enumerate(zip(s['rows'],s['rows'][1:])):
                for tri in [(a['left'],a['right'],b['left']),(a['right'],b['right'],b['left'])]:
                    h=top(p,*tri)
                    if h is not None:heights.append((h,s['kind'],i))
        hit=max(heights,default=None)
        result.append([q['step'],q['foot'],hit[1] if hit else None,hit[2] if hit else None,round(hit[0],6) if hit else None,round(p[1]-hit[0],6) if hit else None])
    return result
def verify(root):
    trace=list(csv.DictReader((root/'old.tsv').read_text().splitlines(),delimiter='\t'))
    selected=[q for q in trace if q['feetY']!='-']
    rows=json.loads((root/'edge.json').read_bytes())
    assert len(rows)==len(selected)==27
    assert rows[0][2]=='platform' and rows[-1][2]=='formation'
    assert [a[0] for a in rows if not a[1]]==[1170,1176,1182]
    for (n,feet,kind,idx,h,gap),q in zip(rows,selected,strict=True):
        assert n==int(q['step']) and feet==bool(int(q['ground']))
        assert (kind,h)==(('platform',5.9805) if n<1164 else ('formation',5.4405))
        assert idx>=0 and abs(h+gap-rows[0][4]-rows[0][5]-float(q['feetY']))<1.1e-6
        if n<1164 or n>=1188:assert abs(gap-.0121)<.0003 and feet
        else:assert gap>.1
    assert abs(rows[0][4]-rows[-1][4]-.54)<1e-7
    return 'PASS 27 projected support samples, deck to formation 0.540000 m'
if __name__=='__main__':
    root=Path(__file__).resolve().parent
    if len(sys.argv)>1:
        result=probe(*map(Path,sys.argv[1:3]))
        if len(sys.argv)>3:root=Path(sys.argv[3])
        with (root/'edge.json').open('x') as file:
            file.write('[\n'+',\n'.join(json.dumps(row) for row in result)+'\n]\n')
    print(verify(root))

