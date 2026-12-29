"""Offline cross-check of the evidence set only. Does not launch or rebuild the game."""
import hashlib,json,sys
from pathlib import Path
if not __debug__:raise RuntimeError("Assertions required")
here=Path(__file__).resolve().parent
def sha(path):return hashlib.sha256((here/path).read_bytes()).hexdigest()
def get(name):return json.loads((here/(name+'.json')).read_bytes())
rows=(here/'SHA256SUMS').read_text().splitlines()
assert len(rows)==22 and len({r.split('  ')[1] for r in rows})==len(rows)
for r in rows:
 h,path=r.split('  ')
 assert (here/path).resolve().is_relative_to(here) and sha(path)==h
r,a,c,m,g,u,s,o=map(get,['reversal','audit','comparison','components','contracts','ui-check','rectangles','optional/optional'])
ref=get('upstream')
for key,p in r['inputs'].items():
 assert sha(p['file'])==p['sha256']
 if p['ref']:assert p['ref']==ref['inputs'][key]['ref']
assert sha('contracts.json')==ref['files']['A/contracts.json']['sha256']
assert sha('ui-check.json')==ref['files']['B/ui-check.json']['sha256']
assert a['base']==r['base']==c['base']=='63de75b59f15aaf1cebbc80daa60313360e010ab'
assert r['ordersAndReversals']==[['D','A','AB','ABC','AC','A','D'],['D','A','AC','ABC','AC','C','D'],['D','C','AC','ABC','AB','A','D']]
assert r['exactRestores']==3 and r['states']['D']['sourceSHA256']==a['before']
assert r['states']['ABC']['sourceSHA256']==a['sourceSHA256']
assert r['changedGuardedOriginal']==['src/preview/m04-tour/tea.ts'] and r['staleBeforeBinding']==['src/style.css']
assert r['retainedGuardDigests']==82 and r['retainedGuardPaths']==83 and a['guards']==[83,87]
assert a['files']==[857,860] and a['tsc']==0 and a['fixedAssets']==70 and a['reachable']==29
assert a['effective']==57 and a['storageTests']==30 and a['rejectedBeforeRead']==6
assert len(a['mounts'])==7 and set(a['mounts'].values())=={1}
assert a['candidateWeb']==c['candidate']==s['candidateWeb']=='de588435c3fb7df6c1aba94cc5b4010307407f9082affb439e2bd97371fcbf76'
assert a['verify']==['OK 101 '+a[k] for k in ['baseWeb','candidateWeb']]
assert a['walkStyleCopies']==m['inlineCopies']==1 and a['walkStyleSHA256']==m['inline']
assert c['exactAfterReversingAssetNames']==29 and c['cssSizes']==dict(D=34401,AB=35148,C=34837,ABC=35584)
assert c['combinedCSS']==m['css']==next(iter(a['css'].values()))
assert len(m['events'])==13 and g['count']==u['matchingPriorContracts']==25 and len(u['cases'])==7
assert s['combinedBrowser']=='NOT RUN' and s['minGap']==9 and s['plainWalkingBoundary']['centreCovered']
assert len(s['lake'])==12 and len(s['transport'])==20 and s['enabledInstances']==38 and len(s['priorCoachNotices'])==3
assert s['firstYardHiddenCopy']==[76,46] and s['finalYardHiddenCopy']==[0,0]
assert o['browser']=='NOT RUN' and o['sha256']==sha('optional/idle-gap.css') and o['reverseHTMLExact']
assert o['verify'][0]==o['verify'][2]==a['verify'][1] and o['verify'][1]!=a['verify'][1]
print('Evidence checked. Combined gameplay NOT RUN.',a['candidateWeb'])
