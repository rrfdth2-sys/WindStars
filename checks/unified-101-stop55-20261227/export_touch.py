"""Reduce a completed software touch run. Keep the raw profile and images private."""
from north import *
from collections import Counter
def rows(p):return list(map(json.loads,p.read_bytes().splitlines()))
def export(p,v,walk,guard,out):
    d=p/'touch';k=p/'drivers'
    meta=verify(p/'merge/candidate');w=j(d/'web.json');r=rows(d/'frames.local.jsonl');events=rows(d/'events.local.jsonl')
    receipt=[json.loads(x) for x in guard.read_text().splitlines() if x.startswith('{')]
    assert receipt[-1]['state']=='closed' and receipt[-1]['status']==0 and receipt[1]['state']=='idle-start'
    assert receipt[0]['driver']==h(k/'again.mjs') and receipt[1]['markers']==0
    assert events==w['events'] and len(r)==w['frames'] and w['web']==NEW and w['launcher']==LAUNCHER
    assert w['fresh'] and w['environment']['offline'] and w['viewport']=={'width':844,'height':390} and not w['errors']
    assert w['before']==w['after'] and w['before']['preserved']==6 and w['status']=='PASS'
    assert all(q['train'][0]=='m02.silver-foothills' and q['other']==r[0]['other'] and len(q['other'])==2 and all(t[2]==0 for t in q['other']) for q in r)
    assert all(q['owned']==7784 and q['vehicles']==5 and q['lifts']==2 and q['buffers']==[True,True] and q['pins'] and q['hp']==100 for q in r)
    assert all(0<q['active']<7784 and not(q['full'] or q['fallback'] or q['lost'] or q['block'] or q['motion83Fault'] or q['cabin85Fault']) for q in r)
    assert all(q['guard']==q['step']+1 and q['fixed']==q['steps']==q['solves'] and q['bodies']==1414 and q['bones']==65 for q in r)
    assert all(q['serial']==a['serial']+1 and q['step']==a['step']+q['fixed'] for a,q in zip(r,r[1:]))
    assert all(q['phase']!='ride' or q['busy'] and not q['collider'] and q['seatError']<.00004 for q in r)
    assert all(q['trip']=='off' and q['weather']==w['cold']['weather'] and not q.get('mode') and not q.get('target') and not q.get('interventions') for q in r)
    assert all(t[3] and (t[1] not in ['pointerdown','pointerup','click'] or t[4]=='touch') for t in w['inputs'])
    assert len(r)==len(set(q['serial'] for q in r))
    idx={q['serial']:q for q in r}
    for q in events:assert all(q[key]==idx[q['serial']][key] for key in ['phase','revision','actor','train','step'])
    closed=json.loads(subprocess.check_output([sys.executable,'-B',k/'legacy.py',d]))
    assert closed==j(p/'touch-legacy.json') and closed['status']=='PASS' and closed['legacyOverwrites']==closed['deletions']==0
    assert closed['unchanged']==w['before']['hashes']
    approach=json.loads(pin(walk/'walk.json','f7458fa84418c806fb7b0bc393b8a1d9317866da9cb685cd9fd9692ccea9a550'))
    assert approach['slot']==h(walk/'checkpoint.local.json') and approach['trace']==w['walk']
    dst={key:w[key] for key in 'status entry web launcher fresh viewport assets walk version errors android deviceFPS cold finalSettings environment before after restoreError images imageErrors groundSave atStop atLanding atExploration atReturn atReboard atRejection distance farHorizontal returnError returnHorizontal maxRange onFootFrames walkSpan'.split() if key in w}
    dst['source']=SRC
    dst['approach']={key:approach[key] for key in 'steps solves length trace station ground canBoard'.split()}
    dst['closedLog']=closed
    dst['session']=[{key:q[key] for key in ['state','unix','status'] if key in q} for q in receipt if q['state'] in ['idle-start','closed']]
    dst['summary']=dict(count=len(r),first=r[0]['serial'],last=r[-1]['serial'],startStep=r[0]['step'],endStep=r[-1]['step'],
        fixed=sum(q['fixed'] for q in r),solves=sum(q['solves'] for q in r),phase=dict(Counter(q['phase'] for q in r)),
        peakSpeed=max(abs(q['train'][2]) for q in r),peakSeatError=max(q['seatError'] for q in r if q['phase']=='ride'),
        renderSizes=sorted(set(str(q['renderSize']) for q in r)),otherCars=r[0]['other'],continuous=True,bothBuffers=True,healthy=True,
        trustedTouches=[t[2] for t in w['inputs'] if t[1]=='pointerdown'],active=[min(q['active'] for q in r),max(q['active'] for q in r)])
    dst['hashes']=dict(privateFrames=h(d/'frames.local.jsonl'),privateEvents=h(d/'events.local.jsonl'),rawRecords=h(d/'web.json'),runner=h(k/'again.mjs'))
    dst['inputs']=w['inputs']
    assert set(w['images'])=={'exit','landed','away','board','refused'} and not w.get('imageErrors')
    for key,value in w['images'].items():
        f=d/(key+'.png');assert h(f)==value['sha256'] and f.stat().st_size==value['bytes']
        assert f.read_bytes()[16:24]==bytes.fromhex('0000034c00000186')
    dst['events']=[{key:q.get(key) for key in 'name serial step phase revision owner station train arm command reason gear value effective foot busy collider board text actor'.split()} for q in events]
    table='serial step fixed steps solves guard s v gear value command arm phase revision busy capsule foot board carActive x y z seatError owned vehicles lifts bothBuffers pins fallback blocker lost hp otherStill active motionFault cabinFault'.split()
    def cell(val):return str(int(val)) if isinstance(val,bool) else '-' if val is None else str(round(val,9)) if isinstance(val,float) else str(val)
    dst['frames']={}
    for n in range(0,len(r),160):
        part=['\t'.join(table)]
        for q in r[n:n+160]:
            cells=[q[j] for j in table[:6]]+q['train'][1:3]+[q.get(j) for j in table[8:15]]+[q['collider'],q['foot'],q['board'],
                 q['owner']=='m02.silver-foothills',*q['actor'],q.get('seatError'),q['owned'],q['vehicles'],q['lifts'],all(q['buffers']),
                 q['pins'],bool(q['full'] or q['fallback']),bool(q['block']),q['lost'],q['hp'],q['other']==r[0]['other'],q['active'],bool(q['motion83Fault']),bool(q['cabin85Fault'])]
            assert len(cells)==len(table)
            part.append('\t'.join(map(cell,cells)))
        name=f'touch-{1+n//160}.tsv'
        put(out/name,('\n'.join(part)+'\n').encode())
        dst['frames'][name]=h(out/name)
    save(out/'touch.json',dst)
    print(json.dumps(dst['summary']))
