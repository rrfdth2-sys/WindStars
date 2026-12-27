"""Check the fresh native traces, the production entry, and independent reversal. No replay."""
from build import *
from closed import closed
import tempfile, csv
def guard(p):
    g=j(p/'guard.json'); rec=j(p/'result.json')
    s=rec['stats'];assert g['samples']==s['ticks']==s['solves']
    assert s['files']==854 and s['flags']==38 and s['legacy']==6
    assert s['guard']==dict(active=g['changes'][-1][1],bufferCount=2,vehicles=5,lifts=2,fallbacks=0)
    assert sum(g['windows'].values())==g['streamCalls'] and sum(g['remoteWindows'].values())==g['remote']
    assert g['minActive']==106 and g['peakActive']<7784 and g['finalCount']==9
    assert all(9<=int(k)<=18 for k in g['windows'])
    for x in ('motion','cabin'):assert g['first'][x]==g['last'][x]
    assert not any(g['last']['motion'].values()) and g['last']['cabin']['members']==1 and not g['last']['cabin']['failure']
    for _,x,z,rx,rz,n,active in g['streams']:
        count=9 if rx==None else 18-max(0,3-abs(x-rx))*max(0,3-abs(z-rz))
        assert n==count and 106<=active<7784
    assert len([x for x in g['streams'] if x[3] is None])==g['release']
    assert all(a[0]<b[0] for a,b in zip(g['changes'],g['changes'][1:]))
    return {k:g[k] for k in ('samples','streamCalls','remote','release','windows','remoteWindows','changes','streams','minActive','peakActive','finalCount')}|dict(
        guard=s['guard'],ticks=s['ticks'],solves=s['solves'],legacy=s['legacy'],saves=s['saves'],source=s['source'],web=s['web'],
        indexes=[g[k]['fullIndexes'] for k in ('first','last')],revoked83=g['last']['motion']['revokes'],failed85=g['last']['cabin']['failure'],
        rawResult=h(p/'result.json'),rawGuard=h(p/'guard.json'))
def native(d,p):
    evidence={}
    for scope,origin in [('control','before'),('full','native'),('brake','brake')]:
        rec=j(p/scope/'result.json');ref=j(d/(origin+'.json'))
        stats=rec['stats']; allowed={'source','web','files','flags'}
        assert ref==rec|{'stats':{k:(ref['stats'][k] if k in allowed else val) for k,val in stats.items()}}
        test=guard(p/scope)
        test.update(reference=h(d/(origin+'.json')),trace=rec['trace'])
        if scope=='control':
            assert h(p/scope/'near.tsv')==rec['trace']==h(d/'before.tsv')
            assert not rec['canBoard'] and not rec['panel'] and not rec['use'] and not rec['callPanel']
            test.update(walk=rec['length'],at=rec['dist'],held=rec['held'],originalOffer=rec['callPanel'])
        else:
            assert h(p/scope/'motion.tsv')==rec['trace'] and h(p/scope/'copy.local.json')==rec['checkpoint']
            rows=list(csv.DictReader((p/scope/'motion.tsv').read_text().splitlines(),delimiter='\t'))
            assert len(rows)==rec['steps']
            for i,row in enumerate(rows,287):
                t,ac,n,call,busy=next(z for z in reversed(test['changes']) if z[0]<=i)
                assert [int(row[k]) for k in ('step','active','chunks','calling')]==[i,ac,n,call] and not busy
            test.update({k:rec[k] for k in ('approach','steps','checkpoint','origin','end','startStep','firstMotion','topSpeed','maxStep','maxShell','maxModel','duplicates','refused','other')})
            test.update(events=[{k:e[k] for k in ('n','name','stock','canCall','canBoard','mounted','canExit','grounded','collider')} for e in rec['events']])
            if scope=='full':
                parts=[(d/('motion-%s.tsv'%i)).read_bytes().splitlines(keepends=True) for i in (1,2,3)]
                assert all(len(part)==612 and part[0]==parts[0][0] for part in parts)
                assert b''.join(parts[0]+parts[1][1:]+parts[2][1:])==(p/scope/'motion.tsv').read_bytes()
                assert h(d/'transfer.tsv')==h(p/scope/'transfer.tsv')==rec['poses']
                test.update(poses=rec['poses'],crossings=rec['crossings'],topAt=rec['topAt'])
            else:
                assert h(d/'brake.tsv')==rec['trace']
                test.update({k:rec[k] for k in ('restartAt','stop','obstacleAt')})
        evidence[scope]=test
    # verify.mjs consumes the four original station tables, each proven byte-identical above.
    proof=subprocess.check_output(['node',d/'verify.mjs',p/'candidate/coach'],env=env(p))
    assert proof==(d/'recomputed.json').read_bytes()
    return dict(statsExceptions=['files','flags','source','web'],drivers=j(p/'drivers.json'),curve=json.loads(proof),**evidence)
