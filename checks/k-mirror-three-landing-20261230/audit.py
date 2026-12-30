"""Offline audit. Optional private arguments: fresh CPU result folder and M02 evidence.
Rebuilds the two archives and compact summaries only with --collect.
"""
from pathlib import Path
import sys,json,lzma,re
from collections import Counter
from compose import sha,read,edits,added,m02,m04,base
assert __debug__
out=Path(__file__).resolve().parent
get=lambda n:read(out/(n+'.json'))
def save(k,obj):
 (out/(k+'.json')).write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
c=get('composition')
joint='b781b2a6ecd3a2f1db5b09544203d6b61aa6696642e02d270b4b4b7bb7c545d7'
assert c['hashes']==dict(stock=base,landing=m02,journals=m04,joint=joint)
refs={Path(x['path']).name:x for x in get('inputs')}
assert len(refs)==13
assert refs['landing.patch']['ref']==c['landingCommit'] and refs['journals.patch']['ref']==c['journalsCommit'] and refs['applied.json']['ref']==c['stockCommit']
def source(name,raw):
 assert sha(raw)==refs[name]['sha256'],name
 return json.loads(raw)
patch=(out/'joint.patch').read_bytes()
head=b'diff --git a/src/perf-travel.ts b/src/perf-travel.ts\n'
assert sha(patch)==c['jointPatch']=='c65cc1ea494de239843e120786968a0e6a8fd3f6a764ecea0d0d3447129f1494'
assert len(patch)==c['bytes']==49112 and patch.startswith(head)
split=patch.index(b'diff --git ',len(head))
assert sha(patch[len(head):split])==refs['landing.patch']['sha256']==c['landingPatch']
assert sha(patch[split:])==refs['journals.patch']['sha256']==c['journalsPatch']
paths=re.findall(r'^diff --git a/(\S+) b/\1$',patch.decode(),re.M)
assert len(paths)==13 and set(paths)==set(c['changed'])==added|edits and c['overlap']==[]
assert {k for k in paths if not c['changed'][k]['before']}==added
assert c['sourcePins']==[87,96] and c['preserved']==857
assert c['jointWeb']==c['android']=='NOT RUN' and c['addedTrackM']==0
states='landing joint joint journals stock journals joint landing stock joint journals joint landing joint stock joint'.split()
assert [x['tree']for x in c['history']]==states
for n,x in enumerate(c['history']):
 assert x['check']==int(n==2) and x['applied']==(n!=2)
 assert (x['pins'],x['files'])==((96,870) if x['tree'] in ('journals','joint') else (87,861))
t=get('types')
assert t['tree']==joint and t['ts']=='5.9.3' and not t['status'] and not t['emit'] and t['sourceInputs']==438
for k in paths:
 if k.endswith(('.ts','.json')):assert t['checked'][k]==c['changed'][k]['after']
digests={'passage':'4e2a1b256b98989f04a9ee0d0eeff1627eb5e083fbf78eaa0a756f2506519f96',
 'boundary':'bfaf359b3731a17570a31ab210c56468fd038ad4b2f1fb49189197502e44b82d'}
collect=len(sys.argv)==4 and sys.argv[1]=='--collect'
assert len(sys.argv)==1 or collect
if collect:
 run,eq=map(Path,sys.argv[2:])
 def prior(name):return source(name+'.json',(eq/(name+'.json')).read_bytes())
 opt={v['name']:v for v in prior('land-optional')['rows']}
 st={v['id']:v for v in prior('landing-station')['events'] if 'id'in v}
 mat=prior('landing-matrix')
 counts=Counter(x['spot']['layer'] for x in mat['results'][:44])
 save('reference',dict(crystal=opt['crystal-blank'],wrong=opt['wrong-deck'],low=st['platform'],
    seated=st['rejected-seated'],landmarksByLayer=counts,blockCases=mat['checks']))
 for k,h in digests.items():
  raw=(run/'cpu'/(k+'.json')).read_bytes()
  assert sha(raw)==h
  (out/(k+'.json.xz')).write_bytes(lzma.compress(raw))
 (out/'adapter.json').write_bytes((run/'adapter.json').read_bytes())
a=get('adapter')
assert a['completed'] and not a['cpuExit'] and a['flags']==57 and a['sourceTree']==joint
assert a['transform']['pins']==96 and all(refs[k]['sha256']==x for k,x in a['baseline'].items())
assert a['m04ComparedKeys']==31 and a['m04DifferingKeys']==['phase','treeDigest']
raw={k:lzma.decompress((out/(k+'.json.xz')).read_bytes()) for k in digests}
assert {k:sha(v) for k,v in raw.items()}==digests
p,b=map(json.loads,raw.values())
assert p['phase']=='joint' and p['treeDigest']==b['joint']==joint and p['final'] and b['finished']
assert p['bodySha']==b['menuBody'] and p['mounted']==a['transform']['transformed']
undo=raw['passage'].replace(b'"joint"',b'"candidate"',1).replace(joint.encode(),m04.encode(),1)
assert source('native.json',undo)==p|{'phase':'candidate','treeDigest':m04}
assert p['beforeTour']==p['afterTour']==[627,19511]
assert p['bus']['steps']==223 and not any(p['bus'][k]for k in ('cross','underAbove','aboveUnder'))
assert p['storage']['usesFreshAdapter'] and not p['storage']['suppressedSaves'] and b['keysBefore']==b['keysAfter']
contracts=p['unit']['contracts']
assert [v['offered']for v in contracts]==[True]*8+[False]*3 and all(v['offered']==v['selectedAndEnded'] for v in contracts)
rev={x['id']:x for x in p['events']}
assert len(p['events'])==23 and len(p['menus'])==28 and not p['legs']
for tag in ('cascade','roost','windward'):
 assert rev['guide-'+tag]['owner']==tag and rev['guide-'+tag]['hint'] and not rev['clear-'+tag]['owner']
