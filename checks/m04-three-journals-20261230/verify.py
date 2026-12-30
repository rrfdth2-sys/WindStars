"""Verify the public evidence offline, without a game tree or web client."""
import json,hashlib,sys
from pathlib import Path
if not __debug__:raise RuntimeError("assertions required")
D=Path(__file__).resolve().parent
raw=lambda f:(D/f).read_bytes()
sha=lambda f:hashlib.sha256(raw(f)).hexdigest()
doc=lambda f:json.loads(raw(f))
assert sha('journals.patch')=='4afb206555ff192539e406b44df3dee19e3807a0c8db4194d4d1deec2ab14cce'
assert sha('compose.json')=='9b7506cffd4787ff1067a0ef8039332855a346bf65f490c8fdaa13f2afa4a68d'
assert sha('checked.json')=='99164fbc40d24132fb8b2d8274b987148ecca377e628f02f126c9123f6055f9c'
assert sha('native.json')=='d888344be8459da04792c012551a97c2adc8a69dbfc8f5fc4a98236cf9638fe6'
assert sha('comparison.json')=='2fb8b89b2513292f61c75dd6b0dbc5b8d284b116ae2c9b876af64e1b3babd70c'
assert sha('roundtrip.json')=='df361f9a61b1cefe726732553da3375b39f9efe385018ec24c7ae9f9f860bc19'
m,c,n,r,b=[doc(k+'.json') for k in ['compose','checked','native','comparison','roundtrip']]
assert m['patch']==c['patch']==sha('journals.patch')
prefix='src/preview/m04-tour/'
new={prefix+site+ext for site in ['roost','windward','cascade'] for ext in ['.ts','-art.ts','-forge.json']}
common={prefix+'tea.ts','src/preview/m04-d/ridge.ts','tools/m04-69.mjs'}
assert set(b['changedExisting'])==common and set(m['outputs'])==common|new
delta=raw('journals.patch').decode()
sections=delta.split('diff --git a/')[1:]
assert len(sections)==12 and {s.split(' b/')[0] for s in sections}==common|new
for section in sections:
 key=section.split(' b/')[0]
 assert section.startswith(key+' b/'+key+'\n')
 if key in new:
  assert 'new file mode 100644\n--- /dev/null\n' in section
  contents=''.join(s[1:] for s in section.splitlines(True)[5:] if s.startswith('+'))
  assert hashlib.sha256(contents.encode()).hexdigest()==m['outputs'][key]
  assert '\n+'+contents.splitlines()[0] in section
for word in ('bower','蓝蝶','逐蜜','requestanimationframe','new t.pointlight','localstorage','sessionstorage','game.warp','game.p.set'):
 assert word not in delta.lower()
assert set(m['sameAsFour'])==new-{prefix+'windward.ts'}|{'src/preview/m04-d/ridge.ts'}
assert all(q[k] for q in (c,m)for k in ['reverseExact','reapplyExact','duplicateRejected'])
assert b['steps'][0]==b['steps'][2] and b['stockUntouched'] and b['duplicateDryRunExit']!=0
assert b['directApplyExit']==b['directReverseExit']==0 and '873' in b['disallowedFourSite']
for i,k in enumerate(['stock','candidate']):
 assert c[k]['files']==m['fileCounts'][i] and c[k]['tree']==m[k] and m[k] in b['steps'][i]
 assert c[k]['tsc']==0 and c[k]['pins']==m['pins'][i]
assert m['pins']==[87,96] and m['fileCounts']==[861,870] and c['originalByteIdentical']==858
assert c['stockLauncher'].startswith('OK 101 ') and c['staticOnly']['reverseSame'] and set(c['staticOnly']['sources'])==new
for key in ['main','transformed','compiled','hooks','scenery','licence','land','flora']:
 assert c['stock'][key]==c['candidate'][key]
