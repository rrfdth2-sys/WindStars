"""Offline verification from the small, redacted evidence files. Run without -O."""
from pathlib import Path
import re,json,math,hashlib,statistics,datetime
from summarize import aggregate
assert __debug__
here=Path(__file__).resolve().parent
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(k):return json.loads((here/(k+'.json')).read_bytes())
def check(cond,why):
    if not cond:raise AssertionError(why)
def equal(a,b):check(a==b,(a,b))
def build():
    orig=read('identity');on=read('on');off=read('off');rev=read('reverse');measured=read('measured')
    equal(orig['source'],'c904e5237d2bdf7475369a4d2f63e4f299c8aaa3604ed359727206854fd96513')
    equal(orig['web'],'84b734187b5d1213b64965e5cae3a1ad08b603a232fc51af2a4362e9a13f90cb')
    equal((orig['sources'],orig['deliveryFiles'],orig['runtimeFiles'],orig['webFiles']),(854,126,17,101))
    delta=here/'candidate.patch'
    allowed=['src/cartography/m02-s43-carrier.ts','src/cartography/m02-transfer-native-fixture.ts','src/cartography/rail-lift-view.ts',
             'src/world/p0-static132.ts','src/world/p0-terrain59.ts','tools/m04-69.mjs']
    equal(re.findall(r'^\+\+\+ b/(.*)$',delta.read_text(),re.M),allowed)
    for record,mode in [(on,'on'),(off,'off'),(rev,'reverse')]:
        equal(record['mode'],mode);equal(record['patch'],sha(delta));equal(record['edits'],allowed)
        equal(record['baseRoot'],orig['source']);equal(record['base'],orig['base']);equal(record['oldWeb'],orig['web'])
        equal(record['runtime'],orig['runtime']);equal(record['verify'],'OK 101 '+record['web'])
        equal([record[k]for k in ('observed','types','storage','reject','assets','webFiles','reachable')],[True,True,30,6,70,101,29])
        if mode!='on':
            assert record['identicalWeb'] and record['unchanged']==101
            equal(record['web'],orig['web']);equal(record['launcher'],orig['launcher'])
    equal(on['source'],off['source']);equal(rev['source'],orig['source']);equal(rev['files'],854)
    assert not on['identicalWeb'] and on['files']==855
    equal([k for k in on if on[k]!=measured.get(k)],['source','patch'])
    integration=read('integration')
    equal(integration,dict(calls=150,completed=148,exceptionsRestored=2,partialViews=69,forcedOriginal=13,
                           staticDraws=65,staticDisposals=1,sourceDisposals=0))
    tests=read('guards')
    equal(tests['guards'],dict(rejects=26,partial=20,exceptionRestored=True,disposed=True))
    assert tests['lift']['poses']==41 and tests['lift']['matches']
    x=tests['s43']
    assert x['movingRows']==192 and x['steps']==131 and x['same'] and x['pins']==1
    equal(sorted(x['stages']),['dock','lock','move','unlock'])
    text=delta.read_text()
    equal(text.count('batch.setMatrixAt('),1)
    assert 'DynamicDrawUsage' not in text and 'needsUpdate=' not in text and 'p0-draw129' not in text
    assert 'VITE_WS_PRIVATE_P0_STATIC132' in text
    additions=[x[1:] for x in text.splitlines() if x.startswith('+')and not x.startswith('+++')]
    assert not any(re.search(r'(?:world|phys)\.(?:step|create|remove)|setNextKinematic|setTranslation\(',x) for x in additions)
    for path in allowed[:3]:
        block=text.split('+++ b/'+path+'\n')[1].split('\n--- ',1)[0]
        assert not any(x.startswith('-') for x in block.splitlines())
        extra=' '.join(x[1:] for x in block.splitlines() if x.startswith('+'))
        assert 'VITE_WS_PRIVATE_P0_STATIC132' in extra and 'userData.wsStatic132' in extra
    return on
def env(d,on):
    meta=d['environment']
    equal(meta['launcher'],on['launcher']);equal(meta['web'],on['web']);equal(meta['screen'],[956,474])
    equal(meta['settings'],[2,True,True,9.1,0,True,False])
    equal([meta[k]for k in ('gpu','DPR','MSAA','depth','guarded','errors')],['SwiftShader',1,4,24,True,0])
    def t(k):return datetime.datetime.strptime(meta[k],'%H:%M:%S')
    equal(meta['runSeconds'],int((t('endUTC')-t('startUTC')).total_seconds()))
    assert all(re.fullmatch(r'[a-f0-9]{64}',x) for x in d['source'].values())
def stream(d):
    first,last=d['first'],d['last']
    for q in [first,last]:
        equal(q['batches'],79);equal(q['rows'],1311);equal(q['placed'],1311);equal(q['identity'],1311)
        equal(q['writeBytes'],2*1311*64);equal(q['subBytes'],0);equal(q['sub'],0)
        assert 0<q['alloc']<=79 and q['allocBytes']<=64*1311
    n=first['serial'];size=first['allocBytes']
    for serial,placed,write,alloc,sub in d['perFrame']:
        n+=1;equal(serial,n);equal([placed,write,sub],[0,0,0]);assert alloc>=0 and alloc%64==0;size+=alloc
    equal(n,last['serial']);equal(size,last['allocBytes'])
