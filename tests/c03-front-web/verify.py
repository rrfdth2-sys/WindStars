"""Offline comparison. Only record browser samples that were actually observed."""
from one import pinned,read,sha,C,A,HEAD,M,SOURCE,LAUNCH,ENGINE
import json,gzip,sys,math
from check import measure,rounded,vector
if not __debug__:raise RuntimeError("assertions required")
def deg(x):return rounded(math.degrees(x))
def contact(e):return (e['type'],e['key'],e['x'],e['y'],e['primary'])
def angle(r):return [deg(r['modelYaw']),deg(r['controlYaw'])]
def tap(ev,rows):
    down=ev[0]
    up=next(e for e in ev if e['type']=='pointerup')
    assert len({e['id'] for e in ev})==1 and all(e['key']=='attack' for e in ev)
    assert down['type']=='pointerdown' and up['captured']
    active=[r for r in rows if r['n']>up['after']]
    sword=[r for r in active if r['anim'].startswith('slash')]
    starts=sorted({r['step']-round(r['age']*60) for r in sword})
    retained=(starts==[up['step']+1] and angle(down)==[-90.,-90.] and
        all(angle(r)==angle(down) and r['anim'] in ('slash1','idle') for r in active))
    return dict(retainsRecoveredHeading=retained,trigger=up['step'],tapMs=rounded(up['at']-down['at']),upListenerDelayMs=rounded(up['received']-up['at']),
        firstAfterUpMs=rounded(active[0]['observed']-up['at']),before=angle(down),after=angle(active[-1]),
        samples=[[r['step'],r['anim'],*angle(r)]for r in active],
        starts=starts,
        deltaXYZ=list(map(rounded,vector(down,active[-1]))))
def compare(d):
    oldRaw=gzip.decompress((A/'web.json.gz').read_bytes())
    assert sha(oldRaw)=='8bcb94ad9f39d7cac6814f6b6e1c533287e3d612dde3cec08b2d2f08b3b5c876'
    old=json.loads(oldRaw)
    src=(A/'target.jsonl.gz').read_bytes()
    assert sha(src)=='18ff263b7e626945a3ce552240f507bd263f751e54a3fcb41dfe224488cfd5ad'
    held,released,candidate=map(json.loads,gzip.decompress(src).splitlines())
    assert candidate['config']['source']==SOURCE
    assert d['entry']==old['entry'] and d['fresh'] and d['engine']==old['engine']==ENGINE
    assert d['manifest']==M and d['loaded']>=1 and not d['errors'] and not d['failure']
    a=d['initial']
    assert a['screen']==[844,390] and a['dpr']==1 and a['bones']==65 and a['clips']==28 and a['courtSkills']
    assert a['services']==3 and math.hypot(a['p'][0],a['p'][2]-115)<.1
    assert d['phases'][:2]==old['phases'][3:] and len(d['phases']) in (2,3)
    events,rows=d['events'],d['rows']
    assert len(d['marks'])==3*len(d['phases'])
    assert all(e['trusted'] and e['source']=='touch' and e['step']==rows[e['after']-1]['step'] for e in events)
    last=a['step']
    for n,r in enumerate(rows,1):
        assert r['n']==n and 0<=r['step']-last<=6 and r['guarded'] and r['buffers']==[True,True]
        assert r['quality']==2 and not r['adaptive'] and r['renderer']['calls']>0 and r['renderer']['triangles']>0
        assert r['px']==a['screen'] and r['grounded'] and r['hp']==100 and r['pose']==r['anim']
        last=r['step']
    out=dict(loaded=d['loaded'],errors=len(d['errors']),trustedTouches=len(events),frames=len(rows),
        firstRead=a['step'],lastRead=last,actions=[],sword="NOT RUN")
    cursor=0
    for i,(name,axis,button,minimum) in enumerate(d['phases']):
        start,schedule,end=d['marks'][i*3:i*3+3]
        assert start['name']==schedule['name']==end['name']==name and start['begin']==cursor
        ev=events[cursor:end['end']]
        cursor=end['end']
        active=[r for r in rows if start['step']<r['step']<=end['step']]
        assert end['step']-ev[-1]['step']>=minimum and active[-1]['grounded'] and not active[-1]['stick']
        assert active[-1]['anim']=='idle'
        cmds=[s[0] for s in schedule['schedule']]
        if name=='sword':
            assert i==2 and cmds==['touchStart','touchEnd']
            p=a['points']['attack']
            assert p['visible'] and [ev[0]['x'],ev[0]['y']]==[p['x'],p['y']]
            out['sword']=tap(ev,active)
            continue
        before,_,after=old['marks'][9+i*3:12+i*3]
        oe=old['events'][before['begin']:after['end']]
        assert cmds==['touchStart','touchMove','touchStart','touchEnd']
        result=measure(active,ev,name,axis,button)
        result['sameContactsAsPrior']=list(map(contact,ev))==list(map(contact,oe))
        result['bothUpAtSameTimestamp']=len({e['at'] for e in ev if e['type']=='pointerup'})==1
        out['actions'].append(result)
        if i!=1:continue
        oldStart=oe[0]['step']
        oldEnd=next(r for r in old['rows'] if r['step']==after['step'])
        out['oldFrontMetres']=-vector(oe[0],oldEnd)[2]
        out['frontStartOffsetXZ']=math.dist(oe[0]['p'][::2],ev[0]['p'][::2])
        out['nativeFrontMetres']=-candidate['cases'][1]['delta'][2]
        out['frontSamples']=[]
        reference={r['step']-oldStart:r for r in old['rows'] if oldStart<r['step']<=after['step']}
        for r in active:
            t=r['step']-result['actionEdge']
            if not 0<t<=30:continue
            h,b,c=(version['rows'][125+t] for version in (held,released,candidate))
            prev=reference.get(t)
            match=(r['anim']==c['anim'] and abs(r['age']-c['age'])<1e-8 and
                abs(r['modelYaw']-c['body'][0])<1e-8 and abs(r['controlYaw']-c['facing'])<1e-8)
            out['frontSamples'].append(dict(step=r['step'],offset=t,age=rounded(r['age']),anim=r['anim'],
                display=deg(r['modelYaw']),control=deg(r['controlYaw']),grounded=r['grounded'],
                prevWeb=deg(prev['modelYaw']) if prev else None,oldNative=deg(b['body'][0]),
                heldNative=deg(h['body'][0]),candidateNative=deg(c['body'][0]),matchesCandidate=match))
    assert cursor==len(events)
    return out
