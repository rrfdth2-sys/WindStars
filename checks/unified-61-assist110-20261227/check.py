"""Offline acceptance of the combined evidence, using only the contents of this directory.
Optionally pass the original 59 checks directory to compare the exact vehicle and transfer traces.
"""
from pathlib import Path
import sys,csv,hashlib,math,json
from check_native import build,verify,negative
from review_rider import j,h,root
from timing import review,order
if not __debug__:raise RuntimeError('run with assertions')
def gitblob(p):
    val=p.read_bytes()
    return hashlib.sha1(b'blob '+str(len(val)).encode()+b'\0'+val).hexdigest()
def stages():
    first=j(root/'stage1-readback.json');second=j(root/'stage2-readback.json')
    assert first['commit']=='a3f83bc4d89f73395a0ac0e62ba8ae0f4668b31a' and first['base']=='d4fa2609301e7803931a34c37a936473e06e4933'
    assert second['base']==first['commit'] and second['commit']=='0f6ac4c6bac0f94d3d2dd0fe241c98dae1a8d878'
    assert len(second['files'])==17 and all(r['exact'] for r in second['files'])
    for f in first['files']+second['files']:
        name=Path(f['path']).name
        if name not in {'DEVELOPMENT_PROGRESS.md','README.zh-CN.md','audit_join.py'}:assert gitblob(root/name)==f['blob']
    cmp=j(root/'comparisons.json')
    assert cmp['observedRows']==1429 and cmp['stepShift']=={'0':373,'433':1056}
    vals=[]
    for k in (1,2,3):
        for row in csv.DictReader((root/f'native-{k}.tsv').read_text().splitlines(),delimiter='\t'):
            row.pop('n');vals.append(row)
    assert hashlib.sha256(json.dumps(vals,separators=(',',':'),ensure_ascii=False).encode()).hexdigest()==cmp['matchesAllButStep']
    assert len(j(root/'proof-inputs.json'))==cmp['inputs']==11
