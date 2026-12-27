"""Convert only this browser's fresh sensor records to relative and rail measurements."""
import hashlib,json,math,sys,struct,csv
from pathlib import Path
if not __debug__:raise SystemExit('enable assertions')
def read(p):return json.loads(p.read_bytes())
def h(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def save(f,d):
    with f.open('x') as a:json.dump(d,a,ensure_ascii=False,indent=2);a.write('\n')
def unique(items,obj):
    if obj not in items:items.append(obj)
    return items.index(obj)
def vec(x,y):return [a-b for a,b in zip(x,y,strict=True)]
def run(d,witness,out):
    p=d.parent;w=read(d/'web.json')
    assert w['finished'] and w['fresh'] and w['status']=='PASS' and not w['errors']
    assert h(witness)==w['witness']=='c021fe75251b03f8d97a6098705a2d8a1ec341260c4bce076b4adfd0c481af00'
    ref=read(witness)
    raw=d/'frames.local.jsonl';rows=list(map(json.loads,raw.read_text().splitlines()))
    assert len(rows)==w['frames']
    assert w['events']==list(map(json.loads,(d/'events.local.jsonl').read_text().splitlines()))
    assert not w.get('imageErrors') and w['audit']['observations']>=len(rows)
    for k,rec in w['images'].items():
        path=d/(k+'.png');data=path.read_bytes()
        assert h(path)==rec['sha256'] and len(data)==rec['bytes']
        assert data[:8]==bytes.fromhex('89504e470d0a1a0a') and struct.unpack_from('>II',data,16)==(844,390)
    initial=w['before'];legacy=read(p/(d.name+'-closed.json'))
    for k in ['atStop','atLanding','atRequest','after']:assert initial==w[k],k
    assert legacy.pop('unchanged')==initial['hashes']
    assert legacy['originals']==initial['preserved']==6 and initial['candidateKeys']==2
    assert w['cold']==w['finalSettings']
    bystep={q['step']:q for q in rows}
    events={}
    for m in w['events']:
        row=bystep[m['step']]
        for k in ['serial','train','actor','phase','revision','call','trial','owner','seatError','board']:
            assert row[k]==m[k],(k,m['name'])
        assert m['name'] not in events
        events[m['name']]=m['step']
    seed=rows[0];home=seed['train'][0];north=ref['id']
    assert ref['stock'][0]==seed['train'] and ref['stock'][1:]==seed['other']
    assert h(p/'identity-in.json')==h(p/'identity-out.json')
    state=read(p/'identity-out.json')
    assert w['base']==state['base'] and w['web']==state['versions']['113']['web']
    assert w['source']==state['versions']['113']['source'] and w['launcher']==state['launcher']
    assert w['uiCSS']==state['style105']
    assert (p/'route.mjs').read_bytes()==(out/'route.mjs').read_bytes()
    # No world coordinates, account data, screenshots, browser profile or save values in receipt.
    origin=bystep[events['ground']]['actor']
    goals=[[x-origin[0],z-origin[2]] for x,z in ref['path']]
    target=vec(ref['platform'],origin)
    traces={};layouts=[None];labels=[''];motion=[]
    names='frame n fixed steps solves clock_ms s v legs tick travel arm reason command speed limit phase rev owner station mode target ui text call trial canBoard busy feet capsule enabled picker panels active indexes checks hits faults queries moved maxMove colliders seatErr dx dy dz frame_ms raf_ms sim_ms solver_ms render_ms draw tri readCount pxW pxH'.split()
    for i,q in enumerate(rows):
        assert q['serial'] and q['stepOwner']==q['step']
        assert q['viewport']==[844,390] and q['viewportExtra']==[844,390,1]
        assert q['other']==seed['other'] and q['train'][0]==home and q['owner'] in ('',home)
        assert q['stationaries']==1 and 0<=q['panels']<=1
        assert q['bodies']==1414 and q['colliders']>20000 and q['trip']=='off'
        assert q['owned']==7784 and q['vehicles']==5 and q['lifts']==2 and q['hp']==100 and q['bones']==65
        assert q['pins'] and q['buffers']==[True,True] and q['bufferCount']==2
        assert q['guard']==q['step']+1 and q['fixed']==q['steps']==q['solves']
        assert q['station'] in ('','m02.silver-foothills.foot',north) or not q['owner']
        flags=[q.get(k) for k in ['dead','motion83Fault','cabin85Fault','block','full','fallback','lost','weather','oldErrors','interventions']]
        assert not any(flags),(i,flags)
        assert math.dist(q['heroWorld'],q['actor'])<.00001
        _,s,v,legs=q['train'];tick,travel,arm,reason,interventions=q['callMotion']
        assert not interventions and abs(s-3.6-travel)<1e-8
        if q['owner']:
            assert abs(s-q['s'])<.000006 and abs(v-q['v'])<.000006
        assert q['phase']!='ride' or q['seatError']<.00004
        if q['enabled']:assert q['arm']==arm and q['reason']==reason and q['railTick']==tick
        hud=q.get('hud')
        # Geometry and text are separate to avoid duplicating controls every rendered frame.
        if hud:
            assert bool(q['panels'])
            assert ('call' in hud['controls'])==q['call'][0] and ('trial' in hud['controls'])==q['trial'][0]
            for key in ('call','trial'):
                if q[key][0]:assert hud['controls'][key]['disabled']==q[key][1]
        else:assert not q['panels'] and not q['call'][0] and not q['trial'][0]
        if q['owner']:moved,peak=q['motion'].split(',')
        else:moved=peak=None
        vals=[q['serial'],q['step'],q['fixed'],q['steps'],q['solves'],round(q['now'],4),s,v,legs,tick,travel,arm,reason,q.get('command'),q.get('value'),q.get('limit'),
           q['phase'],q['revision'],int(q['owner']==home),{north:2,'m02.silver-foothills.foot':1}.get(q['station'],0) if q['owner'] else 0,
           q.get('mode'),q.get('target'),unique(layouts,hud),unique(labels,q['text']),int(q['call'][0])*(1+int(q['call'][1])),
           int(q['trial'][0])*(1+int(q['trial'][2]=='取消试停')),q['board'],q['busy'],q['foot'],q['collider'],q['enabled'],q['picker'],q['panels'],
           q['active'],q['globalIndexes'],q['guard'],sum(x['hits'] for x in hud['controls'].values()) if hud else 0,
           sum(bool(x) for x in flags)+interventions,q['queries'] if q['owner'] else None,moved,peak,q['colliders'],q['seatError'] if q['phase']=='ride' else None,
           *vec(q['actor'],origin),*[round(q[k],4) for k in ['frameMs','rafMs','sim','solver','renderMs']],q['draw'],q['tri'],q['reads'],*q['renderSize']]
        assert len(vals)==len(names)
        motion.append(['-' if a is None or a=='' else int(a) if isinstance(a,bool) else a for a in vals])
    for i in range(0,len(rows),120):
        path=out/('frames-%02d.tsv'%(1+i//120))
        with path.open('x') as f:
            fields=csv.writer(f,delimiter='\t',lineterminator='\n')
            fields.writerow(names);fields.writerows(motion[i:i+120])
        traces[path.name]=h(path)
    sets=[]
    for hud in layouts:
        if hud: hud['controls']=unique(sets,hud['controls'])
    with (out/'ui.json').open('x') as file:
        file.write('{\n')
        for i,(k,arr) in enumerate([('labels',labels),('controlSets',sets),('layouts',layouts)]):
            file.write(('' if not i else ',\n')+json.dumps(k)+': [\n')
            file.write(',\n'.join(json.dumps(x,separators=(',',':'),ensure_ascii=False) for x in arr)+'\n]')
        file.write('\n}\n')
    keep='base source web launcher uiCSS entry version walk checkpoint witness fresh assets cold viewport environment restoreError startUTC utc errors android deviceFPS images audit extra picker finished groundSave finishSave deckError steering walkChordM emptyM frames status inputs'.split()
    meta={k:w[k] for k in keep if k in w}
    meta['audit'].pop('hiddenExit',None)
    meta.update(events=events,stick=w['layouts']['stick'],files=traces,rawFrames=h(raw),rawReceipt=h(d/'web.json'),rawEvents=h(d/'events.local.jsonl'),
                identity=h(out/'identity.json'),ui=h(out/'ui.json'),knownWorld={'owner':home,'other':seed['other'],'north':north,'stop':ref['sourceStop']},
                pointOffsets=goals,deckOffset=target,legacy=legacy,legacyCheckpoints=5,
                runScripts={n:h(p/n) for n in ['drive.mjs','ground.mjs','route.mjs','closed.py']})
    save(out/'web.json',meta)
    print(len(rows),len(traces),len(labels),len(layouts))
if __name__=='__main__':run(*(Path(x) for x in sys.argv[1:]))