def timed(d,on,gl=False):
    env(d,on);ss=d['samples'];span=d['intervals']
    equal(len(ss),18);equal(d['warm'],'complete')
    equal(d['inventory'],dict(tagged=dict(tower=338,yard=224,rail=786),totals=dict(tower=334,yard=208,rail=769),bins=dict(tower=29,yard=13,rail=37)))
    assert d['maxPitchError']<1e-12 and d['maxYawError']<1e-12
    equal(d['environment']['inputs'],dict(down=1,move=14,up=1,key=0,release=0))
    schedule='BAABAB'if gl else'ABBABA'
    equal(''.join(x['arm']for x in ss),schedule*2+schedule[::-1].translate(str.maketrans('AB','BA')))
    equal([x['offset']for x in ss],[0]*6+list(range(49,295,49))+list(range(294,48,-49)))
    equal([x[0]for x in span],list(range(ss[0]['serial'],ss[-1]['serial']+1)))
    assert all(n==m and 0<=m<=6 and t>0 for _,t,n,m in span)
    equal(sum(x[2]for x in span[:-1]),ss[-1]['ownerSteps']-ss[0]['ownerSteps'])
    for s in ss:
        equal(s['nextRaf'],span[s['serial']-span[0][0]][1]);equal(s['draw'],s['mainDraw']+s['mirrorDraw']+1)
        assert 0<s['renderCpu']<=s['callbackCpu'] and s['steps']<=6
        for stem,key in [('Sort','sortCpu'),('Pre','preCpu'),('Post','postSortCpu')]:
            equal(s[key],round(s['mirror'+stem]+s['main'+stem],3))
        for k in ('mirrorGroups','mainGroups'):
            assert s[k][0]>=4*s[k][1]>=0
            if s['arm']=='A':equal(s[k],[0,0])
    summary=aggregate(ss,span)
    if gl:
        stream(d)
        equal([d['first'][k] for k in ('serial','alloc','allocBytes')],[7,21,18048])
        equal([d['last'][k] for k in ('serial','alloc','allocBytes')],[50,61,69824])
        equal([row for row in d['perFrame'] if row[3]],[[31,0,0,19840,0],[35,0,0,31936,0]])
        per_frame={row[0]:row[3] for row in d['perFrame']}
        count=d['first']['alloc']
        for s in ss:
            g=s['gl']
            equal(g['draw'],s['draw']);equal(g['tri'],s['tri'])
            equal(g['uniformBytes'],36*g['uniformMatrix3fv']+64*g['uniformMatrix4fv'])
            equal([g['static'][k]for k in ('writeBytes','subBytes','placed','identity','sub','batches','rows')],[0]*7)
            equal(g['static']['allocBytes'],per_frame[s['serial']])
            assert 0<=g['static']['allocBytes']<=g['newBytes']
            assert 0<=g['static']['alloc']<=g['bufferData']
            count+=g['static']['alloc']
            if s['phase']=='still':
                equal([g['bufferData'],g['newBytes'],g['bufferSubData'],g['updatedBytes']],[0,0,6,35280])
        equal(count,d['last']['alloc'])
        for phase in ('still','turn'):
            for arm in ('A','B'):
                data=[s['gl']for s in ss if s['phase']==phase and s['arm']==arm]
                summary[phase][arm]['gl']={k:[len(data),statistics.median(s[k]for s in data),max(s[k]for s in data)]for k in data[0]if k!='static'}
    equal(summary,d['summary'])
    print('instrumented'if gl else'primary',summary['continuous'],[summary['turn'][k]['renderCpu'] for k in 'AB'])
