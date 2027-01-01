"""No game, private inputs or browser required when this check and its evidence ancestors are present."""
from pathlib import Path
import hashlib,json,gzip,base64,sys,subprocess
if not __debug__:raise RuntimeError('assertions required')
base=Path(__file__).resolve().parent
load=lambda f:json.loads((base/f).read_bytes())
sha=lambda b:hashlib.sha256(b).hexdigest()
# For isolated inspection, pass the prior raw evidence directory as described in REPLAY.zh-CN.md.
argv=sys.argv[1:]
assert len(argv)<=1
subprocess.run([sys.executable,'-B',base/'startup.py',*argv],check=True)
raw=(Path(argv[0])/'old-web.gz.b64') if argv else base.parent/'p0-876-drybank-board-web-20270101'/'chromium.gz.b64'
original=json.loads(gzip.decompress(base64.decodebytes(raw.read_bytes())))
rows=original['run/web.jsonl']
events=list(map(json.loads,rows.splitlines()))
frames=[e for e in events if e['kind']=='frame' and e['level'].startswith('L-1')]
clicks=[x['step'] for x in events if x['kind']=='input' and x['trusted']and x['type']=='click' and x['key']=='waySigns']
assert clicks==[278,345]
stock=load('stock.json');p=load('candidate.json');x=load('typecheck.json');q=load('controls.json')
assert p['default']=='OFF' and not p['entryPatched'] and p['filesChanged']==1
assert p['target']=='src/main.ts' and p['before']==p['reversed']==stock['staged'][p['target']][1]
assert q['candidate']==p['after']!=p['before']
assert q['original']==stock['staged']['assets/index-xSwoJ4VJ.js'][1]
assert p['stockSource']==stock['source']==x['original']==x['reversed']!=x['after']
assert x['gitApplied'] and x['gitReversed'] and x['tscNoEmit']==0 and x['temporaryDirectoryRetired']
assert x['sourceItems']==876==stock['sourceCount'] and stock['webCount']==101
patch=(base/'directions.patch').read_bytes()
assert sha(patch)==p['patch'] and len(patch)==p['bytes']==536
assert patch.count(b'@@ -')==1 and b'Camera' not in patch and b'Raycaster'not in patch
rock=q['realCave']
assert rock['walls']==[['network/rock',16806],['network/geology',32046]]and rock['records']==6
assert rock['panels']==5 and rock['rays']==268 and rock['absent']==['mine-room']
assert rock['matchedFivePanelDigests'] and rock['beforeAndAfterContentStable']
r=q['sourceRoute']
assert r['previous']==sha(rows.encode())
assert r['monitoredApis']==12 and r['extraRaysOrPhysicsCalls']==0
assert len(frames)==len(r['rows'])==r['samples']==r['matchStockWeb']==49
d={}
for f,c in zip(frames,r['rows']):
    step=f['step']
    assert step==c['step'] and step not in d and c['A']==f['route']
    assert c['signs']==(not (clicks[0]<step<=clicks[1]))
    assert c['side']<0 and c['near']==(c['signs']and c['distance']<10)
    assert c['marker']==int(c['signs']and c['distance']<19)
    assert (not c['A'])==c['near'] and c['B'].startswith('✧ ')and len(c['B'])>2
    if c['A']:assert c['A']==c['B']
    d[step]=c
assert d[164]['distance']>10>d[170]['distance'] and d[218]['side']==-3.1889
assert d[218]['B']==d[278]['B']==d[279]['A']==d[345]['A']==d[346]['B']
assert sum(c['A']!=c['B']for c in d.values())==r['recovered']==20 and r['unchanged']==29
assert r['reads']=={'A':dict(hint=29,local=49,update=49),'B':dict(hint=49,local=0,update=49)}
tests={v['name']:v for v in q['checks']}
assert len(tests)==21
assert all((v['A']!=v['B'])==v['changed'] for v in tests.values())
assert all(not v['A']and v['B']and v['near']for v in tests.values()if v['changed'])
for k in ['sign switch off','other layer','exactly 10 metres','surface route','surface complete','tracked route overrides',
          'yard hint overrides','water overrides','surface swimming overrides','synthetic near but no cell hint']:
    assert not tests[k]['changed']
assert tests['tracked route overrides']['B']=='QA-tracked'and tests['yard hint overrides']['B']=='QA-yard'
assert tests['synthetic high, still inside cell']['changed']
assert tests['synthetic near but no cell hint']['B']==''
assert len(q['allSigns'])==5 and all(v['A']=='' and v['B']==v['off'] and not v['exactLine'] for v in q['allSigns'])
vis=q['study'];states=vis['states']
assert len(states)==12 and all(s['candidateKept']for s in states)
assert states[0]['result']==states[-1]['result']=='projectable only'
assert sum(s['result']=='clipped'for s in states)==2 and vis['centreInsideForClippedCase']
assert vis['occlusionControls']==dict(testRaysPerCondition=5,rockHits=0,rockAndBlockerHits=5)
assert sum(s['evaluated'] for s in vis['centreOnly'])==79 and not any(s['hit']for s in vis['centreOnly'])
assert load('startup.json')['web']['execution']!=q['original']
entries={}
for l in (base/'SHA256SUMS').read_text().splitlines():
    h,k=l.split('  ',1)
    assert k==Path(k).name and k not in entries and h==sha((base/k).read_bytes()),k
    entries[k]=h
assert set(entries)=={p.name for p in base.iterdir() if p.is_file() and p.name!='SHA256SUMS'}
print('Stock route 49/49. Preserved 29, recovered 20. Boundaries 21. View probes 12. Candidate browser NOT RUN. Production HOLD/OFF.')
