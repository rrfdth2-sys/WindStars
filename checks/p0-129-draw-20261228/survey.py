"""Summarize GL submission counts. Never export object names, stacks, poses or source assets."""
import sys,json,collections,itertools,math
from pathlib import Path
from identity import BASE,WEB,BOOT,j,h
assert __debug__
folder=Path(sys.argv[1])
doc=j(folder/'draws.json')
end=j(folder/'end.json');init=end['init']
assert end['web']==WEB and end['launcher']==BOOT and end['size']==[1912,948]
assert init['fresh'] and init['offline'] and not init['debug'] and 'SwiftShader'in init['gpu']
assert end['end']['error']==0 and not end['errors'] and not end['end']['lost']
assert init['bone']==65 and init['clips']==28 and init['bodies']==1414 and init['colliders']==21798
m,g,a=[{int(k):v for k,v in doc[n].items()} for n in ('meta','geo','mat')]
def source(o):
    stack=o.get('attach',[])
    site=stack[0] if stack else ''
    root=o['path'][0][1] if o['path'] else ''
    if site=='m02-loaded-field-preview-DEoDw4Dz.js:2:191550':return 'lift boxes'
    if site=='m02-unified-yard.local-Bmj7OQp0.js:1:27217':return 'transfer boxes'
    if site=='m02-s43-carrier-F2ozrL4U.js:1:2041':
        return 'return turnout' if root=='m02.return.foothill.s43.turnout' else 'other S43 boxes'
    if site=='m02-unified-yard.local-Bmj7OQp0.js:1:31304':return 'track regions'
    if site=='index-CiL3pDlS.js:372:486' and root.startswith('cc0/'):return 'CC0 cells'
    if site=='index-CiL3pDlS.js:2:14693' and root.startswith('mine-lanterns/'):return 'mine lights'
    if root=='m02.forge.recovered.closed-survey':return 'forge cells'
    if root.startswith('wildflowers'):return 'flowers'
    if site=='index-CiL3pDlS.js:312:3284':
        if root.startswith('cable-terminal-'):return 'cable terminal'
        if root.startswith('windstars.base.hearth'):return 'hearth'
        if len(stack)>1 and stack[1]=='index-CiL3pDlS.js:355:74102':return 'deck and rails'
        return 'other art primitives'
    if site=='index-CiL3pDlS.js:782:2700':return 'static world'
    if site=='index-CiL3pDlS.js:36:39743':return 'terrain'
    if o['obj']=='Sprite':return 'sprites'
    return 'remaining instances' if o['inst'] else 'remaining'
def stats(rows):
    return [sum(r[3]for r in rows),sum(r[4]for r in rows),len({r[2]for r in rows}),len({r[1]for r in rows}),
        sum(m[r[0]]['inst']for r in rows),sum(m[r[0]]['cast']for r in rows),sum(a[r[2]]['transparent']for r in rows)]
def summarize(f):
    state=f['state'];measured=state['f']
    assert state['size']==[1912,948] and state['settings']==[2,True,True,9.1,0,True,False] and state['safe']
    assert measured['steps']==measured['solverCalls']==6 and measured['pins'] and not measured['fallback'] and measured['active']==106
    lanes={}
    for name,data in f['lanes'].items():
        rows=data['rows']
        group=collections.defaultdict(list)
        for r in rows:group[source(m[r[0]])].append(r)
        assert stats(rows)[:2]==f['totals'][name]
        exact=0
        if name in ('main','reflection'):
            for k,it in itertools.groupby(rows,key=lambda r:(r[1],r[2])):
                run=list(it)
                if a[k[1]]['transparent'] or any(r[3]!=1 or m[r[0]]['obj']!='Mesh' or m[r[0]]['skinned'] or m[r[0]]['custom'] or r[7]!=-1 for r in run):continue
                exact+=len(run)-1
        lanes[name]=dict(total=stats(rows),adjacentPairs=exact,groups={k:stats(v)for k,v in sorted(group.items())})
    assert [sum(v['total'][i]for v in lanes.values())for i in (0,1)]==[measured['draw'],measured['tri']]
    return dict(label=f['label'],draw=measured['draw'],tri=measured['tri'],steps=measured['steps'],safe=state['safe'],
        motion=round(math.dist(state['at'],doc['frames'][0]['state']['at']),4),trusted=state['input'],lanes=lanes)
out=dict(base=BASE,web=WEB,launcher=BOOT,browser=end['browser'],gpu='SwiftShader',screen=end['size'],settings=init['state']['settings'],
    sample=init['sample'],depth=init['depth'],dpr=init['dpr'],raw=h(folder/'draws.json'),errors=end['errors'],endInput=end['end']['state']['input'],
    fields=['draw','triangles','materials','geometries','instanced','casts','transparent'],frames=[summarize(f)for f in doc['frames']])
assert [f['label']for f in out['frames']]==['spawn','yaw','east','walk']
assert all(out['endInput'].values())
print(json.dumps(out,ensure_ascii=False,separators=(',',':')))