def launch_test(base,p):
    original=runtime(base);candidate=runtime(p/'candidate')
    cwd=p/'candidate/runner'
    name=next(k for k in candidate if k.startswith('web/assets/m02-dual-entry-'))
    stale=next(k for k in original if k.startswith('web/assets/m02-dual-entry-'))
    checks=[]
    for kind in ['missing-style','old-entry']:
        with tempfile.TemporaryDirectory(dir=p) as tmp:
            t=Path(tmp)
            for k,v in candidate.items():
                if kind=='old-entry' and k==name:v=original[stale]
                if kind=='missing-style' and k=='web/index.html':
                    m=re.findall(b'    <style>([^<]{435})</style>\n',v)
                    assert len(m)==1 and sha(m[0])==j(p/'candidate/result.json')['uiCSS']
                    v=swap(v,b'    <style>'+m[0]+b'</style>\n',b'')
                put(t/k,v)
            status=subprocess.run(['node',t/'play.mjs','--verify'],env=env(t),capture_output=True)
            assert status.returncode!=0 and '游戏文件不完整' in status.stderr.decode()
            checks.append(kind)
    return checks
def reverse(a,b,p):
    base=b/'private/candidate';old=a/'private/merge/candidate'
    before=j(base/'result.json');c=j(p/'candidate/result.json');r=j(p/'reverse/result.json')
    assert h(p/'lock.patch')==h(root/'lock.patch')==c['lockPatch']
    assert r['exactReverse'] and r['tsc'] and r['sameRuntime']==120 and r['unmodified']==854
    assert r['source']==before['source']==BASE and r['web']==before['web']==WEB and r['rawWeb']==before['rawWeb']
    assert r['current120']==r['baseline120']==c['baseline120']
    assert c['observed']==r['observed']==before['observed']
    assert tree(inventory(old/'coach'))==before['baseSource'] and webhash(inventory(old/'runner/web'))==before['baseWeb']
    assert inventory(base/'coach')==inventory(p/'reverse/coach') and runtime(base)==runtime(p/'reverse')
    rejects=launch_test(base,p)
    for game in (old,base,p/'candidate',p/'reverse'):
        rec=j(game/'result.json')
        assert h(game/'runner/play.mjs')==rec['launcher'] and webhash(inventory(game/'runner/web'))==rec['web']
        assert webhash(inventory(game/'runner/runtime'))==RUNTIME
        assert subprocess.check_output(['node',game/'runner/play.mjs','--verify'],env=env(p)).decode().strip()=='OK 101 '+rec['web']
    return {k:r[k] for k in ('source','web','rawWeb','launcher','verified','sameRuntime','current120','tsc','unmodified','contentDiff','sourceDiff','wrongDirectionsRefused')}|dict(
        rejected=rejects,original103=before['baseSource'],web103=before['baseWeb'],untouched108=True,unchanged103=True,rawResult=h(p/'reverse/result.json'))
