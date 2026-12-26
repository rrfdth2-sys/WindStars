"""Validate public evidence without starting an engine or touching an installed game."""
import hashlib, json, os, sys
from pathlib import Path
from datetime import datetime
sys.dont_write_bytecode=True
import timing,geometry,sensitivity
assert __debug__ and len(sys.argv)==1,'python3 -B audit.py'
p=Path(__file__).resolve().parent
read=lambda name:json.loads((p/name).read_bytes())
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
base='f9ce431b961a466cb44cfa655973a391966fcc55'
def build():
    a,b=read('off.json'),read('on.json')
    inv,stage=read('inventory.json'),read('stage.json')
    assert a['baseCommit']==b['baseCommit']==inv['base']==base
    assert a['patch']==b['patch']==sha(p/'static-on-69.patch')=='48a75cc34f7e17f0d19788524d98e1856b6d349c9bd5e1c419e85c690821687b'
    assert a['restoredSHA']==a['buildSource']==b['restoredSHA'] and b['strictSHA']==b['buildSource']==a['strictSHA']
    assert a['manifest']['sha256']==stage['base']=='809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a'
    assert b['manifest']['sha256']==stage['build']=='ba6c4e6a1a4d994852d76faacaa1f4b32c944d1bada472ce795e64340bfb315c'
    assert a['completeRollback'] and a['sameWebBytesByName']==100 and not a['on74'] and b['on74'] and stage['verified']
    assert inv['identicalSources']==847 and inv['identicalFixedAndCSS']==71 and len(inv['normalizedScriptChanges'])==2
    assert inv['A']['unrelatedDescriptorDigest']==inv['B']['unrelatedDescriptorDigest']
    for arm,m in zip('AB',[a,b]):
        d=inv[arm]
        assert m['sourceCount']==849 and m['on67'] and m['forwardAndInverse'] and m['unchangedInputs'] and m['sameFixed']==70
        assert m['manifest']['files']==100 and m['flags']==34+int(arm=='B')
        assert d['total']==d['nonForge']+7784==21792-2840*int(arm=='B')
        assert d['forge']==7784 and d['active']==106 and d['bodies']==1414 and d['returnTri']==79908
        for k in ['categories','shapes','byCaller']:assert d['nonForge']==sum(row[-1] for row in d[k])
        assert d['nativeReturn']==dict(d['categories'])['return']==6439-2840*int(arm=='B')
