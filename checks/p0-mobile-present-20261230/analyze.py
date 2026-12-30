"""Verify receipts and reconstruct distributions. CPU and wall durations are microseconds."""
from pathlib import Path
import csv,json,sys,statistics,math
assert __debug__
here=Path(__file__).resolve().parent
def load(file):return json.loads((here/file).read_bytes())
def rows(file):
 with (here/file).open() as f:
  return [{k:(v if k in ('run','name','phase','parent','stage','type')else None if v=='' else int(v)) for k,v in r.items()}for r in csv.DictReader(f)]
def total(items,key):return sum(x[key]for x in items)
def dist(items):
 items=sorted(items)
 n=len(items)
 return [n,sum(items),statistics.median(items),items[math.ceil(.95*n)-1],items[-1]]
def stats(items,cols):
 return {k:dist(x[k]for x in items) for k in cols.split()}
def groups(rows,key):
 return {k:[r for r in rows if r[key]==k]for k in dict.fromkeys(r[key]for r in rows)}
old='root physDraw restore hero railDraw railUI zone'.split()
ui='skill railUI navHUD actionsHUD'.split()
names='enter fixed region root physDraw view restore hero skill trace railDraw railUI effects zone scene navHUD actionsHUD rendering stats'.split()
def check():
 release=load('release.json')
 assert release['manifest']=='9c8b28240bb5d6fd607b879f7bce1aa63c57dcf2f8ad8165c42999d607e255ff'and release['files']==101
 assert release['package']=='6a990be8405edff03d64217997953863407b9178d3220b8c54fb6941e0e1f723'
 ref=load('prior.json')
 assert ref['surface']['B']['presentCPU'][2]==102839
 assert all(v['presentQ']==ref['surface']['A1']['presentQ']for v in ref['surface'].values())
 runs=load('runs.json')
 assert list(runs)==['T1','T2','W']
 assert len({v['stateHash']for v in runs.values()})==1
 frames=groups(rows('frames.csv'),'run')
 segments=groups(rows('segments.csv'),'run')
 more=groups(rows('detail.csv'),'run')
 assert set(frames)==set(segments)==set(runs)and set(more)=={'T2','W'}
 out={'status':'HOLD / NO RUNTIME CHANGE','deviceFPS':None,'distribution':'count, sum, median, nearest-rank P95, max (microseconds unless a count)',
  'oldAtStep54':{n:[v['presentCPU'][2],v['presentWall'][2],v['gc'][2]]for n,v in ref['surface'].items()},'native':{}}
 shared=None
 for n,a in runs.items():
  fs=frames[n];ss=segments[n];parts=more.get(n,[])
  assert len(fs)==24 and len(ss)==24*len(names)and len(parts)==(0 if n=='T1'else 480)
  assert a['quality']==2 and a['adaptive']==a['defaultAdaptive']==False and a['missed']==0
  assert a['initial']['steps']==0 and a['marks']==runs['T1']['marks']
  assert a['marks'][0]['position']==ref['marks'][0]['p']and a['marks'][-1]['position']==ref['marks'][1]['p']
  assert a['marks'][1]['steps']==54 and a['marks'][1]['anim']=='idle'
  assert [m['anim']for m in a['marks'][-2:]]==['run','idle'] and a['dist']>3.4
  assert abs(a['control']-a['threadUs'])/a['threadUs']<.002
  same=[tuple(f[k]for k in 'phase frame steps simQ displayQ indexes planDelta plans active total registered bodies quality health ground queries guards full'.split())for f in fs]
  if shared is None:shared=same
  assert shared==same
  byF=groups(ss,'frame');extra=groups(parts,'frame')
  last=a['initial']
  for i,f in enumerate(fs,1):
   assert f['frame']==i and f['steps']==i*6 and f['guards']==1+f['steps']
   assert f['health']==100 and f['ground']==1 and f['quality']==2
   assert f['total']==7784 and f['active']==106 and f['bodies']==627
   assert f['phase']==('warm'if i<=6 else 'still'if i<=13 else 'walk'if i<=21 else 'release')
   assert f['deltaQ']==f['simQ']+f['displayQ']==f['queries']-last['queries']
   assert f['simQ']==ref['simQ'][i-1]and f['indexes']==ref['indexes'][i-1]==f['full']-last['full']
   assert f['planDelta']==f['plans']-last['plans']
   last=f
   seg=byF[i]
   assert [s['name']for s in seg]==names
   assert all(s['phase']==f['phase']and min(s['cpu'],s['wall'],s['gc'])>=0 for s in seg)
   for label,items in [('all',names),('previous',old),('afterStep',names[2:]),('ui',ui)]:
    for key in ('cpu','wall','queries'):
     if key=='queries'and n!='W':continue
     assert sum(s[key]for s in seg if s['name']in items)==f[label+'_'+key]
   if n=='W':
    assert f['all_queries']==f['deltaQ']and f['afterStep_queries']==f['displayQ']
    if i>6:assert f['previous_queries']==ref['surface']['A1']['presentQ'][i-7]
   if parts:
    parents=groups(extra[i],'parent')
    assert set(parents)=={'scene','railUI','navHUD'}
    for p,sub in parents.items():
     for key in ('cpu','wall'):
      assert abs(total(sub,key)-seg[names.index(p)][key])<=len(sub)/2+.5
  reg=fs[6:];sel=[s for s in ss if s['frame']>6];sub=[s for s in parts if s['frame']>6]
  assert all(r['registered']==19636 for r in reg)
  work={k:total(reg,k)for k in ('simQ','displayQ','indexes','planDelta')}
  assert work==out.setdefault('work',work)
  obj=dict(regular=stats(reg,'all_cpu all_wall previous_cpu previous_wall afterStep_cpu afterStep_wall ui_cpu'),
    elapsedSimSeconds=108/60,simPerMeasuredCallbackSecond=round(1.8e6/total(reg,'all_wall'),6),
    allSimSeconds=144/60,simPerRouteSecond=round(2.4e6/a['wallUs'],6),
    group9={k:f for k,f in fs[8].items()if k in ('all_cpu','all_wall','previous_cpu','previous_wall','afterStep_cpu','afterStep_wall')},
    group17Scene={k:byF[17][14][k]for k in ('cpu','wall','gc')})
  if n!='W':
   obj['segments']={k:stats(t,'cpu wall')for k,t in groups(sel,'name').items()}
   obj['special9']={x['name']:[x['cpu'],x['wall']]for x in byF[9]if x['name']in old}
  if n=='W':
   obj['queryBreakdown']={k:total(v,'queries')for k,v in groups(sel,'name').items()if total(v,'queries')}
   assert total(reg,'monitoredWrites')==sum(x['total']for x in rows('writes.csv'))
  if sub:
   obj['group17Meadow']={k:v for k,v in next(t for t in extra[17]if t['name']=='z').items()if k in ('cpu','wall','gc')}
  if n=='T2':
   obj['detail']={k:stats(v,'cpu wall')for k,v in groups(sub,'name').items()}
   control=sum(s['cpu']for s in sub if s['name']in ('others','selected'))
   obj['panelCpuSharePct']=round(100*control/total(reg,'all_cpu'),4)
  out['native'][n]=obj
 out['writes']={k:[total(v,'total'),total(v,'same')]for k,v in groups(rows('writes.csv'),'stage').items()}
 browser=load('web.json')
 assert browser['runnerExit']==browser['errors']==browser['misses']==0 and browser['reason']=='done'
 ws=[json.loads(l)for l in (here/'web.ndjson').read_text().splitlines()]
 assert len(ws)==browser['recorded']==21
 for i,w in enumerate(ws):
  assert w['frame']==i+1 and w['step']==12+6*i
  if i:assert abs(w['ts']-ws[i-1]['ts']-w['delta'])<=1
  assert w['quality']==2 and not w['adaptive']and w['width']==844 and w['height']==390 and w['draws']>0 and w['triangles']>0
  assert w['vehicles']==5 and w['lifts']==2 and w['health']==100 and w['pins']==[True,True]and w['active']==106
  assert not(w['fallback']or w['busy'])and w['total']==7784 and w['registered']==19636 and w['ground']
  assert w['prior']==sum(w['cuts'][k]for k in old)
  assert w['observed']==(11<=w['frame']<=14)
  w['railUI']=w['cuts']['railUI']
  w['panels']=w['other']['selected']+w['other']['others']
  w['miniMap']=w['other']['miniMap']
  w['script']=sum(w['cuts'].values())
  w['rendering']=w['cuts']['rendering']
  w['fixed']=w['cuts']['fixed']
  w['meadow']=w['other']['z']
 ref54=runs['T1']['marks'][1];w54=ws[7]
 assert w54['step']==ref54['steps']and w54['position']==ref54['position']and w54['anim']==ref54['anim']
 assert w54['plans']==ref54['plans']and w54['indexes']==ref54['full']
 assert ws[-1]['keys']==[[15,1],[19,0]]and ws[15]['held']and not ws[-1]['held']
 assert ws[15]['anim']=='start'and ws[16]['anim']=='run'and ws[19]['anim']=='brake'
 assert ws[14]['position'][2]-ws[-1]['position'][2]>1.5
 dom=[r['dom']for r in ws if r['observed']]
 assert all(k==dom[0]for k in dom)
 attr=[v for d in dom for k,v in d.items()if k!='children']
 wall=ws[-1]['ts']-ws[0]['ts']
 seconds=(ws[-1]['step']-ws[0]['step'])/60
 cols='prior railUI panels miniMap fixed rendering script meadow'
 out['web']=dict(first10=stats(ws[:10],cols),all=stats(ws,cols),obs4=stats(ws[10:14],'railUI panels'),
  latency=dist(w['delta']for w in ws[1:]),tsDeltaUs=wall,simulatedSeconds=seconds,simPerWallSecond=round(seconds*1e6/wall,6),
  motionM=round(ws[14]['position'][2]-ws[-1]['position'][2],6),sameAttributes=sum(r[1]for r in attr),attributes=sum(r[0]for r in attr),
  childRecords=sum(r['children']for r in dom),at54={k:w54[k]for k in ['frame','step','prior','draws','triangles','railUI','panels','miniMap']},
  step54PriorBreakdown={k:w54['cuts'][k]for k in old})
 return json.dumps(out,indent=1)+'\n'
if __name__=='__main__':
 result=check()
 if len(sys.argv)>1:
  assert sys.argv[1:]==['--check'] and (here/'summary.json').read_text()==result
  print('Verified 3 x 144 native solver steps, 1,368 timing rows, 960 nested rows, 21 Web callbacks and the aligned reference. HOLD.')
 else:sys.stdout.write(result)
