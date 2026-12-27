"""Recheck the build and native assertions without any source tree, browser profile or game asset."""
from pathlib import Path
from hashlib import sha256
import json,subprocess,sys
if not __debug__:raise RuntimeError('assertions required')
here=Path(__file__).resolve().parent
def read(k):return json.loads((here/k).read_bytes())
def digest(k):return sha256((here/k).read_bytes()).hexdigest()
a,b,s=map(read,('reverse.json','build.json','source.json'))
assert a['exactReverse'] and not a['privateGround'] and b['privateGround'] and not b['exactReverse']
assert s['reverse']==s['baseSource']==a['source']==b['baseSource']=='265dac881320994b94d4ee63484d23b1f5891347cb941bd4da7ba024052cb0a8'
assert a['web']==s['baseWeb']==b['reference']=='f9a8542d362e46d64a28b9d1697fc024514d508d6a348353eda0964a1748e525'
assert a['launcher']=='e6b758cef3089c5fb4513f2da797c4c3e6baa25e63c9c31cbb57c75a552dd0a8'
assert s['source']==b['source']=='ad821900819bd171a302fe0b07a2212e85cb8e04ee19531894bfab0506e6a42f'
assert b['web']=='8f4c748acd67bd7522f91d62f39583c7ceb607a872567e5d756787d5d4c99712'
assert s['sourceFiles']==854 and s['unchanged']==849 and s['lockEntries']==73 and s['patchHunks']==11
assert s['overlapWith101vs53']==[] and s['sharedWithSpeed']==['src/cartography/m02-world-ride.ts']
assert s['modified']==s['previousCommon']|{'tools/m04-69.mjs':s['modified']['tools/m04-69.mjs']}
assert {k:y for k,(x,y) in s['modified'].items()}==b['changedSource']
assert s['delta']==a['delta']==b['delta'] and a['unchangedByPath']==101 and not a['contentChanges']
assert all(k.endswith('.js') for k in b['contentChanges'])
assert s['newFlag']=='WS_M02_PRIVATE_DRY_GROUND' and s['upstream']==len(read('upstream.json'))
assert a['model']==b['model']=='cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'
for q in [a,b]:
    obs=q['observed']
    assert q['tsc'] and q['files']==101 and q['static']==70 and q['runtime']==17 and q['status']=='PASS'
    assert q['verified']=='OK 101 '+q['web'] and q['referencesOnly']+q['unchangedByPath']+len(q['contentChanges'])==101
    assert q['flags']==len(obs['flags'])==37+int(q['privateGround'])
    assert q['effective']==len(obs['effective'])==54+int(q['privateGround'])
    assert obs['chunks']==obs['reachable']==29 and obs['mainVisits']==obs['m04Plugins']==1
    assert obs['storageTests']==30 and obs['rejectedBeforeRead']==6
    assert len(obs['mounts'])==7 and all(v==1 for v in obs['mounts'].values())
    assert obs['hooks']['__p0Motion83']==obs['hooks']['__p0Cabin85']==1
    for key in ['M02_UNIFIED_RIDER_SPEED','PRIVATE_P0_MOTION_83','PRIVATE_P0_CABIN_85']:assert obs['effective']['VITE_WS_'+key]=='1'
x,y=[q['observed'] for q in [a,b]]
assert y['flags']==x['flags']|{s['newFlag']:'1'} and y['effective']==x['effective']|{'VITE_'+s['newFlag']:'1'}
assert set(k for k in x if x[k]!=y[k])=={'flags','effective','transformedMain','config'}
assert len(read('gates.json')['lockRefused'])==9 and read('gates.json')['sameSpeedTruthTableExceptFileHash']
assert len(read('predicates.json')['locked'])==14 and len(read('predicates.json')['excluded'])==12
r=json.loads(subprocess.check_output(['node',here/'verify-north.mjs']))
assert r==read('north-clearance.json')
print('PASS 854 / 101 / 38 / 55; reverse 853 / 101 / 37 / 54; north',r['steps'],'steps and',r['walking'],'grounded walking steps')
t,w,l,c=map(read,('touch.json','touch-check.json','silver.json','regression.json'))
assert t['source']==l['source']==b['source'] and t['web']==l['web']==b['web']
assert t['launcher']==b['launcher'] and not t['errors'] and t['assets']==89
assert t['session'][-1]['state']=='closed' and t['session'][-1]['status']==0
assert t['closedLog']['originals']==6 and t['closedLog']['legacyOverwrites']==t['closedLog']['deletions']==0
assert w==json.loads(subprocess.check_output(['node',here/'verify-touch.mjs']))
rejects=subprocess.check_output(['node',here/'negative-touch.mjs'],text=True).splitlines()
assert rejects[0]=='Original ACCEPTED' and len(rejects)==20 and all(x.endswith(' REJECTED') for x in rejects[1:])
rim=json.loads(subprocess.check_output([sys.executable,'-B',here/'rim.py']))
assert rim==read('rim.json') and abs(rim['outMM']-w['out']['profileMinRimGapMM'])<1e-8
assert abs(rim['backMM']-w['ret']['profileMinRimGapMM'])<1e-8 and abs(rim['returnMM']/1000-w['reboardDistance'])<1e-8
assert l['crossCheck']['source101']==s['baseSource'] and l['crossCheck']['web101']==a['web']
assert l['steps']==l['solves']==l['crossCheck']['sameStepsExceptTimeVs101']==l['integrity']['bothBuffers']==5063
assert l['stableRowsDigest']=='8b13c7bef8b12531f4963ee1ddf7cf9d014ea6cead19efc351cd5e63bced948d'
assert l['integrity']['active']==[106,106] and not l['integrity']['full'] and not l['integrity']['guardFallbacks']
assert l['defines']==55 and l['quality']==2 and l['legacyEveryStep']==8 and l['newKeysOnly']==2
assert l['trips']['same'] and l['trips']['lockedTicks']==2194 and l['finalGround'] and l['exitPanelHidden']
assert l['ground']==l['walkingSteps']==l['computed']==1919 and len(l['mutationsRejected'])==11
assert c['typecheck'] and c['valid']==c['deniedWhenLocked']==27 and c['coast'] and c['dwellOnlyTicks']==8
print('PASS touch',w['frames'],w['fixed'],w['touchDown'],'actions. Silver',l['steps'],'steps. Valid targets',c['valid'])
