"""Q2 uses the package's high-quality settings switch after initial Q1 readiness."""
from verify import check,A,B,equals
a,ak=check('q2-61.json',A,q=2)
b,bk=check('q2-61-r.json',B,q=2)
q,k=check('q1-61-r.json',B)
assert ak==bk=={i:k[i] for i in [1,2,3]}
for d in [a,b]:
    g=d['gl']
    assert g['links']==g['programLogs']==136 and g['shaderLogs']==272
    assert d['summary'][0]['logs']==26 and not d['summary'][1]['logs']
    assert not d['moves'][6][15] and d['moves'][2][15]==18
    assert d['moves'][2][12]>5100 and d['moves'][2][13]>4700000
    print('Q2 ms, ready / issuance / first response from issuance / cold end',
        d['timing']['ready'],d['timing']['inputIssued'],d['clock']['firstResponse'],d['timing']['firstLapNext'])
    print('pre-movement max interval',max(f[6] for f in d['frames'][:d['moves'][0][2]] if f[6] is not None))
assert a['gl']['startupLinkCount']==110 and b['gl']['startupLinkCount']==108
assert a['summary'][0]['links']==26 and b['summary'][0]['links']==0
assert b['gl']['prelinks']==len(b['programs'])==28
assert sum(p[4] for p in b['programs'])==b['gl']['falsePolls']
assert all(p[1]>=2 and p[2]<p[5] and p[3]<p[6]<p[8]-p[9] and p[10] is True for p in b['programs'])
early=[p for p in b['programs'] if p[7]<b['moves'][0][2]]
assert sorted((p[0],p[1]%2,p[11],p[13]) for p in early)==k[7]
assert {p[7] for p in early}=={7} and all(p[8]<b['timing']['inputIssued'] for p in early)
equals(sum(p[9] for p in early),2.4)
assert b['gl']['firstInputReady']==b['clock']['completeBeforeIssued']==28
print('26 during movement plus 2 before the first drag. Q2 keys and timing confirmed.')
