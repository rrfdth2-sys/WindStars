"""Verify the sanitized record alone. No network, game assets, Node, or profiles."""
from pathlib import Path
import json,math,hashlib,statistics
from identity import BASE,MANIFEST,SOURCE,BOOT,RUNTIME
assert __debug__
root=Path(__file__).resolve().parent
def get(s):return json.loads((root/(s+'.json')).read_bytes())
def sha(name):return hashlib.sha256((root/name).read_bytes()).hexdigest()
def checksums():
    rows=[l.split('  ',1) for l in (root/'SHA256SUMS').read_text().splitlines()]
    names={name for _,name in rows}
    assert len(names)==len(rows)and names=={p.name for p in root.iterdir()if p.is_file()and p.name!='SHA256SUMS'}
    assert all(Path(name).name==name and sha(name)==h for h,name in rows)
def ownership():
    a=get('owner')
    assert a['base']==BASE and a['original']==SOURCE and a['web']==MANIFEST and a['sourceFiles']==857
    assert a['roots']==44 and a['leaves']==6495 and a['sourceLeaves']==6439
    assert a['leaves']==a['sourceLeaves']+sum(a['outside'])and a['sets']==a['roots']-9==35
    assert a['eligible']==4026 and a['eligible']+a['capLeaves']==a['sourceLeaves']
    assert a['capsHeld']==22 and a['capOwners']==11 and len(set(a['chosen']))==a['sets']-11==24
    assert a['originalMatches']==4*a['sourceLeaves']==25756
    assert a['eligibleMaterials']==48 and a['materials']==92
    assert [s['input']for s in a['poses']]==[0,-75,115,288]
    assert sum(p['leavesOut']for p in a['poses'])==12078
    assert all(p['verified']==p['targetChecks']and p['leavesOut']<=p['verified']for p in a['poses'])
    print('Stock ownership',a['eligible'],a['capsHeld'],a['originalMatches'])
def build():
    a,b,c=[get(k)for k in ['on','off','reverse']]
    for k in (a,b,c):
        assert k['base']==BASE and k['baseRoot']==SOURCE and k['patch']==sha('candidate.patch')
        assert set(k['edits'])=={'src/world/p0-four-main.ts','src/world/p0-terrain59.ts','tools/m04-69.mjs'}
        assert k['types']and k['storage']==30 and k['reject']==6 and k['reachable']==29
        assert k['runtime']==RUNTIME and k['webFiles']==101 and k['assets']==70
        assert k['versions']==a['versions']
        assert k['pins']==(83 if k==c else 85)and k['flags']==(41 if k==a else 40)
        assert k['verify']=='OK 101 '+k['web']
        if k!=a:assert k['identicalWeb']and k['unchanged']==101 and k['web']==MANIFEST and k['launcher']==BOOT
    assert a['source']==b['source']!=SOURCE and a['files']==b['files']==858
    assert c['source']==SOURCE and c['files']==857 and a['web']!=MANIFEST
    tr=get('transform');d=tr['data']
    assert tr['insertedLines']==1 and tr['removedOnlyPermission']
    assert d['off']==d['reverse']and d['on']['transformed']!=d['off']['transformed']
    assert d['on']['source']==d['off']['source']and d['on']['normalized']==d['off']['normalized']
    assert all(d[k]['flagStripped']==get(k)['observed'] for k in ('on','off','reverse'))
    print('Build and reversal',a['unchanged'],b['unchanged'],c['unchanged'])
