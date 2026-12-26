"""Offline verification of the redacted, native R8-62 / 65 evidence.
Python 3.10+, standard library. Run from any directory without arguments.
"""
from pathlib import Path
from hashlib import sha256
import json, re, sys, math
assert not sys.flags.optimize
root=Path(__file__).resolve().parent
A='6f2223615d19f01edcb743856b0f5e839c0a575d4c82ff1b991b9e7346570707'
B='d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406'
launch={A:'8ae22b0bbce6292341ffaca78d46b478eeb32b9602977d749f7c7a987f7097a0',
        B:'78b9ad4ab19c476942c7f3f77e6e0d4daf6fa5ff7978bb62a35db7ace4f185be'}
route=[65,130,195,130,65,0,-65,-130,-195,-130,-65,0]
def load(name):
    buf=(root/name).read_bytes()
    assert not re.search(rb'(?i)((?<![a-z])[a-z]:[\\/]|/Users/|/home/|/tmp/|localStorage|Bearer |data:image|#version 300|shaderSource|file://)',buf)
    return json.loads(buf)
def digest(name):return sha256((root/name).read_bytes()).hexdigest()
def equals(x,y):assert math.isclose(x,y,abs_tol=0.011),(x,y)
def mean(seq):return round(sum(seq)/len(seq),2)
def ordered(rows,key):return sorted(row[key] for row in rows)
def check(name,web,q=1,short=False):
    d=load(name)
    assert d['backend']=='native' and d['web']==web and d['launcher']==launch[web]
    assert d['entry']=='https://appassets.androidplatform.net/index.html'
    assert d['version']=='159.0.4402.78' and re.search('RX 7700S.*D3D11',d['engine']) and d['khr']
    assert d['size']==[1280,720] and d['dpr']==1 and d['quality']==q and d['sun']==10.35 and d['weather']==0
    assert all(not d[k] for k in ['adaptive','shake','blur','flow'])
    assert d['style']==('prefix' if short else 'detail') and d['laps']==(1 if short else 2) and d['lead']==0
    assert d['terrain'] and d['warm']==(web==B)
    guard=d['guards']
    assert [guard[k] for k in 'total active forge regions clips bones errors'.split()]==[7784,106,52211,10,28,65,0]
    assert all(guard[k] for k in 'offline checked closed oldSlotAbsent'.split()) and guard['pins']==[True,True]
    moves=d['moves']; f=d['frames']; g=d['gl']; t=d['timing']; c=d['clock']
    assert [r[1] for r in moves]==(route[:3] if short else route*2)
    assert [r[0] for r in f]==list(range(1,len(f)+1))
    assert [r[0] for r in moves]==list(range(1,len(moves)+1))
    assert [r[2] for r in moves]==[r[0] for i,r in enumerate(f) if i and r[2]!=f[i-1][2]]
    assert all(r[4]<=r[5]<=s[4] for r,s in zip(f,f[1:]))
    assert 0<t['ready']<=t['menu']<=t['down']<=t['inputIssued']<=t['inputReceived']<t['firstTurnEnd']
    assert [t[k] for k in 'inputIssued inputReceived firstTurnEnd firstTurnNext'.split()]==moves[0][3:7]
    assert t['firstHotspotNext']==moves[2][6] and t['lastLapNext']==moves[-1][6]
    assert t['firstLapNext']==(None if short else moves[11][6])
    equals(c['firstResponse'],t['firstTurnEnd']-t['inputIssued'])
    equals(c['fromReadyToIssued'],t['inputIssued']-t['ready'])
    equals(c['inputQueueMs'],t['inputReceived']-t['inputIssued'])
    assert c['linksBeforeReady']==c['prepProgramLogs']==c['prepShaderLogs']==0
    assert g['failed']==g['nonemptyLogs']==g['shaderMessages']==0
    assert g['programLogs']==g['linkChecks']==g['uniformQueries']==g['attributeQueries']==g['shaderLogs']//2
    assert g['programLogs']*2==g['shaderLogs']
    assert sorted(set(p[0] for p in d['programs']))==ordered(d['programs'],0)
    assert all(re.fullmatch('[a-f0-9]{64}',p[0]) for p in d['programs'])
    if web==B:
        qu=d['queue']
        assert qu['state']=='complete' and qu['ready']==qu['links']==g['prelinks']
        assert not qu['pending'] and qu['peak']<=16 and qu['batches']==len(d['batches'])
        assert g['polls']-g['falsePolls']==g['prelinks']==sum(b[2] for b in d['batches'])
        assert all(0<=b[2]<=4 and b[1] in (2,3) for b in d['batches'])
        assert c['firstPrepLink']>=t['ready']
    else:
        assert d['queue'] is None and not d['batches'] and not g['prelinks'] and not g['polls']
    keys={}; readiness=[]
    for m in moves:
        seq,dx,n,issued,recv,end,after,raf,cpu,frame,sim,rapier,draw,tri,links,logs,logms,shader,uniform,ums=m
        assert issued<=recv<=end<=after
        x=f[n-1];nxt=f[n]
        assert x[2]==seq and x[15]==1 and abs(x[3]+dx*.005)<.0001
        assert [x[5],nxt[4],nxt[6],x[10],x[7],x[8],x[9],x[12],x[13]]==m[5:14]
        assert frame>=cpu and frame>=sim>=rapier and draw>0 and tri>0
        prog=[p for p in d['programs'] if p[7]==n]
        assert len(prog)==logs==uniform and shader==logs*2
        equals(sum(p[9] for p in prog),logms);equals(sum(p[12] for p in prog),ums)
        assert all(p[10] is True and p[14]==p[16]==p[17]==n for p in prog)
        assert all(p[8]>=p[3] and p[15]>=p[8] for p in prog)
        count=sum(p[6] is not None and p[6]<p[8]-p[9] for p in prog)
        if prog:
            keys[seq]=sorted((p[0],p[1]%2,p[11],p[13]) for p in prog)
            readiness.append([seq,logs,links,count])
    if q==1:
        assert g['startupLinkCount']==105 and g['links']==133 and g['programLogs']==(131 if short else 133)
        assert {k:len(v) for k,v in keys.items()}==({1:2,2:6,3:18} if short else {1:2,2:6,3:18,7:2})
        assert len(d['programs'])==28
        assert all((logs==rd and links==0) if web==B else (logs==links and rd==0) for _,logs,links,rd in readiness)
        if web==B:
            assert g['prelinks']==28 and all(p[1] in (2,3) and p[2]<p[5] and p[3]<p[6] for p in d['programs'])
            assert sum(p[4] for p in d['programs'])==g['falsePolls']
            assert sum(p[6]<t['inputIssued'] for p in d['programs'])==c['completeBeforeIssued']
            assert sum(p[6]<t['inputReceived'] for p in d['programs'])==g['firstInputReady']
        else:assert all(p[1] in (0,1) and p[6] is None for p in d['programs'])
    assert len(d['summary'])==d['laps']
    stats=[]
    for j,s in enumerate(d['summary']):
        group=moves[j*12:j*12+12];lo=group[0][2];hi=group[-1][2]
        interval=f[lo:hi+1];source=f[lo-1:hi]
        assert all(r[6]>0 for r in interval) and all(r[11]==6 and r[16]==106 for r in source)
        assert len(interval)==s['intervals']==len(source)
        raf=ordered(interval,6);equals(sum(raf),s['rafTotal'])
        assert [raf[math.ceil(len(raf)*p)-1] for p in [.5,.95,1]]==[s[k] for k in ['rafP50','rafP95','rafMax']]
        equals(group[-1][6]-group[0][3],s['elapsed']);equals(group[2][6]-group[0][3],s['firstThree'])
        for col,k in [(8,'movedRender'),(7,'movedNextRAF'),(14,'links'),(15,'logs'),(16,'logMs'),(17,'shaderLogs'),(18,'uniforms'),(19,'uniformMs')]:
            equals(sum(m[col] for m in group),s[k])
        peak=max(interval,key=lambda r:r[6])
        stats.append(dict(n=len(raf),maxInterval=raf[-1],peakFromFrame=peak[0]-1,tail=interval[-1][6],
            maxSubmit=max(x[10] for x in source),maxFrame=max(x[7] for x in source),
            meanInterval=mean(raf),meanSim=mean([x[8] for x in source]),meanRapier=mean([x[9] for x in source]),
            meanSubmit=mean([x[10] for x in source])))
    print(name,digest(name),readiness,'ms',t['ready'],t['firstTurnEnd'],t['firstLapNext'],stats)
    return d,keys
if __name__=='__main__':
    a,ak=check('turn62.json',A)
    b,bk=check('turn65.json',B)
    assert ak==bk
    for x in (a,b):
        print(x['web'][:8], 'first, second, third, seventh moves')
        for i in (0,1,2,6,12,13,14,18):
            m=x['moves'][i]
            p=[r for r in x['programs'] if r[7]==m[2]]
            ok=sum(r[6] is not None and r[6]<r[8]-r[9] for r in p)
            print(m[0],m[1],m[8],m[7],m[14],m[15],m[16],ok)
        print('page>ready, page>cold end, first issued>cold end, hot elapsed',
              x['timing']['ready'],x['timing']['firstLapNext'],x['summary'][0]['elapsed'],x['summary'][1]['elapsed'])
    print('Recomputed. No performance or release approval.')