def summary():
    guard,s,old,turn=pinned()
    doc=read(C/'lineage.json')
    assert sha((C/'lineage.json').read_bytes())=='b8ce1441c2bd8a2f317bab91479d7c3266987e56571bc0f46c39049e6ad46c91'
    assert doc['shipping']==old['shipping'] and doc['joint']==old['commit'] and doc['front']==HEAD
    assert doc['source']==SOURCE and doc['changed']==turn['changed'] and doc['frontPatch']==turn['patch']
    assert doc['jointPatch']==old['patch'] and doc['model']==old['model']
    assert doc['driver']==sha(s.encode()) and doc['guard']==sha(guard.encode()) and doc['sameLauncherExceptManifest']
    p=doc['proof']
    assert p['manifest']==M and p['verified'][-1]=='OK 101 '+M and p['launcher']==LAUNCH and p['source']==SOURCE
    assert all(p[k]==old['proof'][k] for k in ('sourceFiles','effective','pins','storage','rejected',
        'runtime','flagsAdded','entries','identicalAssets','typecheck'))
    status=(C/'render-status.log').read_text()
    raw=gzip.decompress((C/'web.json.gz').read_bytes())
    assert sha(raw)==doc['trace']=='37165a7b1ee367e25c3c0fad438047daf2f559413308eeeaa1c90bbf21e83c32'
    d=json.loads(raw)
    result=dict(release='HOLD',record=doc['record'],launches=status.count('Opening one fresh Mirror Web entry.'),
        closed='Closed the test browser.' in status,notRun=['reverse lift order','timely nudge','enemy hit',
        'Android hardware','phone FPS','human feel'])
    if doc['record']!='complete':
        result['reason']=d.get('failure') or 'See render-status.log and partial recording'
        return result
    assert result['launches']==1 and result['closed'] and all(doc['journalMatches'].values())
    assert d['driver']==doc['driver']
    result.update(compare(d))
    q,f=result['actions']
    sample=result['frontSamples']
    early=[r['offset'] for r in sample if r['anim']=='dodge' and r['offset']<=13]
    result['observedFirst13']=early
    result['touchAndFacingMatch']=bool(early and all(a['releasedBeforeUpdate'] and a['sameContactsAsPrior']
        and a['upOrder']==['stick',k] and a['idleReleased'] and a['observedStarts']==[a['actionEdge']+1]
        and a['axisDelta']>abs(a['crossAxisDelta']) for a,k in ((q,'Q'),(f,'dodge'))) and
        all(r['matchesCandidate'] and r['grounded'] for r in sample) and
        q['lastDisplayDeg']==q['lastControlDeg']==f['lastDisplayDeg']==f['lastControlDeg']==-90 and
        any(r['offset']<=13 and r['prevWeb']==-90 and r['display']!=r['prevWeb'] for r in sample) and
        sample[-1]['anim']=='idle')
    return result
if __name__=='__main__':
    report=summary()
    dst=C/'result.json'
    if sys.argv[1:]==['--save']:dst.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    elif len(sys.argv)>1:raise SystemExit("verify.py [--save]")
    assert read(dst)==report
    print(report['record'],'observed offsets',report.get('observedFirst13',[]),
        'Web agrees with saved candidate',report.get('touchAndFacingMatch','NOT RUN'),report['release'])
