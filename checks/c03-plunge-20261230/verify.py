"""Offline cross-check for the archived fresh-spawn jump. Do not run a browser."""
import json,gzip,sys,math
from pathlib import Path
from archive import sha
if not __debug__:raise RuntimeError("assertions required")
D=Path(__file__).resolve().parent
def read(name):return json.loads((D/name).read_bytes())
def diff(a,b):return round(a-b,3)
def evaluate():
    source=read('archive.json')
    assert sha((D/'archive.json').read_bytes())=='b5cb0179f61b6f51f4047020c79be879d8f2ca1d95b2c3a36b33a15549e4268a'
    meta=read('meta.json')
    assert meta['driver']==sha((D/'touch.mjs').read_bytes()) and meta['manifest']==source['manifest']
    assert meta['files']==101 and meta['closed'] and not meta['errors'] and not meta['misses']
    assert meta['entry']=='https://appassets.androidplatform.net/index.html'
    guard=(D/'guard.log').read_text()
    assert guard.count('One local Web entry')==guard.count('Session closed')==1
    raw=gzip.decompress((D/'trace.jsonl.gz').read_bytes())
    assert sha(raw)=='9a82510835eff86ef0d255cb485c57e871c205ad0f181d49f2d6c1877a9c67c9'
    data=[json.loads(line) for line in raw.splitlines()]
    ready=data[0]
    assert ready['kind']=='ready' and ready['courtSkills'] and ready['bones']==65 and len(ready['clips'])==28
    assert set(source['tracks']).issubset(ready['clips'])
    assert math.hypot(ready['p'][0],ready['p'][2]-115)<.1
    rows=[r for r in data if r['kind']=='frame']
    events=[r for r in data if r['kind']=='event']
    requests=[r for r in data if r['kind']=='request']
    assert len(rows)==meta['frames'] and len(events)==meta['events']
    assert all(r['pins']==[True,True] and r['protectedYard'] and not r['busy'] and r['hp']==100 and
        r['quality']==2 and not r['adaptive'] and r['size']==[844,390] and r['renderer']['calls']>0 and
        r['renderer']['triangles']>0 for r in rows)
    assert all(0<=b['step']-a['step']<=6 for a,b in zip(rows,rows[1:]))
    assert all(e['trusted'] and e['device']=='touch' and e['primary'] for e in events)
    assert [r['key']for r in requests]==['jump','attack']
    gestures=[]
    for task in requests:
        key=task['key']
        point=ready['controls'][key]
        seen=[e for e in events if e['key']==key]
        assert all((e['x'],e['y'])==(point['x'],point['y']) and point['visible'] for e in seen)
        assert [e['type'] for e in seen]==['pointerdown','pointerup','lostpointercapture']
        down,up,_=seen
        assert down['id']==up['id'] and down['step']>=task['after']
        follow=next(r for r in rows if r['step']>up['step'])
        gestures.append(dict(button=key,requestedAfter=task['after'],down=down['step'],up=up['step'],
          heldMs=diff(up['at'],down['at']),upQueueMs=diff(up['received'],up['at']),
          firstAfterUp=follow['step'],firstAfterUpMs=diff(follow['read'],up['at'])))
    assert len(events)==6
    jump=next(e for e in events if e['key']=='jump' and e['type']=='pointerdown')
    strike=next(e for e in events if e['key']=='attack' and e['type']=='pointerup')
    assert jump['grounded'] and jump['anim']=='idle'
    peak=max(rows,key=lambda x:x['p'][1])
    def phase(name):
        return [r['step']for r in rows if r['anim']==name]
    y=jump['p'][1]
    active=[r for r in rows if r['step']>strike['step']]
    stages=[]
    for r in rows:
        key=[r['anim'],r['pose'],r['grounded']]
        if stages and stages[-1]['state']==key:stages[-1]['steps'].append(r['step'])
        else:stages.append(dict(state=key,steps=[r['step']]))
    outcome=dict(release='HOLD',trace=sha(raw),gestures=gestures,
        peakStep=peak['step'],peakRiseM=round(peak['p'][1]-y,6),
        attackUpHeightM=round(strike['p'][1]-y,6),attackAirborne=not strike['grounded'],
        stages=stages,feedback=list(dict.fromkeys(r['feedback'] for r in rows if r['feedback'])),
        landing=[r['step']for r in active if r['grounded']][:1],
        recovered=[r['step']for r in active if r['grounded'] and r['anim']==r['pose']=='idle'],
        finalDeltaXYZ=[round(b-a,6)for a,b in zip(jump['p'],rows[-1]['p'])],
        notRun=['combined candidate','target contact / damage','cancel / retrigger','high fall / wings',
                'individual bones in live frames','Android hardware','human feel','phone FPS'])
    assert meta['reason']=='idle twice' and outcome['attackAirborne'] and strike['anim']=='fall'
    assert peak['step']<requests[1]['after']<=strike['step'] and strike['p'][1]<peak['p'][1]
    assert [r['state'][0]for r in stages]==['idle','jump','air','fall','plungePrep','plunge','plungeLand','idle']
    assert all(r['anim']==r['pose'] for r in rows)
    assert all(not r['grounded'] and r['action']==r['anim'] for r in active if r['anim'] in ('plunge','plungePrep'))
    assert all(r['grounded'] and r['action']=='plungeLand' for r in active if r['anim'] in ('idle','plungeLand'))
    outcome['estimatedStartSteps']={name:sorted({r['step']-round(60*r['age']) for r in active if r['anim']==name})
        for name in ('plungePrep','plunge','plungeLand','idle')}
    assert all(len(x)==1 for x in outcome['estimatedStartSteps'].values()) and len(outcome['recovered'])==2
    outcome['lastActionField']=rows[-1]['action']
    outcome['notRun'].append('re-input after landing')
    return outcome
if __name__=='__main__':
    result=evaluate()
    if sys.argv[1:]==['--save']:(D/'result.json').write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n')
    elif len(sys.argv)>1:raise SystemExit('verify.py [--save]')
    assert result==read('result.json')
    print(result['release'],*(item['state'][0]for item in result['stages']))
