"""Run from the evidence directory. No private game data or network needed."""
from pathlib import Path
import hashlib,json,sys,math,statistics
from identity import BASE,MANIFEST,BOOT,SOURCE,RUNTIME
assert __debug__
here=Path(__file__).resolve().parent
def get(name):return json.loads((here/(name+'.json')).read_bytes())
def sha(file):return hashlib.sha256((here/file).read_bytes()).hexdigest()
def require(ok,key):
    if not ok:raise AssertionError(key)
def checksums():
    lines=[line.split('  ',1)for line in (here/'SHA256SUMS').read_text().splitlines()]
    paths={k for h,k in lines}
    assert len(paths)==len(lines)
    assert all(Path(k).name==k and sha(k)==h for h,k in lines)
    assert paths=={p.name for p in here.iterdir()if p.is_file()and p.name!='SHA256SUMS'}
def check_advance(a):
    v=a['intervals'];assert v
    assert all(x==v[0][0]+j and t>0 and s==n==6 for j,(x,t,s,n)in enumerate(v))
    n=sum(r[2]for r in v);sec=sum(r[1]for r in v)/1000
    assert a['steps']==n and a['wallSec']==round(sec,6)and a['advanceSec']==round(n/60,6)
    assert a['advancePerWallSec']==round(n/60/sec,8)
def env(e,src):
    assert e['web']==src['web'] and e['launcher']==src['launcher'] and e['size']==[478,237]
    assert e['browser']=='158.0.8127.0' and e['gpu']=='SwiftShader'and e['msaa']==4 and e['depth']==24 and e['dpr']==1
    assert e['fresh']and e['offline']and not e['errors']and e['warm']=='complete'
    assert e['settings']==[2,True,True,9.1,0,True,False]and e['buffers']==[True,True]and e['blocked']
    assert e['bodies']==627 and e['colliders']==19636
    w=e['process'];assert w['code']==w['foreignBrowsers']==0 and w['cores']==6
def source():
    z=get('identity');s=get('source')
    assert z['base']==s['base']==BASE and z['web']==s['web']==MANIFEST and z['launcher']==BOOT
    assert z['webFiles']==s['verifiedWebFiles']==101 and z['runtimeFiles']==17 and z['checks']==126
    assert s['files']==857 and s['pins']==83 and s['flags']==40 and s['digest']==z['reportedSource']==SOURCE
    c=get('calibration')
    assert c['checks']==sum(v[2] for v in c['values'])==9930 and not c['different']and not c['newBrowserSessions']
    assert sum(v[3]for v in c['values'])==5958
    gate=sha('candidate.patch')
    a,b,r=map(get,['on','off','reverse'])
    for rec in [a,b,r]:
        assert rec['base']==BASE and rec['baseRoot']==SOURCE and rec['patch']==gate
        assert rec['runtime']==RUNTIME and rec['types']and rec['reachable']==29 and rec['storage']==30
        assert rec['reject']==6 and rec['assets']==70 and rec['webFiles']==101
        assert rec['observed']==a['observed'] and rec['versions']==s['versions']
        assert set(rec['edits'])=={'src/world/p0-four-regions.ts','src/world/p0-terrain59.ts','tools/m04-69.mjs'}
        assert rec['pins']==(83 if rec==r else 85) and rec['flags']==(41 if rec==a else 40)
        if rec!=a:assert rec['web']==MANIFEST and rec['launcher']==BOOT and rec['identicalWeb']and rec['unchanged']==101
    assert r['source']==SOURCE and r['files']==857 and a['source']==b['source']!=SOURCE
    assert a['files']==b['files']==858 and not a['identicalWeb']
    print('Four baseline, opt-in, OFF, reverse and calibration verified')
def census():
    q=get('census');a=get('margins')['region'];g=get('guards');b=get('baseline')
    env(q['environment'],get('identity'));check_advance(q['advance'])
    assert q['advance']['steps']==84 and a['roots']==len(a['sizes'])==44 and sum(a['sizes'])==a['leaves']==6495
    assert g['checked']==139968 and g['negatives']==17 and g['visibleLost']==g['replay']['visibleLost']==0
    assert g['replay']['tests']==184*6495 and g['replay']['poses']==184
    assert g['hash']in(here/'candidate.patch').read_text()
    v=q['viewFields'];s={k:0 for k in v};visits=checks=0;drawn=tri=0;masks=[]
    for i,x in enumerate([0,-75,115,288]):
        p=q['records'][i];m=a['poses'][i]
        assert x==p['x']==m['x']and p['world']==sum(t[0]for t in p['groups'].values())==14764
        assert p['groups']['returnSource']==[6539,6495,0,6495,6539,0,0,0,0,0]
        calls=1;faces=2
        for lane,info in p['lanes'].items():
            totals=[sum(t[j]for t in info['groups'].values())for j in range(len(v))]
            assert totals==info['total']
            for k,n in zip(v,totals):s[k]+=n
            calls+=totals[v.index('calls')];faces+=totals[v.index('tri')]
            data=dict(zip(v,info['groups']['returnSource']))
            if lane=='mainShadow':assert data.get('checks')==0 and data.get('calls')==0
            else:
                count,n,layer,test,shadow,total,retained,pre,raw=m[lane]
                assert n==layer==test and shadow==(n if lane=='main'else 0)
                assert test<=data['culled'] and total==data['checks']and raw==data['visits']-44
                assert retained==data['calls']and pre==data['pre']-data['preCull']
                visits+=layer+shadow;checks+=test
        assert p['draw']==calls and p['tri']==faces
        drawn+=calls;tri+=faces
        for lane in ['main','mirror']:masks.append([x,lane,*m[lane][:2]])
    assert masks==g['replay']['originalMasks']
    assert drawn==18152 and tri==23121550 and visits==57203 and checks==38135
    assert s['visits']==133959 and s['checks']==87567 and s['culled']==69882 and s['cross']==86419 and not s['different']
    assert not b['lost']and len(b['rows'])==11 and not set(r['serial']for r in b['rows'])&set(p['serial']for p in q['records'])
    assert sum(r['wait']for r in b['rows'])==81767121 and sum(r['render'][0]for r in b['rows'])==83844573
    print('Census and phase records verified',drawn,tri,checks,visits)
