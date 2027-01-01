"""Offline receipt check only. No browser, native scene, archive or player data required."""
import hashlib,json
from pathlib import Path
if not __debug__:raise RuntimeError('run with assertions')
p=Path(__file__).resolve().parent
prev=p.parent/'p0-876-drybank-land-20270101'
load=lambda n,d=p:json.loads((d/(n+'.json')).read_bytes())
hashfile=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
src=load('source',prev)
guard=load('guard',prev)['guard']
stock,delta,check,contract,lease,bundle,back=[load(x) for x in ['input','delta','integrity','contract','lease','private-bundle','readback']]
assert src['target']=='src/land.ts' and not src['enabledByDefault'] and not src['deliveryWritten']
assert (prev/'terrain.patch').stat().st_size==src['patchBytes']==2064
assert hashfile(prev/'terrain.patch')==src['patch']=='3f3b740afd9561caf2b0cf2cc936ef905a7c6d7c8bc945aa7804fae831afc5a3'
assert src['archive']==stock['stockZip']=='45ecc5a4fc16d823e3a4f71c67a9f10356fd06cd56e97d6656484553a489b7ef'
assert src['web']==stock['web']['sha256']==delta['manifest']
assert stock['web']['files']==101 and stock['runtime']['files']==17
assert stock['runtime']['sha256']=='a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99'
assert stock['verified']==check['before']==check['after']==back['originalVerifiedBeforeAndAfter']=='OK 101 '+src['web']
assert delta['undo'] and delta['unit']=='byte' and delta['deltaBytes']==4901
assert delta['offset']+delta['before']+delta['tail']==delta['originalBytes']==1253446
assert delta['offset']+delta['after']+delta['tail']==delta['candidateBytes']==1254226
assert guard['stock']==guard['undo']==delta['original']==check['base']['served']==back['observedCLI']['base']
assert guard['candidate']==delta['candidate']==check['terrain']['served']==back['observedCLI']['terrain']
assert delta['candidate']!=delta['original'] and delta['originalSpan']!=delta['newSpan']
assert check['changed']==[delta['target']] and check['equalFiles']==100 and len(check['rejects'])==10 and check['offVariants']==7
for mode,name in [('stock','base'),('terrain','terrain')]:
    item=check[name]
    assert item['mode']==mode and item['verifiedFiles']==101 and item['servedEntries']==1
    assert item['launcher']==stock['play']==lease['launcher']
    assert item['manifest']==src['web'] and item['original']==guard['stock']
assert contract['offlineOnly'] and contract['actualPlay']=='NOT RUN' and contract['originalDefault'] and contract['pinnedDelta']
assert len(contract['cliRejections'])==8 and len(contract['invalidMetrics'])==11
assert contract['arithmeticFixturesOnly'] and contract['nullOnMissing'] and contract['blockedAppAndWeb']
assert lease['attempts']==1 and not lease['exclusive'] and not lease['ran'] and not lease['released'] and lease['code']==73
assert lease['status']=='NOT RUN / shared renderer occupied'
assert lease['driver']==hashfile(p/'game.mjs') and lease['integrity']==hashfile(p/'integrity.json')
assert lease['availableMiB']>=6144 and lease['scratchMiB']>=500 and lease['tmpMiB']>=900
assert bundle['size']==back['size']==12439 and bundle['sha256']==back['sha256']
assert bundle['name']==back['file'] and back['stageFresh'] and back['membersChecked']==len(bundle['files'])==10
assert back['differentLocalResponses']==1 and not back['newBrowser']
assert bundle['cliChecksBoth'] and not bundle['runtimeTreeIncluded']
assert bundle['webGL']==back['deviceJSON']==back['windowsCmd']==bundle['windowsCmd']=='NOT RUN'
assert bundle['files']['Terrain.delta.json']==delta['delta']
assert hashfile(p/'meter.mjs')==contract['observer']==bundle['files']['meter.mjs']
assert hashfile(p/'terrain.mjs')==bundle['files']['terrain.mjs']
assert not (p/'Terrain.delta.json').exists() and not list(p.glob('*.zip'))
print('Offline QA integrity PASS. Nonblocking lock unavailable. WebGL and device NOT RUN. Production HOLD / OFF.')