def bridge(q):
    b=build();s=q['stats'];a=s['guard']
    assert q['status']=='PASS' and s['source']==b['source'] and s['web']==b['web']
    assert s['solves']==s['ticks']==sum(q['windows'].values())+6 and s['legacyChecks']==s['ticks']*6
    assert min(map(int,q['windows']))==9 and max(map(int,q['windows']))<=18
    assert a['bufferCount']==2 and a['vehicles']==5 and a['lifts']==2 and not a['fallbacks']
    names='trial-request trial-stopped trial-ground C1 C2 C3 C4 platform dispatch arrived station-seated station-ground'.split()
    seq=q['records'];assert [x['name'] for x in seq]==names
    d={v['name']:v for v in seq}
    assert all(x['n']<=y['n'] for x,y in zip(seq,seq[1:]))
    assert not any(x['call'] and x['trial'] or x['riding'] and x['calling'] for x in seq)
    assert d['trial-request']['trial'] and d['trial-stopped']['riding'] and not d['trial-stopped']['v']
    rail=d['trial-stopped']['s'];assert abs(rail-80.030182)<.02
    assert all(x['s']==rail and x['v']==0 for x in seq[1:9])
    assert d['trial-ground']['n']-d['trial-stopped']['n']==62 and all(x['ground'] for x in seq[2:10])
    assert d['platform']['call'] and not d['platform']['canBoard'] and d['dispatch']['calling']
    assert d['platform']['n']==d['dispatch']['n'] and q['checks']==2 and q['rays']==72 and q['scans']>0
    assert d['arrived']['n']-d['dispatch']['n']==q['queries']==q['seen'] and q['seen']>0
    assert d['arrived']['canBoard'] and d['arrived']['tiles']==9 and d['arrived']['v']==0
    assert d['arrived']['s']-rail==q['emptyM'] and d['arrived']['s']==j(root/'station.json')['full']['end']
    assert d['station-seated']['riding'] and d['station-ground']['ground'] and not d['station-ground']['riding']
    assert s['legacy']==6 and s['ownKeys']==2 and s['activeRange']==[106,314]
    assert q['onFoot']==304 and abs(q['walked']-10.542533)<1e-6 and q['first']==2347
    assert [row['n'] for row in seq]==[1659,2037,2099,2164,2197,2315,2387,2403,2403,2752,2796,2836]
    assert q['checks']==2 and q['rays']==72 and q['scans']==26 and q['queries']==349
    assert list(q['tracks'])==['bridge-1.tsv','bridge-2.tsv']
    rows=[]
    for name,expected in q['tracks'].items():
        path=root/name
        assert h(path)==expected
        rows.extend([list(map(int,t)) for t in list(csv.reader(path.read_text().splitlines(),delimiter='\t'))[1:]])
    assert len(rows)==s['ticks']-6
    rest=round(rail*1e6);last=3600000;areas={};active=[];periods=[]
    for i,(n,x,v,state,tiles,a) in enumerate(rows,7):
        assert n==i and 0<=x-last<=51667 and 0<=v<=3100000 and 0<=state<128
        calling,busy,seated,capsule,ground,call,trial=[bool(state&(1<<k)) for k in range(7)]
        assert busy!=capsule and not (calling and busy) and not (trial and call)
        assert not trial or seated and busy and not calling
        assert not call or ground and capsule and not calling
        if 2037<=n<=2403:assert x==rest and v==0
        if 2099<=n<=2752:assert capsule and ground and not trial
        if n>=2752:assert (x,v)==(round(d['arrived']['s']*1e6),0)
        if not periods or periods[-1][-1]!=state:periods.append((n,state))
        areas[str(tiles)]=areas.get(str(tiles),0)+1
        active.append(a);last=x
    assert areas==q['windows'] and [min(active),max(active)]==s['activeRange']
    assert periods==[(7,18),(38,22),(1631,86),(2010,22),(2038,18),(2099,24),(2347,56),(2404,25),
                     (2752,24),(2765,18),(2796,22),(2797,18),(2828,24)]
    for event in seq:
        tick=rows[event['n']-7]
        assert tick[1:3]==[round(event[k]*1e6) for k in ('s','v')] and tick[4:]==[event['tiles'],event['active']]
def web(w):
    b=build();c=j(root/'closed.json');f=j(root/'station.json')['full']
    assert w['status']==c['status']=='PASS' and w['web']==b['web'] and w['source']==b['source']
    assert w['checkpoint']==f['checkpoint'] and w['fresh'] and w['environment']['offline'] and not w['errors']
    # The number of write batches is specific to this closed profile. Verify
    # its own ledger, not the batch count from a previous browser run.
    assert w['legacyPreserved']==c['originals']==6 and not c['legacyOverwrites'] and not c['deletions']
    assert c['crc32cChecked']==3 and c['candidateKeys']==2 and c['candidateWrites']==3
    assert c['verifiedSource']=='3e1bd8dc35ff52f87e77456b704e513b2f5d8a8e1ee03e1c8b652a51eda80d06'
    assert c['validator']=='66d93d12ae6db927a8b84db673b00645b56a4fa58cdf69cd6706a9f0ca66f121'
    t=w['touches']
    assert [q[1] for q in t]==['pointerdown','pointerup','click'] and all(q[2]=='call' and q[3] for q in t)
    assert t[0][4]==t[1][4]=='touch' and t[0][0]<=t[1][0]<=t[2][0]
    assert w['prefix63']['frames']==63 and w['prefix63']['steps']==w['prefix63']['solves']
    assert h(root/'web.tsv')==w['trace']
    rows=list(csv.DictReader((root/'web.tsv').read_text().splitlines(),delimiter='\t'))
    assert len(rows)==w['frames']==w['trialHiddenFrames']>=63 and w['steps']==w['solves']
    assert sum(int(u['fixed']) for u in rows)==w['steps']
    click=t[2][0];last=None
    for row in rows:
        step=int(row['step'])
        assert row['fixed']==row['solves'] and int(row['tick'])==max(0,step-click)
        assert row['phase']=='walk' and 106<=int(row['active'])<7784
        assert row['flags']==('100011' if step<=click else '000011')
        if last:assert int(row['frame'])==int(last['frame'])+1 and step-int(last['step'])==int(row['fixed'])
        last=row
    assert sum(float(u['v'])>0 for u in rows)==w['short']['moving']>=25
    assert sum(int(u['step'])>click for u in rows)==w['short']['compared'] and w['short']['peakError']<.000009
    assert w['peak']>3.05 and float(rows[-1]['v'])>0
    return rows