assert all(x['buffers']==[True,True] and not x['fallback'] for x in p['events'])
assert all(x[-2:] == ['11','']for x in p['trace'])
by={x['id']:x for x in b['events']}
assert len(by)==13 and by['after-prism']['p']==rev['clear-prism']['p'] and by['after-prism']['n']==rev['clear-prism']['steps']==238
steps=[x[0]for x in p['trace']]+[x['n']for x in b['trace']]
trips=[x['step']for x in p['actions']if x['action']=='travel']+[x['n']for x in b['events']if x.get('accepted')]
assert p['before']['steps']==10 and trips==[44,87,127,167,203,239,272,409]
assert len(p['trace'])==223 and len(b['trace'])==200 and sorted(steps+trips)==list(range(11,442))
for x in b['events']+b['trace']:
 assert x['solver']==[x['n'],x['n'],0] and x['health']==100 and not x['swim'] and not x['calling']
 assert x['guard']==[7784,5,2,0] and x['closed']==[True]*6 and x['buffers']==[True]*2
 assert x['car']==b['initial'][2][:3]
r=get('reference')
layers={x['layer']:len(x['ids']) for x in b['map']}
assert r['landmarksByLayer']==layers and len(set(z for x in b['map']for z in x['ids']))==44
assert all(not x['disabled']for x in b['map']) and b['checks']==r['blockCases'] and len(b['checks'])==8
assert all(x['blocked']==(x['rider']or x['carrier']or not x['railClear']) for x in b['checks'])
for k in ['wrong-layer','seated-cascade']:
 v=by[k]
 assert not v['accepted'] and v['dn']==0 and v['p']==v['from']
assert by['wrong-layer']['notice']==r['wrong']['note'] and not r['wrong']['ok']
assert by['wrong-layer']['p']==by['crystal-stable']['p']==r['crystal']['foot']
assert by['low-stable']['p']==by['dismounted']['p']==r['low']['p'] and by['dismounted']['board']
s=by['seated-cascade']
assert s['mounted'] and s['exit'] and not s['cap'] and s['p']==r['seated']['p'] and s['notice']==r['seated']['note']
assert s['car']==r['seated']['car']==r['low']['car'] and s['station']==r['low']['station']
assert by['free-cascade-stable']['p']==rev['arrive-fork']['p']==by['guide-cleared']['p']
assert b['afterSeatGuide']['leg']=='cascade' and b['afterSeatGuide']['hint']==rev['guide-cascade']['hint']
assert set(b['panelsAfterSeat'])=={'m04Cascade','m04Tour'} and not by['guide-cleared']['guide']
for k in ['crystal','low','free-cascade']:
 x=by[k];y=by[k+'-stable']
 assert x['accepted'] and x['dn']==1 and y['n']==x['n']+32
 assert y['layer']==x['layerRequested'] and y['standing'] and y['dry'] and y['ground'] and y['cap']
 assert all(z['ground'] and z['cap'] and not z['air']for z in b['trace']if y['n']-16<z['n']<=y['n'])
assert by['dismounted']['cap'] and by['dismounted']['ground'] and not by['dismounted']['busy']
result=dict(scope='One fresh CPU session with DOM substitutes and production map, guide and rail callbacks. No browser, Android, driving, collection or player saves.',
 source=joint,patch=c['jointPatch'],rawSha256=digests,normalizedPassage=sha(undo),
 steps=dict(warmup=10,tourSamples=223,additionalSamples=200,acceptedMapSteps=trips,end=441),
 scene=p['bus'],contracts=[x['word'] for x in contracts if x['offered']],hiddenCases=3,
 originalMenuOwners=[x['owner'] for x in p['events'] if x['id'].startswith('legacy-')],
 arrivals=[{k:v[k]for k in ('id','layer','steps','p','ground')}for v in p['events']if v['id'].startswith('arrive-')],
 layers=layers,phases={x['phase']:x['n'] for x,y in zip(b['trace'][1:],b['trace'])if x['phase']!=y['phase']},
 ungroundedFollowupSteps=[x['n'] for x in b['trace'] if not x['ground']],
 checks=[{k:x[k]for k in ('id','n','p','layer','phase','ground','cap','board','exit','accepted','dn','notice','dry','standing')if k in x}for x in b['events']],
 afterSeatGuide=b['afterSeatGuide'],station=s['station'],car=s['car'],postSeatPanels=b['panelsAfterSeat'],web='HOLD / NOT RUN',android='HOLD / NOT RUN')
if collect:save('summary',result)
assert get('summary')==result
print('OK | 13 diff paths | 16 patch checks | 438 TS inputs | 223 + 200 observations | 44 choices | 8 + 3 menu cases | stable / refused / seated / dismounted / revisit | Web and Android HOLD')
