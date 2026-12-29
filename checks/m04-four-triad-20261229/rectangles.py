"""Compare known rectangles, never claim a new browser observation. Arguments are read-only
upstream evidence from 3f21849 and 8b673fd plus the separate private ABC output folder.
"""
import json,sys
from pathlib import Path
from assemble import H,put,pin
out,red,rail=map(lambda s:Path(s).resolve(),sys.argv[1:])
def exact(f,h):
 assert pin(f)==h
 return json.loads(f.read_bytes())
focus=exact(red/'focus.json','0ea2cfbac0c315bbb9b9b0ad925ea0945b7c70831a15f5893c8c3dc74659c1ba')
desk=exact(red/'desk.json','f36e6343011668d4ecbc81956638c711c337feb0d7896e580f614309f4df601f')
touch=exact(red/'touch.json','84775de8300a68ad6cc6d412260336b5046312dafa41dfc89086713c272d15e7')
first=exact(rail/'layout.json','80bc9660213447020914511c995f25f802023fda74030054701037632190a992')
final=exact(rail/'yard.json','45eb501c2c2cdbd03798b4294cd57076c397cd3f5d004cfd1744511450f22c51')
comparison=json.loads((out/'comparison.json').read_bytes())
assert comparison['exactABplusC'] and comparison['exactAfterReversingAssetNames']==29
css=next((out/'runner/web/assets').glob('*.css')).read_bytes()
assert H(css)==comparison['combinedCSS']=='cd8d22e1112e04d76d96251841c5d5623cd6d237a3df7e091b1bda49df532f72'
i=css.index(b'#toast:has(>.m04-lake-note)')
j=css.index(b'#route{',i)
assert j-i==747
single=css[:i]+css[j:]
assert H(single)==final['overlay']['diff'][0][1]['sha256']=='2731b0e22456b31d0a19474f7fcd7bd6598bddbaed4e976a30f72e6f43b2bcf8'
# C1 is an observation reference, never an input. Its only difference from C2
# is that the hidden-button guard requires a coach class on the pre-call yard.
s=b'>#m02-unified-yard-controls:not([hidden]),>#m02-rail-controls:not([hidden]) [data-m02=stop-tide]) #ws-full-perf>button[hidden]'
assert single.count(s)==1
assert H(single.replace(s,s.replace(b'controls:',b'controls.m02-coach-panel:',1)))==first['overlay']['diff'][0][1]['sha256']=='532454deabcca83385f762ab1bff98a7c06821ed792eea73f6fbdb154fa869cd'
def area(a,b):
 if not b:return 0
 x,y,w,h=a;u,v,r,t=b
 return round(max(0,min(x+w,u+r)-max(x,u))*max(0,min(y+h,v+t)-max(y,v)),3)
def gap(a,b):return round(a[1]-b[1]-b[3],3)
def centre(a,b):return all(b[k]<=a[k]+a[k+2]/2<=b[k]+b[k+2] for k in (0,1))
notices=[]
for src in (desk,touch,focus):
 assert src['manifest']==comparison['referenceAB'] and not src['errors']
 for key,row in src['notices'].items():
  m=row['notice'];box=m['box'];button=m['button']
  assert m['marker'] and m['pointer']=='none' and m['overflow']==[0,0]
  assert all(not area(box,m[t]) for t in ('button','route','map','stick'))
  assert gap(box,button)>=9
  notices.append(dict(source=src['mode'],point=key,viewport=row['viewport'],button=button,box=box,
                      oldOpacity=m['opacity'],verticalGap=gap(box,button)))
ordinary=focus['states'][-1]['notice']
assert not ordinary['marker'] and centre(ordinary['box'],ordinary['button'])
boundary=dict(reference='focus',text=ordinary['text'],button=ordinary['button'],box=ordinary['box'],oldOpacity=ordinary['opacity'],
              oldTarget=ordinary['target'],overlapPx2=area(ordinary['box'],ordinary['button']),centreCovered=True)
prior=first['layout'][0]
assert prior['label']=='before' and prior['copy']['hidden'] and prior['copy']['hit']
assert prior['copy']['box'][2:]==[76,46]
actions=[]
for version,d in [('C2',final),('C1',first)]:
 for r in d['layout']:
  if version=='C1' and r['label']=='before':continue
  assert r['copy']['hidden'] and r['copy']['display']=='none' and not r['copy']['hit'] and r['copy']['box'][2:]==[0,0]
  run=r['run']['box']
  assert all(r[k]['hit'] for k in ('settings','map','run'))
  assert not area(run,r['map']['box']) and not area(run,r['settings']['box'])
  controls=r['kButtons'] if r['tideVisible'] else r['controls']
  enabled=[k for k,v in controls.items() if not v['hidden'] and not v['disabled']]
  assert enabled and all(controls[k]['hit'] and not area(controls[k]['box'],run) for k in enabled)
  actions.append(dict(reference=version,label=r['label'],viewport=r['viewport'][:2],button=run,enabled=enabled))
frames=[]
for f in first['noticeFrames']:
 text,opacity,box,glyphs=f['toast']
 assert opacity>0 and not area(box,f['run']) and not area(glyphs,f['run'])
 frames.append(dict(phase=f['phase'],text=text,opacity=opacity,button=f['run'],box=box,gap=gap(box,f['run'])))
assert len(frames)==3 and len(actions)==20 and len(notices)==12
summary=dict(scope="Static comparison with existing rectangles. Old opacity zero means geometry only. No combined browser session.",
             candidateWeb=comparison['candidate'],combinedBrowser="NOT RUN",cssOnlyComparison=True,
             referenceSHA=dict(red=desk['manifest'],oldCoach=first['overlay']['isolated'],station=final['overlay']['isolated']),
             lake=notices,minGap=min(q['verticalGap'] for q in notices),plainWalkingBoundary=boundary,
             firstYardHiddenCopy=prior['copy']['box'][2:],finalYardHiddenCopy=final['layout'][0]['copy']['box'][2:],
             transport=actions,enabledInstances=sum(len(q['enabled']) for q in actions),priorCoachNotices=frames)
put(out/'rectangles.json',summary)
print(len(notices),len(actions),summary['enabledInstances'],summary['plainWalkingBoundary'])