def restore(q):
    b=build();x=q['verified']
    assert x['back']==x['61'] and x['61']['source']==b['baseSource'] and x['61']['web']==b['reference']
    assert x['61']['all120']==b['baseline120'] and x['join']['all120']==b['current120']
    assert x['join']['source']==b['source'] and x['join']['web']==b['web']
    assert list(x)==['103','108','60','61','110','join','back']
    assert q['negative']==['missing-style','old-entry'] and q['wrongDirectionRejected']==2
    assert [q['restoredSource'],q['restoredWeb'],q['restoredRuntime']]==[854,101,120]
    assert q['preservedModel']==b['model'] and q['style105']==b['uiCSS'] and not q['addedTrackM']
    assert q['hooks']==b['observed']['hooks'] and len(q['tourSources'])==3
    assert q['tour']=='2498a7d7d7a3e385bff1d8d3915d3751a7f19a54337eed26970213da147d3ff4'
    assert q['entry60onward']=='2aff5dc081b9bb9a19ed7115d260cc24ffe071f9ec9e25df2cd6e5d438b525ad'
    s=j(root/'silver.json')
    assert s['sameAs']==[103,108,60,61] and s['quality']==2 and s['grounded']==s['walking']==804 and not s['fallbacks']
    assert s['ticks']==s['solves']==1680 and s['activeRange']==[106,106] and s['motionLive']==782 and s['cabinLive']==92
def repeat59(path,rows):
    n=j(root/'station.json');f=n['full']
    tables=[(path/f'motion-{k}.tsv').read_bytes().splitlines(keepends=True) for k in (1,2,3)]
    train=tables[0]+tables[1][1:]+tables[2][1:]
    assert hashlib.sha256(b''.join(train)).hexdigest()==f['trace']
    assert h(path/'transfer.tsv')==f['poses'] and h(path/'brake.tsv')==n['brake']['trace']
    for rec in rows:
        i=int(rec['tick'])
        if i:
            row=train[i].decode().split('\t')
            assert int(row[0])==286+i and [float(row[k]) for k in (1,2,3,4)]==[float(rec[k]) for k in ('s','v','travel','legs')]
            assert math.dist([float(row[k]) for k in (5,6,7)],[float(rec[k]) for k in 'xyz'])<.000009
    print('PASS original 59 motion, transfer, braking and every post-click Web sample')
def main():
    stages();verify()
    info=j(root/'counters.json')
    assert review(info)==j(root/'timing.json')
    re=j(root/'reversal.json');restore(re)
    w=j(root/'web.json');rows=web(w)
    q=j(root/'bridge.json');bridge(q)
    rejects=negative(bridge,q,[(['checks'],1),(['rays'],0),(['queries'],0),(['records',7,'trial'],True),(['records',9,'tiles'],18)])
    rejects+=negative(web,w,[(['touches',2,3],False),(['trialHiddenFrames'],0),(['steps'],0),(['short','peakError'],1)])
    rejects+=negative(restore,re,[(['restoredRuntime'],119),(['verified','back','source'],'wrong'),(['addedTrackM'],1)])
    rejects+=negative(review,info,[(['counts','join','spans',0,'indexes'],240),(['counts','61','spans',2,'ui','canStand'],1),(['performance'],'PASS')])
    print('PASS controlled integration, serial counters, short Web, restore. Additional mutations rejected',rejects)
    if len(sys.argv)>1:repeat59(Path(sys.argv[1]),rows)
    print('HOLD performance and distribution')
if __name__=='__main__':main()