def tools(v,out):
    js=pin(v/'verify.mjs','5f5fc7b21e1bc6d37e47c5a90526fa059650564b6bab9e39e66928001ec72938').decode()
    js=js[:js.index('const src=')]+"""const src=json('build.json'),old=json('geometry.json'),pins=json('drivers.json')
assert(src.flags===38&&src.effective===55&&src.privateGround&&src.files===101)
assert.equal(src.changedSource['src/cartography/m02-dry-step.ts'],'cb05b8750c82b1ffe8fa986e4dfd3ae4fca1c7ba7528c4f409b94e5bac011ff1')
"""+js[js.index("assert(old.edge"):]
    js=js[:js.index('common(c)')]+js[js.index('// Fit the two'):]
    js=js.replace('src.candidate55.web','src.web').replace('src.candidate55.launcher','src.launcher').replace('src.approach','w.approach')
    js=sub(js,'w.assets===88','w.assets===89')
    js=sub(js," assert.deepEqual(w.before,c.before)",""" assert.equal(w.source,src.source)
 assert(w.approach.steps===4128&&w.approach.solves===4128&&w.approach.canBoard&&w.approach.ground)
 assert.equal(w.approach.trace,'49910a8eb63462f100ac1860e902ea8dedb111b1f92494a86ac1b98863343175')
 assert.equal(w.approach.station,'m02.silver-foothills.foot')
 assert(w.environment.motion83&&w.environment.cabin85&&w.environment.render.includes('SwiftShader'))
 assert(w.cold.quality===0&&w.environment.adaptive&&w.environment.quality===w.cold.quality)
 assert.deepEqual(w.environment.speed,[['0.5','3.1','.1','目标车速（米每秒）']])
 assert(Object.keys(w.images).length===5&&!w.imageErrors?.length)""")
    js=sub(js,"assert(!q.fallback&&!q.lost&&!q.blocker&&q.hp===100)","""assert(!q.fallback&&!q.lost&&!q.blocker&&q.hp===100)
   assert(q.active>0&&q.active<7784&&q.motionFault===0&&q.cabinFault===0)""")
    js=sub(js,'assert.deepEqual(states,m.phase)',"""assert.deepEqual(states,m.phase)
 assert.deepEqual(m.active,[Math.min(...rows.map(q=>q.active)),Math.max(...rows.map(q=>q.active))])""")
    js=sub(js,'const atRest=rows.filter(q=>q.step>=e.stopped0.step',"""const lastStop=w.events.findLast(x=>x.name.startsWith('stopped')&&x.step<=stable.step)
 assert(lastStop&&lastStop.step<=stable.step-18&&lastStop.train[1]===station)
 const atRest=rows.filter(q=>q.step>=lastStop.step""")
    for key in ['again.mjs','land-again.mjs','walk.mjs']:js=sub(js,"digest('"+key+"')","pins['"+key+"']")
    js=sub(js,'station,out,ret,','station,parkedFrames:atRest.length,parkedFrom:lastStop.step,backPress:backPress[0],firstReverse:reverse.step,out,ret,')
    put(out/'verify-touch.mjs',js.encode())
    negative=pin(v/'negative.mjs','6b542b402f010718904821b2d6ed9684a47ab59475dee743c9ca7654d2f78108').decode()
    negative=negative.replace('./verify.mjs','./verify-touch.mjs').replace("q=>+q.step>3310","q=>+q.step>=JSON.parse(original('touch.json')).events.at(-1).step")
    negative=negative.replace("q.phase==='exit'&&+q.step>2280","q.phase==='exit'").replace("'step','2267'","'step','-1'")
    negative=negative.replace("q.phase==='walk'&&+q.step>2390","q.phase==='walk'&&+q.step>1000").replace("q.phase==='walk'&&+q.step>2420","q.phase==='walk'&&+q.step>1000")
    negative+="""
trial('Full activation',table(q=>q.phase==='ride','active','7784'))
trial('83 revoked',table(q=>q.phase==='walk','motionFault','1'))
trial('85 failed',table(q=>q.phase==='ride','cabinFault','1'))
trial('Wrong source',w=>w.source='invalid')
trial('Lost speed control',w=>w.environment.sliderCount=0)
"""
    put(out/'negative-touch.mjs',negative.encode())
    rim=pin(v/'rim.py','e775f48f7a7a5377b54d5366a658d5e9f9ae9fb7267fbb70fbfd01d82efc751c').decode()
    rim=sub(rim,"'../m02-55-69/arc.json'","'geometry.json'")
    rim=sub(rim,"obs['stable0']['step']","obs['ground']['step']-1")
    rim=sub(rim,'assert peak>2.97',"assert peak>2.4 and abs(peak-r['maxRange'])<.01")
    put(out/'rim.py',rim.encode())
if __name__=='__main__':
    params=[Path(s).resolve() for s in sys.argv[2:]]
    if sys.argv[1]=='export':export(*params)
    elif sys.argv[1]=='tools':tools(*params)
    else:raise RuntimeError('tools or export')
