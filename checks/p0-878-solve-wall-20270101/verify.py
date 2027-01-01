"""Cross check the text receipts offline. No private files, packages or device needed."""
from pathlib import Path
import hashlib,json
if not __debug__:raise RuntimeError('enable assertions')
here=Path(__file__).resolve().parent
load=lambda k:json.loads((here/(k+'.json')).read_bytes())
a,b,d,r,p,t=map(load,['identity','audit','clock','router','package','retention'])
src='60324d9f6141d3f3eec49150504e12092735899e57c7536342d22e2b51e68041'
web='4599d12e3a3eeb3afeca38e49fab5e29e6da3d33bab5d6d58dc8f2110919608f'
v=p['readback']
assert a['old']['version']==b['priorVersion']=='D877-W02' and a['oldLoader']==b['launcher']
assert b['aggregateCharOffset']<b['outputCharOffset'] and b['priorOwnerUninstrumentedAtMask']
assert b['preAndPostMaskPreserved'] and b['stockWebRestored']==101
assert a['version']==b['currentVersion']==d['version']==v['version']=='D878-W02S'
assert a['source']==d['source']==v['source']==src and a['files']==878
assert a['raw']==v['player']==web and a['webCount']==v['files']==101 and a['unchanged']==99 and a['unchangedArt']==70
assert a['output']==r['web']==d['web']==v['web'] and a['output']!=a['raw'] and a['old']['raw']!=a['raw']
assert [f['output'] for f in a['entries']]==[b['currentEntry'],b['owner']]
for f in a['entries']:
 assert sum(n for i,n in a['edits'][f['name']])==f['growth'] and f['name'] in b['filesReversed']
assert r['profile']==a['profile']==v['profile']!=a['old']['profile']
assert r['opened']==r['closed']==r['quit']==1 and r['high']==2 and not r['adaptive']
assert r['offline'] and r['isolated'] and r['chromiumSandbox'] and r['downloadBound'] and r['accepted']==101 and r['refused']==6
host=d['realHost'];example=d['syntheticOnly']
assert host['disabledReads']==host['afterStopReads']==0
assert host['order']==['clock','mask','mask','clock','solve','clock','restore','restore']
assert example['expectedP95Ms']==example['syntheticP95Ms']==2 and example['fixed']==594
assert example['clockReads']==2*example['fixed']+example['frames']+2
assert example['newEnumerationTokens']==0 and example['restoredIncludingTwelveOutsideWindow']==example['fixed']+12
assert len(d['events'])==17 and all(d['events'].values())
assert len(d['malformed'])==14 and set(d['malformed'].values())=={'refused'}
assert d['roundTrip'] and d['rejectedOriginAndName'] and not d['overwrite']
assert p['files']['web.delta']==a['delta'] and p['files']['trace.mjs']==a['launcher']
assert d['hardware']==p['device']=='NOT RUN'
assert len(p['refused'])==8 and set(p['refused'].values())=={1}
assert p['bytes']==t['archiveBytes']==21588 and p['sha256']==t['sha256']=='f732b83c884b32514987d0827eb30658468bebb970cf7caed9aa17f770756cca'
assert len(p['files'])==t['membersVerified']==6 and t['originalEqualsReadback'] and t['retainedMetadataVerified']
assert hashlib.sha256(b'\xef\xbb\xbf'+(here/'START.zh-CN.txt').read_text().replace('\n','\r\n').encode()).hexdigest()==p['files']['START.zh-CN.txt']
print("PASS 878 W02S receipts, byte identity, simulated clocks, refusal and archive | hardware NOT RUN")
