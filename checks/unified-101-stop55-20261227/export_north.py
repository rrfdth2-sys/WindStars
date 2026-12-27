"""Validate fresh private rows, then reduce them to checkable pose and foot samples."""
from north import *
from math import dist
def convert(p,b,out):
    u=b/'checks/m02-55-69'
    data=j(p/'north/result.json');cold=j(p/'cold/result.json')
    old=json.loads(pin(b/'local/run2/result.json','caeab974b2aa7e66029ef8287494cf9fcbc4052dbdd0a970ea27adc4b5cbeb85'))
    m=verify(p/'merge/candidate')
    for rec,n in [(data,2861),(cold,36)]:
        s=rec['stats']
        assert s['source']==SRC and s['web']==NEW and s['files']==854 and s['flags']==38 and s['effective']==55
        assert s['solves']==s['ticks']==n==sum(s['activeSteps'].values())
        assert s['legacyChecks']==n*6 and s['legacy']==6
        assert all(0<int(k)<7784 for k in s['activeSteps'])
        assert s['ownKeys']==(2 if n==2861 else 0)
    assert data.keys()==old.keys() and all(data[k]==old[k] for k in data if k!='stats')
    for k in ['events','walking','frames']:
        path=p/'north'/({'events':'events','walking':'walk','frames':'bones'}[k]+'.local.jsonl')
        assert data[k]==list(map(json.loads,path.read_bytes().splitlines()))
    assert h(p/'north/trace.local.json')==data['trace']==old['trace']
    assert cold['stockAt']==cold['origin']==3.6 and not cold['active']
    assert cold['walk']>.46 and cold['distance']<.00005
    geometry=json.loads(pin(u/'arc.json','fbd3b8e6e6bfac32a1013bbf5ef7323f71f6a651bd03e2cce4246c880571f7c7'))
    save(out/'geometry.json',{k:geometry[k] for k in ['s','edge','rail','rims','seat']})
    frames=data.pop('frames');walk=data.pop('walking')
    assert len(frames)==172 and len(walk)==286
    assert data['events'][0]['s']==3.6 and data['vertices']==91612 and data['bones']==65
    data['poseCheck']={}
    for name in ['withdraw','exit','board']:
        group=[q for q in frames if q['name']==name]
        assert not any(q['count'] or q['touch'] for q in group)
        stats=dict(steps=len(group),first=group[0]['n'],last=group[-1]['n'],barVertices=sum(q['count'] for q in group),
            sideVertices=sum(q['touch'] for q in group),minVertexGap=min(q['dist'] for q in group),maxStep=max(q['seat'] for q in group),
            maxRootStep=max(dist(x['root'],y['root']) for x,y in zip(group,group[1:])),
            minAboveRail=min(q['lowBar'] for q in group if q['lowBar'] is not None)-1.042)
        data['poseCheck'][name]=stats
    data['walkSteps']=len(walk)
    data['raw']=h(p/'north/result.json')
    data['matched55ExceptStats']=True
    data['comparison55']=h(b/'local/run2/result.json')
    def table(name,fields,rows):
        def cell(x):
            if isinstance(x,bool):return str(int(x))
            if x is None:return '-'
            if isinstance(x,float):return ('%.9f'%x).rstrip('0').rstrip('.')
            return str(x)
        put(out/name,('\t'.join(fields.split())+'\n'+''.join('\t'.join(map(cell,row))+'\n' for row in rows)).encode())
    table('poses.tsv','action step frame phase revision occupied capsule foot x y z delta rootX rootY rootZ pelvisY footLY footRY lowestY overRailMinY vertexGap inRim inSide',
        [[q['name'],q['n'],q['index'],q['phase'],q['serial'],q['busy'],q['capsule'],q['grounded'],*q['pos'],q['seat'],*q['root'],
        q['bones'][0][1],q['bones'][2][1],q['bones'][3][1],q['bottom'],q['lowBar'],q['dist'],q['count'],q['touch']] for q in frames])
    table('walk.tsv','step x y z distance grounded capsule occupied canBoard air',walk)
    save(out/'north.json',data);save(out/'cold.json',cold)
    js=pin(u/'verify-native.mjs','8fd78a960d94120f7dd1d9af9a1f1054a2660278aeb969d0b1905fd00e1d11af').decode()
    js=sub(js,"const {on,off}=json('build.json'),r=json('native.json')","const on=json('build.json'),off=json('reverse.json'),r=json('north.json')")
    js=sub(js,"const arc=json('arc.json')","const arc=json('geometry.json')")
    js=sub(js,'off.unchangedFiles,100','off.unchangedByPath,101')
    js=sub(js,"hash('m02-dry-step.ts')","json('source.json').modified['src/cartography/m02-dry-step.ts'][1]")
    js=sub(js,'assert.equal(r.steps,2861)',"""assert.equal(r.steps,2861)
assert(r.stats.flags===38&&r.stats.effective===55&&r.stats.files===854)
assert(r.stats.legacyChecks===6*r.steps&&r.stats.ownKeys===2)
assert(Object.values(r.stats.activeSteps).reduce((x,y)=>x+y)===r.steps)
assert(Object.keys(r.stats.activeSteps).every(x=>+x>0&&+x<7784))
assert(r.trace==='0e40f896cf5460d2a442ea8d17d322fcf46c48d8e2473d47db0440615d9dc877')
assert.equal(arc.edge,'m02.north-ring.feeder.4')
assert(arc.rims.length===2&&arc.rims.every(q=>q[3]===2.36&&q[4]===.064&&q[5]===.1))""")
    js=sub(js,"console.log('PASS',r.steps,w.length,f.length,r.far,e.returned.miss,result)","console.log(JSON.stringify({status:'PASS',source:on.source,web:on.web,steps:r.steps,walking:w.length,poses:f.length,far:r.far,miss:e.returned.miss,result},null,2))")
    put(out/'verify-north.mjs',js.encode())
    result=json.loads(subprocess.check_output(['node',out/'verify-north.mjs']))
    save(out/'north-clearance.json',result)
    print(json.dumps(result))
if __name__=='__main__':convert(*(Path(s).resolve() for s in sys.argv[1:]))
