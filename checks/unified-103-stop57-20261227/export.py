"""Export only this isolated trial. Keep all save material, private screenshots and profiles off GitHub."""
from integrate import *
from collections import Counter
folder=Path(__file__).resolve().parent
def records(p):return list(map(json.loads,p.read_bytes().splitlines()))
def export(p,walk,out):
    d=p/'touch';k=p/'drivers';game=p/'candidate'
    data=j(d/'web.json');raw=records(d/'frames.local.jsonl');events=records(d/'events.local.jsonl')
    guard=[json.loads(x) for x in (p/'guard.jsonl').read_text().splitlines() if x.startswith('{')]
    meta=j(game/'result.json');pins=j(p/'drivers.json')
    assert meta==j(folder/'build.json') and all(h(k/name)==value for name,value in pins.items())
    assert guard[0]['driver']==pins['again.mjs'] and guard[1]['markers']==0 and guard[1]['state']=='idle-start'
    assert guard[-1]['state']=='closed' and guard[-1]['status']==0 and not any(q['state']=='stop' for q in guard)
    assert sum(q['state']=='idle-start' for q in guard)==1
    assert meta['web']==webhash(inventory(game/'runner/web'))==data['web']
    assert tree(inventory(game/'coach'))==meta['source'] and meta['launcher']==data['launcher']==h(game/'runner/play.mjs')
    assert data['uiCSS']==meta['uiCSS'] and meta['uiBytes']==435
    assert data['status']=='PASS' and data['fresh'] and data['environment']['offline'] and data['viewport']==dict(width=844,height=390)
    assert not data['errors'] and data['events']==events and data['frames']==len(raw)
    assert data['before']==data['after'] and data['before']['preserved']==6
    assert all(q['train'][0]=='m02.silver-foothills' and q['other']==raw[0]['other'] and len(q['other'])==2 and all(t[2]==0 for t in q['other']) for q in raw)
    assert all(q['owned']==7784 and q['vehicles']==5 and q['lifts']==2 and q['buffers']==[True,True] and q['pins'] and q['hp']==100 for q in raw)
    assert all(0<q['active']<7784 and not(q['full'] or q['fallback'] or q['lost'] or q['block'] or q['motion83Fault'] or q['cabin85Fault']) for q in raw)
    assert all(q['guard']==q['step']+1 and q['fixed']==q['steps']==q['solves'] and q['bodies']==1414 and q['bones']==65 for q in raw)
    assert all(q['serial']==a['serial']+1 and q['step']==a['step']+q['fixed'] and q['now']>a['now'] for a,q in zip(raw,raw[1:]))
    assert all(q['phase']!='ride' or q['busy'] and not q['collider'] and q['seatError']<.00004 for q in raw)
    assert all(q['trip']=='off' and q['weather']==data['cold']['weather'] and not q.get('mode') and not q.get('target') and not q.get('interventions') for q in raw)
    assert all(t[3] and (t[1] not in ['pointerdown','pointerup','click'] or t[4]=='touch') for t in data['inputs'])
    idx={q['serial']:q for q in raw}
    for q in events:
        assert all(q[key]==idx[q['serial']][key] for key in ['phase','revision','actor','train','step','text'])
    closed=json.loads(subprocess.check_output([sys.executable,'-B',k/'legacy.py',d]))
    assert closed==j(p/'closed.json') and closed['status']=='PASS' and closed['legacyOverwrites']==closed['deletions']==0
    assert closed['unchanged']==data['before']['hashes']
    approach=json.loads(pin(walk/'walk.json','f7458fa84418c806fb7b0bc393b8a1d9317866da9cb685cd9fd9692ccea9a550'))
    assert approach['slot']==h(walk/'checkpoint.local.json') and approach['trace']==data['walk']
    allowed='status entry web launcher fresh viewport assets walk version errors android deviceFPS cold finalSettings environment before after restoreError images imageErrors groundSave atStop atLanding atExploration atReturn atReboard atRejection distance farHorizontal returnError returnHorizontal maxRange onFootFrames walkSpan uiCSS walkHUD'.split()
    dst={name:data[name] for name in allowed if name in data}
    dst['source']=meta['source']
    dst['approach']={key:approach[key] for key in 'steps solves length trace station ground canBoard'.split()}
    dst['closedLog']=closed
    dst['session']=dict(starts=1,peersAtLaunch=guard[1]['markers'],code=guard[-1]['status'],seconds=guard[-1]['unix']-guard[1]['unix'])
    dst['summary']=dict(count=len(raw),first=raw[0]['serial'],last=raw[-1]['serial'],startStep=raw[0]['step'],endStep=raw[-1]['step'],
        fixed=sum(q['fixed'] for q in raw),solves=sum(q['solves'] for q in raw),phase=dict(Counter(q['phase'] for q in raw)),
        peakSpeed=max(abs(q['train'][2]) for q in raw),peakSeatError=max(q['seatError'] for q in raw if q['phase']=='ride'),
        renderSizes=sorted(set(str(q['renderSize']) for q in raw)),otherCars=raw[0]['other'],continuous=True,bothBuffers=True,healthy=True,
        trustedTouches=[t[2] for t in data['inputs'] if t[1]=='pointerdown'],active=[min(q['active'] for q in raw),max(q['active'] for q in raw)])
    dst['hashes']=dict(privateFrames=h(d/'frames.local.jsonl'),privateEvents=h(d/'events.local.jsonl'),rawRecords=h(d/'web.json'),runner=pins['again.mjs'])
    dst['inputs']=data['inputs']
    assert set(data['images'])=={'stopped','exit','landed','away','board','refused'} and not data.get('imageErrors')
    for key,value in data['images'].items():
        f=d/(key+'.png');assert h(f)==value['sha256'] and f.stat().st_size==value['bytes']
        assert f.read_bytes()[16:24]==bytes.fromhex('0000034c00000186')
    dst['events']=[{key:q.get(key) for key in 'name serial step phase revision owner station train arm command reason gear value effective foot busy collider board text actor now'.split()} for q in events]
    table='serial step fixed steps solves guard s v gear value command arm phase revision busy capsule foot board carActive x y z seatError owned vehicles lifts bothBuffers pins fallback blocker lost hp otherStill active motionFault cabinFault now weather interventions shown'.split()
    def cell(val):return str(int(val)) if isinstance(val,bool) else '-' if val is None else str(round(val,9)) if isinstance(val,float) else str(val)
    dst['frames']={};labels=[];layouts=[]
    for n in range(0,len(raw),150):
        part=['\t'.join(table)]
        for q in raw[n:n+150]:
            signal=0
            if q.get('hud'):
                if q['hud'] not in layouts:layouts.append(q['hud'])
                pair=[q['text'],layouts.index(q['hud'])]
                if pair not in labels:labels.append(pair)
                signal=1+labels.index(pair)
            cells=[q[j] for j in table[:6]]+q['train'][1:3]+[q.get(j) for j in table[8:15]]+[q['collider'],q['foot'],q['board'],
                 q['owner']=='m02.silver-foothills',*q['actor'],q.get('seatError'),q['owned'],q['vehicles'],q['lifts'],all(q['buffers']),
                 q['pins'],bool(q['full'] or q['fallback']),bool(q['block']),q['lost'],q['hp'],q['other']==raw[0]['other'],q['active'],bool(q['motion83Fault']),bool(q['cabin85Fault']),
                 q['now'],q['weather'],q.get('interventions') or 0,signal]
            assert len(cells)==len(table)
            part.append('\t'.join(map(cell,cells)))
        name=f'touch-{1+n//150}.tsv'
        put(out/name,('\n'.join(part)+'\n').encode())
        dst['frames'][name]=h(out/name)
    save(out/'labels.json',dict(labels=[None,*labels],layouts=layouts))
    dst['labelHash']=h(out/'labels.json')
    save(out/'touch.json',dst);save(out/'drivers.json',pins)
    print(json.dumps(dst['summary']),len(labels),len(layouts))
if __name__=='__main__':export(*(Path(v).resolve() for v in sys.argv[1:]))