def walking(p):
    a=p/'leave-base';b=p/'leave59'
    r,s=[j(x/'result.json') for x in (a,b)]
    first=j(a/'poses.local.json');second=j(b/'poses.local.json')
    assert first==second and len(first)==r['grounded']==s['grounded']==865
    assert h(a/'poses.local.json')==h(b/'poses.local.json')==r['poses']==s['poses']
    assert r['walk']==s['walk'] and r['far']==s['far'] and r['stats']['saves']==s['stats']['saves']==0
    assert (s['press'],s['braking'],s['halt'])==(6,245,284) and s['confirmed']['arm']=='brake'
    assert s['hiddenAtStop']['lastHudTick']==s['confirmed']['vehicleTick']-1
    assert s['confirmed']['vehicleTick']==s['halt']-s['press']
    assert s['confirmed']['s']==s['haltAt'] and not s['confirmed']['v']
    x,y=[j(t/'train.local.json') for t in (a,b)]
    assert len(x)==len(y)==len(first)
    for start,stop in [(299,371),(631,871)]:
        for row in (x,y):assert all(z[-1]==9 for z in row[start-7:stop-6])
    for i,(u,v) in enumerate(zip(x,y),7):
        assert u[0]==v[0]==i and u[1:4]==[3.6,0,0]
        assert u[6]==9
        if i>=s['halt']:assert v[1:4]==[s['haltAt'],0,0] and v[6]==9
        elif i>=s['braking']:assert v[2]<y[i-8][2]
    assert all(x[-1][i]==y[-1][i] for i in [0,2,3,4,6])
    def diff(z,start,end):return z[end-7][5]-z[start-7][5]
    return dict(status='PASS',base=guard(a),candidate=guard(b),**{k:s[k] for k in ['walk','far','grounded','poses','hiddenAtStop','confirmed','haltAt','braking','halt','maxStep','top']},
        baseTrace=h(a/'train.local.json'),candidateTrace=h(b/'train.local.json'),
        baseSteps=r['checkpoints'],candidateSteps=s['checkpoints'],
        outside72=[diff(z,299,371) for z in (x,y)],returned240=[diff(z,631,871) for z in (x,y)])
def idle(p):
    a=p/'idle-base';b=p/'idle-candidate'
    r,s=[j(x/'result.json') for x in (a,b)]
    assert h(a/'path.local.json')==h(b/'path.local.json')==r['trace']==s['trace']
    assert r['stats']['saves']==s['stats']['saves']==0 and r['samples']==s['samples']
    for x,y in zip(r['periods'],s['periods']):
        for k in ('name','from','to','steps','center','drift','active'):assert x[k]==y[k]
        for g in (x,y):
            assert g['indexes']==g['explicit']+g['stepsBuilt'] and g['explicit']>=g['demand']
        assert x['offers']==0
        if y['name']=='outside':assert y['offers']==0
        else:assert y['offers']==y['steps']
    return dict(poses=r['trace'],base=guard(a),candidate=guard(b),baseSteps=r['periods'],candidateSteps=s['periods'])
def export(b,s,hist,u,y,w,f,a,p,out):
    check_refs(b,s,hist,u,y)
    assert h(p/'candidate/result.json')==h(root/'build.json')
    assert j(p/'candidate/result.json')['source']==tree(inventory(p/'candidate/coach'))
    assert h(p/'drivers/touch.mjs')=='9044e4109d16c7f438f1f60aa712122d390cee963868820f97643cbaccaea573'
    d=s/'checks/m02-59-call'
    for name,value in j(p/'drivers.json').items():assert h(p/'drivers'/name)==value
    for image,rec in j(p/'touch/web.json')['images'].items():
        contents=pin(p/'touch'/(image+'.png'),rec['sha256'])
        assert len(contents)==rec['bytes']
    assert j(p/'touch/web.json')['trace']==h(p/'touch/web.tsv')
    audit=dict(native=native(d,p),leave=walking(p),idle=idle(p),closed=closed(b,p),reverse=reverse(a,b,p))
    for k in ('web.json','web.tsv'):put(out/k,(p/'touch'/k).read_bytes())
    save(out/'audit.json',audit)
    silver=j(p/'silver.json')
    for row in silver['samples']:
        if row['coach']:row['coach']={k:row['coach'][k] for k in ('phase','seat','s','v','door','lock','receiver','same')}
    save(out/'silver.json',silver)
    print('PASS',audit['reverse']['sameRuntime'],audit['leave']['returned240'],silver['stepsEach'])
if __name__=='__main__':export(*(Path(s).resolve() for s in sys.argv[1:]))

