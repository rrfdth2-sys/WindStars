"""Count the original contiguous runs, without exporting object identities or meshes."""
from pathlib import Path
from collections import defaultdict
from itertools import groupby
import sys,json
from identity import h,j,WEB,BASE,BOOT
assert __debug__
folder=Path(sys.argv[1])
proof=j(folder/'end.json')
assert proof['web']==WEB and proof['launcher']==BOOT and proof['size']==[1912,948] and proof['mode']=='census'
assert proof['init']['offline'] and proof['init']['fresh'] and not proof['errors'] and not proof['end']['lost']
assert 'SwiftShader' in proof['init']['gpu']
doc=j(folder/'draws.json')
meta,mats=[{int(k):v for k,v in doc[n].items()}for n in ['meta','mat']]
changed=set(doc['changed'])
def analyze(frame):
    # This is a sizing estimate from raw calls. Grouping uses the exact
    # original geometry ID. No byte aliases or hypothetical reordering.
    groups=defaultdict(lambda:[0]*6)
    for lane in ('main','reflection'):
        rows=frame['lanes'][lane]['rows']
        def key(r):return (r[1],r[2],meta[r[0]]['inst'],meta[r[0]]['receive'])
        for (geometry,material,inst,receive),run in groupby(rows,key):
            part=list(run)
            if len(part)<2 or mats[material]['transparent']:continue
            if any(r[3]!=1 or meta[r[0]]['obj']!='Mesh' or meta[r[0]]['skinned'] or
                   meta[r[0]]['custom'] or r[7]!=-1 for r in part):continue
            path=meta[part[0][0]]['path'];root=path[0][1];name=path[-1][1]
            if inst:
                family='CC0' if name.startswith('cc0/') else 'M02' if name.startswith('m02.') else (
                    'lamps' if root.startswith('mine-lanterns/') else 'otherNative')
            else:family='ordinary2to4' if len(part)<5 else 'ordinary5plus'
            size=sum(r[5]for r in part)
            count=len(part)
            values=(1,count,count-1,size,sum(r[4]for r in part),sum(r[5]for r in part if r[0]in changed))
            for i,x in enumerate(values):groups[family][i]+=x
    return dict(sorted(groups.items()))
print(json.dumps(dict(base=BASE,web=WEB,inputSha=h(folder/'draws.json'),
    columns=['runs','calls','maximumSavings','instances','triangles','instancesOnChangedObjects'],
    poses={f['label']:analyze(f) for f in doc['frames']}),separators=(',',':')))