def trial():
    from compare import summary,paired
    t=get('timing');vis=get('pixels');limit={p['x']:p for p in get('margins')['region']['poses']}
    env(t['environment'],get('on'));check_advance(t['advance'])
    assert t['environment']['input']==dict(down=1,move=21,up=1,key=0,release=0)
    assert t['start']['roots']==44 and t['start']['leaves']==6495 and not t['traceDataLoss']
    r=t['rows'];assert len(r)==16 and [v['x']for v in r]==[0,115,288,-75]*4
    assert ''.join(v['side']for v in r)=='ABBABAABBAABABBA'
    inputs={i:(raf,n) for i,raf,n,_ in t['advance']['intervals']}
    for row in r:
        b=limit[row['x']];on=row['side']=='B';m=b['main'][1];p=b['mirror'][1]
        assert row['checked']==(m+p)*on and row['skipped']==(m+m+p)*on
        assert [sum(v[j]for v in row['passes'].values())for j in range(2)]==[row['calls'],row['tri']]
        lanes=row['views']
        for k in ('matrix','select','project','sort','shadow','gate','restore'):
            assert row[k]==sum(z[k]for z in lanes.values())
        for key,v in lanes.items():
            assert v['stats']['skipped']==v['stats']['checked']==b[key][1]*on
            assert v['stats']['hidden']==b[key][0]*on and v['stats']['tested']==44*on and not v['stats']['fallback']
            assert v['projectWait']+v['shadowWait']<=v['wait']<=row['waitWall']
        assert row['cost']==row['project']+row['shadow']+row['gate']+row['restore']
        assert row['waitWall']<=row['renderWall']<=row['callbackWall'] and row['renderCPU']<=row['callbackCPU']
        assert row['select']>=row['gate'] and row['steps']==6 and row['nextRAF']==round(1000*inputs[row['serial']][0])
    assert t['summary']==summary(r)and t['pairsBminusA']==paired(r)
    t1=t['summary']
    for k in ['project','gate','cost','sort','renderCPU','callbackCPU','nextRAF']:
        print(k,*[[u/1e3 for u in t1[side][k][:2]]for side in 'AB'])
    assert vis['order']==['A','B','A']and [p['x']for p in vis['poses']]==[0,115,288]
    calls=tri=skip=tests=changed=outside=0
    for p in vis['poses']:
        assert p['nodes']==14764 and p['changed']==p['sky']==1 and p['visibility']==1 and p['steps']==6
        assert sum(l['calls']for l in p['passes'].values())==p['calls']
        assert sum(l['tri']for l in p['passes'].values())==p['tri']
        calls+=p['calls'];tri+=p['tri']
        for key in ['main','mirror','shadow','grade']:
            row=p['passes'][key];m=limit[p['x']];d=0 if key=='grade'else m['main'if key=='shadow'else key][1]
            assert row['pixels']==dict(main=478*237,mirror=768*480,shadow=1536*1536,grade=478*237)[key]
            assert row['order']['same']==sum(row['glMethods'])==row['calls']
            roots=0 if key=='grade'else m['main'if key=='shadow'else key][0]
            la,lb,lc=row['layerTests']
            assert la==lc==lb+d+roots
            assert len(row['hash'])==len(row['glMethods'])-1==3 and all(len(h)==64 for h in row['hash'])
            up=row['uploads']
            assert all(len(t)==3 and all(isinstance(i,int)and i>=0 for i in t)for t in up.values())
            for field in ['leaves','frustum','rejected']:
                a,b,c=row[field];expected=d if field=='leaves'or key in ['main','mirror']else 0
                assert a==c==b+expected
            if key in ['main','mirror']:
                s=row['stats'];assert s['hidden']==m[key][0]and s['checked']==s['skipped']==d and s['fallback']==0
                tests+=d
            skip+=d
            for i,j,tag in [(0,1,'A0B1'),(0,2,'A0A2'),(1,2,'B1A2')]:
                x=row['delta'][tag]
                assert bool(x['count'])==bool(x['max'])==(row['hash'][i]!=row['hash'][j])
            changed+=row['delta']['A0B1']['count'];outside+=row['beyondRepeat']['pixels']
    print('Paired calls / triangles per side, skipped leaf visits, sphere tests, changed and beyond repeat',calls,tri,skip,tests,changed,outside)
if __name__=='__main__':
    checksums();source();census();trial()