def pixels(d,on):
    env(d,on);stream(d)
    equal(d['environment']['inputs'],dict(down=1,move=3,up=1,key=1,release=1))
    equal([x['label']for x in d['rows']],['spawn','yaw','east','walk'])
    assert 1<d['rows'][-1]['motionM']<1.25
    eyes=['mirror','main','shadow','grade']
    sizes=[768*480,956*474,1536**2,956*474]
    combined={k:[0,0]for k in eyes};packed=0
    expected=[[4849,4327],[4917,4395],[5513,4223],[4825,4303]]
    totals={k:[0,0]for k in eyes}
    first=d['first'];cum={first['serial']:first['allocBytes']}
    for serial,_,_,allocation,_ in d['perFrame']:cum[serial]=cum[serial-1]+allocation
    for pos,row in enumerate(d['rows']):
        equal(cum[row['serial']],row['buffers']['allocBytes'])
        equal([row['sides'][i]['calls']for i in range(2)],expected[pos])
        for name in eyes:
            for i in [0,1]:totals[name][i]+=row['sides'][i][name]['calls']
            equal(row['drift'][name]['pixels'],int((pos==0 and name=='mirror')or(pos==3 and name in ('main','grade'))))
        fixed={'tower':[145,108],'rail':[993,385]} if pos==2 else {'tower':[364,182],'yard':[324,245]}
        for eye in ('mirror','main'):
            groups=row['sides'][1][eye]['audit']['groups']
            equal({k:v[:2] for k,v in groups.items()if k!='other'},fixed)
            equal(groups['other'][0],groups['other'][1])
        sides=row['sides'];equal(''.join(a['path']for a in sides),'ABA')
        a,b,c=sides;equal(a['calls'],c['calls']);equal(a['tri'],c['tri']);equal(a['tri'],b['tri'])
        for i,s in enumerate(sides):
            equal(s['calls'],sum(s[k]['calls']for k in eyes));equal(s['tri'],sum(s[k]['tri']for k in eyes))
            equal([s['shadow']['calls'],s['shadow']['tri'],s['grade']['calls'],s['grade']['tri']],[178,675594,1,2])
            equal([s[k]['water']for k in eyes],[0,1,0,0])
            for k,v in s['glTotals'].items():equal(v,sum(s[eye].get(k,0)for eye in eyes))
            for eye,n in zip(eyes,sizes):
                q=s[eye];equal(q['pixels'],n);equal(q['calls'],sum(q['gl']));equal(q['tri'],a[eye]['tri'])
                equal(q.get('uniformBytes',0),36*q['uniformMatrix3fv']+64*q['uniformMatrix4fv'])
                if eye!='shadow':
                    equal(q['static']['writeBytes'],0);equal(q['static']['subBytes'],0)
                if i!=1 or eye in ('shadow','grade'):equal(q['proxy'],0)
                if i and eye in ('mirror','main'):
                    x=q['audit'];packed+=x['packed'];equal(x['components'],x['packed']*16)
                    equal(x['crossings'],0);equal(x['packed'],q.get('stats',{}).get('packed',0))
                    equal(q['proxy'],q.get('stats',{}).get('batches',0))
                    equal(a[eye]['calls']-q['calls'],x['packed']-q['proxy'])
                    equal([sum(v[j]for v in x['groups'].values()) for j in range(4)],[a[eye]['calls'],q['calls'],a[eye]['tri'],q['tri']])
                    assert all(v[2]==v[3] for v in x['groups'].values())
        for k in eyes:
            for pair,u in row['diff'][k].items():
                equal(sides[int(pair[1])][k]['hash']==sides[int(pair[3])][k]['hash'],u['count']==0)
                assert u['max']<=1 and u['over1']==0 and not u['alpha']
            u=row['diff'][k]['A0B1']
            combined[k][0]+=u['count'];combined[k][1]=max(combined[k][1],u['max'])
    equal(combined,d['summary']['changed']);equal(packed,3036)
    equal(totals,dict(mirror=[9448,8020],main=[9940,8512],shadow=[712,712],grade=[4,4]))
    equal([row for row in d['perFrame'] if row[3]],[[19,0,0,43008,0]])
    equal(combined,dict(mirror=[5,1],main=[1,1],shadow=[0,0],grade=[1,1]))
    for k,field,expected in [('calls','calls',[20104,17248,20104]),('tri','triangles',[23715510]*3)]:
        equal([sum(x['sides'][i][k]for x in d['rows'])for i in range(3)],expected)
        equal(d['summary'][field],expected)
    print('pixel audit',d['summary'])
def compare_turns():
    # Compare at the same input. Keep the GL-instrumented run separate.
    a,b=read('timing'),read('uploads')
    report=(here/'UPLOADS.zh-CN.md').read_text()
    for off in range(49,295,49):
        def pair(d):
            x,y=sorted((s for s in d['samples'] if s['offset']==off),key=lambda s:s['arm'])
            equal((x['arm'],y['arm']),('A','B'))
            assert x['direction']!=y['direction']
            return x,y
        x,y=pair(a);u,v=pair(b)
        equal(x['direction'],v['direction'])
        saved=0
        for label in ('mirrorGroups','mainGroups'):
            equal(y[label],v[label])
            saved+=y[label][0]-y[label][1]
        cpu=y['renderCpu']-x['renderCpu']
        hooked=v['renderCpu']-u['renderCpu']
        traffic=v['gl']['uniformBytes']-u['gl']['uniformBytes']
        line=f'| {off*.005:.3f} | {saved:,} | {cpu:+.3f} | {hooked:+.3f} | {traffic:+,} |'
        equal(report.count(line),1)
        if off==294:equal(saved,read('pixels')['rows'][2]['sides'][0]['calls']-read('pixels')['rows'][2]['sides'][1]['calls'])
    print('Verified paired directions, per-view static counts and separate CPU deltas at 6 angles.')
if __name__=='__main__':
    on=build();timed(read('timing'),on);pixels(read('pixels'),on)
    timed(read('uploads'),on,True);compare_turns()
    print('Verified recorded measurements. HOLD. No hardware performance claim.')