assert n['final'] and not n.get('failure') and not n['legs'] and not n['unavailable']
assert n['treeDigest']==c['candidate']['tree']==r['candidate'] and n['mounted']==c['candidate']['transformed']
assert n['beforeTour']==n['afterTour']==[627,19511]
assert n['storage']==dict(usesFreshAdapter=True,suppressedSaves=0,extra=[hashlib.sha256(b'windstars.u01-g-copy-v2.wayfinding.1').hexdigest()])
assert len(n['trace'])==n['bus']['steps']==223 and sum(n['bus']['gate'].values())==223
assert all(n['bus'][k]==0 for k in ['cross','underAbove','aboveUnder'])
assert all(not t[6] and t[9:] == ['11',''] for t in n['trace'])
assert all(e['ground'] and e['buffers']==[True,True] and e['railClear'] and not any(e[k]for k in ('fallback','rider','carrier','block','swim'))for e in n['events'])
contracts=n['unit']['contracts']
assert [u['name']for u in contracts if u['offered'] and u['selectedAndEnded']]==['home','meadow','pass','mines','up','dye','down','return']
assert [u['name']for u in contracts if not u['offered']]==['up','down','dye']
assert len(n['menus'])==28 and len(n['events'])==23
tags={'m04Roost':'roost','m04Cascade':'fork','m04Windward':'windward'}
for menu in n['menus']:
 options=set(menu['tabs'])
 assert len(options & set(tags))<=1 and 'm04Bower' not in options
 for t in options&set(tags):assert menu['part']==tags[t]
assert set(n['menus'][0]['tabs'])=={'m04Tour','m04Quay'}
answers=[a for a in n['actions']if a['action']=='select']
trips=[a for a in n['actions']if a['action']=='travel']
assert [t['prior']for t in trips]==['tea','cascade','roost','windward','']
assert [t['layer']for t in trips]==['L-2','L0','L+1','L0','L-1'] and all(not t['owner'] for t in trips)
assert {a['owner'] for a in answers}=={'tea','meadow','mines','pass','return','cascade','roost','windward','lake','prism',''}
points={e['id']:e for e in n['events']}
for t in tags:
 k=t[3:].lower()
 expected=[k,'',k,k] if k=='cascade' else [k,'',k]
 assert [a['owner'] for a in answers if a['tag']==t]==expected
 if k=='cascade':assert [a['owner'] for a in answers if a['part']=='fork']==[k,'',k,'return',k]
 assert points['guide-'+k]['activeTour'] and points['guide-'+k]['owner']==k and not points['clear-'+k]['activeTour']
 assert points['guide-'+k]['hint']==r['identicalArrivalAndGuide']['guide-'+k]['hint']
assert not n['events'][-1]['activeTour'] and not n['actions'][-1]['open']
assert n['shellRoots']==1 and len(n['assets'])==3 and len(n['resources'])==7
assert set(n['lod'])=={'roost','windward'} and sum(map(len,n['lod'].values()))==18 and len(n['gates'])==14
for k,pair in [('roost',[(4,10720),(1,632)]),('windward',[(1,3544),(1,187)])]:
 cells=[(o['batches'],o['triangles'])for o in n['lod'][k]]
 assert [cells[0],cells[2]]==pair and cells[4:6]==[(0,0)]*2
g={o['id']:o['mesh']for o in n['gates']}
assert g['shelf']==g['young']==[2,3996] and g['fork']==[1,304]
assert all(g[k]==[0,0]for k in ['surface','wrong-mode','prism','behind-wall','gallery','river'])
assert sum(row['bytes']for row in n['resources']+n['assets'])==sum(r['meshAttributesOrInstanceBytes'].values())==1955200
assert r['staticLink']['currentExtraBytes']==c['incrementBytes']==27844 and r['staticLink']['saving']==9077
assert r['previousWebOnly']['bower']['status']=='HOLD'
assert [r['previousWebOnly'][k]['last']for k in ['owl','cascade','windward']]==[281,446,335]
checks=[s.split('  ')for s in raw('SHA256SUMS').decode().splitlines()]
assert sorted(k for h,k in checks)==sorted(f.name for f in D.iterdir()if f.is_file()and f.name!='SHA256SUMS')
for h,k in checks:assert sha(k)==h,k
print("PASS three-site candidate. One reversible patch, 28 menu samples, 8 separate menu contracts, 32 LOD probes. Web rerun and handset NOT RUN.")