def check_samples(records,count):
    expected=[k for k in (0,-75,115,288)for j in range(24)]
    assert [r[0]for r in records['rows']]==expected
    for i,row in enumerate(records['rows']):
        assert row[1]==int(i%4 in(1,2)) and len(row)==6 and all(n>=0 for n in row[2:])
    def check(rows,s):
        a,b,w,z=[[r[i]/count/d for r in rows]for i,d in [(2,1),(4,1),(3,1000),(5,1000)]]
        delta=[y-x for x,y in zip(a,b)]
        assert s['pairs']==len(rows)and s['faster']==sum(x<0 for x in delta)
        for name,values in zip(['cpuA','cpuB','wallA','wallB','cpuDelta'],[a,b,w,z,delta]):
            expected=[statistics.median(values),sorted(values)[math.ceil(.95*len(rows))-1],sum(values)]
            assert all(math.isclose(u,v,abs_tol=1e-6)for u,v in zip(s[name],expected))
    check(records['rows'],records['stats']['all'])
    for i,(x,s)in enumerate(records['stats']['byView']):
        assert x==[0,-75,115,288][i];check([r for r in records['rows']if r[0]==x],s)
    s=records['stats']['all']
    print('Paired block medians, P95, faster pairs',s['cpuA'][:2],s['cpuB'][:2],s['faster'])
def trial():
    t=get('native');o=get('owner');v=t['views'];x=t['controls'];s=t['sample']
    assert t['stock']==BASE and not t['actualWeb']and t['realFrames']==0
    patch=(root/'candidate.patch').read_text()
    assert t['moduleHash']in patch and o['signature']in patch
    h=patch.split('+++ b/src/world/p0-four-main.ts\n',1)[1].split('diff --git ',1)[0]
    blob=''.join(l[1:]for l in h.splitlines(True)if l.startswith('+'))
    assert hashlib.sha256(blob.encode()).hexdigest()==t['moduleHash']
    assert t['sourcePin']=={'total':515,'changedRejected':3}
    assert t['poses']==[[p['input'],p['groupsOut'],p['leavesOut'],p['submitted']]for p in o['poses']]
    assert t['cache']['boxes']==24 and t['cache']['perViewLeafRechecks']==0
    assert t['cache']['observerRegistrations']==24*3+4026*2+48
    assert v['tests']==v['rootScopes']*4026==595848 and v['missed']==0
    assert v['rootScopes']==v['fromStock']+v['additional']==148 and v['mirrorUnchanged']==4
    assert len(x['bypass'])==25 and len(x['mutations'])==19 and len(x['coverage'])==6
    assert x['directBypass']==dict(eventReceived=False,visibleBySphere=True,rootMasked=True)
    print('Known failing control: direct write outside audited owner can be hidden. HOLD')
    assert s['repetitions']==5 and s['rounds']==24
    for name in ['project','combined']:
        if name=='project':
            zeros=[sum(r[i]==0 for r in t[name]['rows'])for i in [2,4]]
            assert zeros==[50,92]
            print('Short projection blocks below timer resolution, zero counts',zeros,'use longer blocks below')
        else:print('Combined CPU, us per iteration of a five-run block')
        check_samples(t[name],s['repetitions'])
    m=t['matrix']
    assert m['observations']==[[k,4026,14763,4026,14763,0,0]for k in [0,-75,115,288]]
    assert m['composed']==m['multiplied']==2*m['same']==8052
    for k in ['times24','times35']:
        assert len(m[k])==24 and m['block']==5
        values=[v[0]/5 for v in m[k]]
        print('Matrix',k,statistics.median(values),sorted(values)[22])
def resolution():
    t=get('native');r=get('resolution')
    assert r['moduleHash']==t['moduleHash']and r['threeProject']==t['threeProject']
    rows=r['rows'];assert [v[0]for v in rows]==[k for k in [0,-75,115,288]for j in range(8)]
    for j,(x,rev,n,m,u,s,v,t)in enumerate(rows):
        assert rev==int(j%4 in(1,2))and min(u,s,v,t)>=0
        assert [n,m]==([320,320]if x==288 else[128,4096])
    for x in [0,-75,115,288]:
        z=[v for v in rows if v[0]==x]
        a=[v[4]/v[2]for v in z];b=[v[6]/v[3]for v in z]
        print('Longer blocks',x,statistics.median(a),statistics.median(b),sum(b[i]<a[i]for i in range(8)))
def preflight():
    s=get('slot');assert s['lock']=='busy'and not s['queued']and s['launches']==0
    print('Shared slot busy, Web and GPU NOT RUN')
if __name__=='__main__':
    checksums();ownership();build();trial();resolution();preflight()