def station():
    basefile=Path(os.environ.get('CHECKS69',p.parent/'69-r8'))/'station.json'
    assert sha(basefile)=='379ac549417a09135e58078197d4fb3cfe4ccb0033af940f51917599fefda38d'
    a,b=json.loads(basefile.read_bytes()),read('station74.json')
    expected='arrived opened aisle inside-refused window seated seated-guard stood doorway plate plate-refused safe retracted'.split()
    for arm,d in zip('AB',(a,b)):
        m=read('entry-'+arm+'1.json')
        assert all(d[k]==m[k] for k in ['launcher','web','entry','version','browser'])
        x=d['start']
        assert x['quality']==0 and x['legacy']==d['protectedKeys']==8 and all(x[k] for k in 'copy offline ground receiver platform visible canCall unselected'.split())
        assert d['fresh'] and d['syntheticPlatformFrom']=='65-ride' and not d['errors']
        assert d['arrive']['brake']=='brake' and d['arrive']['zone']=='platform' and d['arrive']['ready'] and d['arrive']['speed']==0
        assert d['arrive']['first']=='calling' and d['arrive']['peak']>0 and d['arrive']['active']==106
        c=d['checks'];t=d['timing'];assert t['trusted'] and t['clickTrusted'] and t['enabledAt']>0 and t['nextActive']==106
        assert c['allPinned'] and c['fullFallbacks']==c['bodyDelta']==0 and c['rebinds']==c['blocked']==2 and c['colliderDelta']==15
        rows=d['rows'];assert [v['label'] for v in rows]==expected
        assert all(v['active']==106 and not v['fallback'] and v['ground'] and v['bodies']==1414 and v['phase']=='docked' for v in rows)
        assert rows[0]['parts']==rows[-1]['parts']==21793-2840*int(arm=='B')
        assert rows[1]['parts']==rows[0]['parts']+15 and all(v['door'] and v['fixed'] for v in rows[1:-1])
        assert not rows[-1]['door'] and rows[-1]['refusals']==rows[-1]['rebinds']==2
        assert rows[3]['blocked']==1 and rows[10]['blocked']==2 and not rows[6]['queue']
        assert rows[2]['cabin'] and rows[7]['cabin'] and rows[9]['deck'] and not rows[9]['cabin']
        assert all((v['seat']=='seated')==(not v['capsule'])==(i in (5,6)) for i,v in enumerate(rows))
        assert [v['target'] for v in d['moves']]==['aisle','window','doorway','plate','safe']
        assert all(v['ground'] and v['residualMm']<135 and v['displacementMm']>150 for v in d['moves'])
        seq=[dict(zip(d['columns'],v,strict=True)) for v in d['frames']]
        assert len(seq)==c['frames'] and sum(v['solves'] for v in seq)==c['steps']==c['solves']
        assert sum(int(v['door']) for v in seq)==c['openFrames'] and c['active']==[106]
        for i,v in enumerate(seq):
            assert v['active']==106 and v['pinned'] and v['solves']==v['steps'] and v['draw'] and v['tri'] and not v['mineEpoch']
            if i:assert v['frame']==seq[i-1]['frame']+1 and v['step']==seq[i-1]['step']+v['steps']
    assert [v['parts']-u['parts'] for v,u in zip(a['rows'],b['rows'],strict=True)]==[2840]*len(expected)
    assert a['moves']==b['moves']
    assert b['checks']['frames']==99 and b['checks']['solves']==594 and b['arrive']['steps']==690
    for x,y in zip(a['rows'],b['rows'],strict=True):
        assert {k for k in x if x[k]!=y[k]}<={'parts','frame','step','tree','draw','tri'}
    return b['checks']['solves']
def replay():
    build()
    assert geometry.check()==read('field.json')
    order=[line.split() for line in (p/'order.txt').read_text().splitlines()]
    assert [v[0] for v in order]==[v['id'] for v in read('native.json')]
    times=[datetime.strptime(v[1],'%H:%M:%S') for v in order]
    assert all(y>x for x,y in zip(times,times[1:]))
    n=timing.native();w=timing.web()
    assert n==read('native-summary.json') and w==read('web-summary.json')
    assert w['steps']==480 and w['overlapSteps']==[90,204,20] and not any(w['alignedDifferences'].values()) and not any(w['inputDifferences'].values())
    for key in timing.order:
        d=read('entry-'+key+'.json')
        assert d['closed'] and d['terrain'] and not d['queue'] and not d['warm']
        assert d['rows'][8]['metres']==0 and d['rows'][9]['metres']>1
        assert all(v['scan']==1392 and v['reused']==7092 for v in d['rows'])
    sens=sensitivity.check()
    assert sens==read('sensitivity.json')
    assert all(b>a for a,b in sens['summary']['Q']['sim_us']['p95ByExclusion'])
    q=n['all']['Q'];walk=n['all']['walk'];flight=n['all']['flight']
    assert q['B']['cpu'][2]<q['A']['cpu'][2] and q['B']['sim'][2]>q['A']['sim'][2]
    assert walk['B']['sim6'][0]>walk['A']['sim6'][0] and flight['B']['cpu'][2]>flight['A']['cpu'][2]
    assert w['first']['B']['simPerStepFrameMean'][2]>w['first']['A']['simPerStepFrameMean'][2]
    return n['measured']
def manifest():
    listed={}
    for line in (p/'SHA256SUMS').read_text().splitlines():
        digest,name=line.split('  ',1)
        assert name not in listed and '..' not in name and not name.startswith('/')
        listed[name]=digest
    files={str(f.relative_to(p)):sha(f) for f in p.rglob('*') if f.is_file() and f.name!='SHA256SUMS' and '__pycache__' not in f.parts}
    assert listed==files
    return len(files)
if __name__=='__main__':
    print('Evidence verified. Files',manifest(),'timed steps',replay(),'station solves',station())
    print('Performance HOLD. Keep R8-69.')
