"""Verify diagnostic evidence only. Nothing here writes to the game."""
import collections,math,statistics,sys
from records import read,write,unpack
from summary import census
from geometry import check_rectangles
LANES=('main','mirror','shadow')
STATIC=('lower-track','lower-sleepers','lower-earthwork')
REVIEW=('shaft-steel',*STATIC,'adit','west-decoration','mine-shell','bore-direct')
TAGS='meadow still right left back walk night high silver-mouth fern-mouth fern-hall ore-shaft ridge-cut ridge-down tide-track tide-return night-pool lake-above lake-below edge-in edge-out follow'.split()
def entries(rows,k):return [o['value'] for o in rows if o['key']==k]
def split(rows,full=True):
 one=lambda k:entries(rows,k)[0]
 meta=one('begin');end=one('end');samples=entries(rows,'frame')
 if full:assert [f['tag'] for f in samples]==TAGS
 assert len(entries(rows,'begin'))==len(entries(rows,'end'))==1
 assert meta['empty'] and meta['offline'] and meta['nodes']==14663 and meta['boot']==6 and 'SwiftShader' in meta['gpu']
 assert end['fresh'] and end['web']==100 and not end['errors'] and end['expected']==read('inputs.json')['original']
 assert end['launcherHash']==read('inputs.json')['launcher69'] and end['entry']=='https://appassets.androidplatform.net/index.html'
 assert meta['view']=={'width':1280,'height':720} and meta['isolatedContext']
 for j,d in enumerate(samples,1):
  t=d['trace']
  for k in ('draw','tri'):assert t[k]==sum(d[p][k] for p in (*LANES,'post'))
  assert t['serial']==j and t['steps']==t['solverCalls']==6 and t['ownerSteps']==6*(j+1)
  assert not t['fallback'] and t['pins'] and t['active']==106
  assert d['actor'][-4:]==[7784,106,True,'L0']
  q=2 if d['tag']=='high' else 1
  assert d['settings']==[q,0,False,False,False,False,'21.85' if d['tag']=='night' else '10.35',1,1]
  assert d['post']['draw']==int(q==2)
  a=d['main']['camera'];b=d['mirror'].get('camera')
  x,y,z=a[12:15]
  if d['pose']:assert d['pose']['eye']==[x,y,z]
  assert bool(b)==(y>0 and math.hypot(x,z)<163)
  if b:assert b[12:15]==[x,-y,z] and b[16:32]==a[16:32] and b[32]==1
  assert set(d['images'])==({'main','mirror','shadow'} if b else {'main','shadow'})
  for k,im in d['images'].items():
   assert len(bytes.fromhex(im['sha']))==32 and im['varied']>0
   wh={'main':(1280,720),'mirror':(512,320) if q==1 else (768,480),'shadow':(1024,1024) if q==1 else (1536,1536)}
   assert (im['width'],im['height'])==wh[k],(k,im,wh[k])
 return meta,samples
def counted(rows):
 return [sum(v[3] for v in rows),sum(v[4] for v in rows),sum(v[6]==1 for v in rows),sum(v[6]==0 for v in rows),sum(v[6] is None for v in rows)]
def profile(meta,frames):
 assert meta['depth'] and len(meta['shaft'])==len(meta['west'])==1
 groups=meta['groups']
 groupIds=[n for g in groups for n in g['ids']]
 assert len(groupIds)==len(set(groupIds))
 result={'fields':['draw','tri','positive','negative','notQueried'],'families':{},'views':[],'guard':{},'positiveInCoveredBox':[],'crossCamera':[],'newVisibility':[]}
 monitor=collections.defaultdict(list);allq=collections.Counter();previous={}
 for i,d in enumerate(frames):
  view={'tag':d['tag'],'whole':d['trace']['draw'],'tri':d['trace']['tri'],'input':len(d['input']),'lanes':{}}
  assert d['syncReady']==0 and not d.get('missing')
  qcount=0;current={};allq['immediate']+=d['syncReady']
  for k in LANES:
   p=d[k];rows=p['rows']
   assert len(rows)<=p['draw'] and sum(x[4] for x in rows)<=p['tri']
   assert all(x[3]==1 and x[4]>=0 and 1<=x[7]<=p['draw'] for x in rows)
   assert [r[7] for r in rows]==sorted(set(r[7] for r in rows))
   assert not p['invalid']
   checked={}
   if k!='shadow' and p.get('camera'):
    assert len(p['terrain'])==p['terrainCalls'] and sum(x[1] for x in p['terrain'])==p['terrainTriangles']
    if p['terrainCalls']:
     assert p['controls']==[1,0]
     assert p['target']==[0,0,d['images'][k]['width'],d['images'][k]['height'],24,4 if k=='main' else 0]
     allq['controls']+=2;qcount+=2
    checked=check_rectangles(meta,p)
    allq['rect']+=len(checked);qcount+=len(checked)
    allq['terrainCopies']+=p['terrainCalls']
    allq['rectOccluded']+=sum(hit==0 for hit in checked.values())
    allq['guardBypass']+=len(p['boxes'])-len(checked)
   else:assert not p['boxes'] and not p['terrain']
   tests=collections.defaultdict(list)
   for row in rows:
    obj,family,idx,n,tri,inst,hit,order=row
    if idx>=0 or family=='forge-pool':
     assert hit in (0,1)
     qcount+=1;allq['actual']+=1
    else:assert hit is None
    if idx>=0:
     assert obj in groups[idx]['ids'] and groups[idx]['family']==family
     tests[idx].append(row)
    monitor[(family,k)].append(row)
   for idx,values in tests.items():
    if k=='shadow':continue
    hit=any(x[6]==1 for x in values)
    if checked.get(idx)==0 and hit:result['positiveInCoveredBox'].append([d['tag'],k,idx])
    current[k,idx]=dict(covered=checked.get(idx)==0,hit=hit)
    if hit and previous.get((k,idx))==dict(covered=True,hit=False):result['newVisibility'].append([frames[i-1]['tag'],d['tag'],k,idx,groups[idx]['family']])
   covered=[r for r in rows if checked.get(r[2])==0]
   real=[r for r in rows if r[1] in REVIEW]
   view['lanes'][k]=dict(draw=p['draw'],tri=p['tri'],review=counted(real),tower=counted([r for r in rows if r[1]=='shaft-steel']),
      lower=counted([r for r in rows if r[1] in STATIC]),reference=counted([r for r in rows if r[1]=='lantern']),
      passQueries=len(checked),coveredGroups=sum(hit==0 for hit in checked.values()),coveredDraw=len(covered),
      towerCovered=sum(r[1]=='shaft-steel' for r in covered),lowerCovered=sum(r[1] in STATIC for r in covered),
      fallback=len(p['boxes'])-len(checked))
   if i==0:
    result.setdefault('first',{})[k]={f:counted([r for r in rows if r[1]==f]) for f in sorted({r[1] for r in rows})}
  for (k,idx),v in current.items():
   other='mirror' if k=='main' else 'main'
   if v['covered'] and current.get((other,idx),{}).get('hit'):
    result['crossCamera'].append([d['tag'],k,idx,groups[idx]['family']])
  previous=current
  assert qcount==d['queryCount'],(d['tag'],qcount,d['queryCount'])
  allq['total']+=qcount;result['views'].append(view)
 for fam in sorted({k[0] for k in monitor}):
  result['families'][fam]={k:counted(monitor[fam,k]) for k in LANES}
 result['guard']=dict(allq)
 result['groupOwnership']={k:[len(a:=[g for g in groups if g['family']==k]),sum(len(g['ids']) for g in a),sum(g['valid'] for g in a)] for k in sorted({g['family'] for g in groups})}
 return result
def pairs(first,second):
 a,ia=split(first);b,ib=split(second)
 assert a['depth'] and not b['depth']
 matches=entries(second,'match');pixels=entries(second,'pixels')
 assert len(matches)==len(ia)
 matches={x['tag']:x for x in matches}
 assert len(pixels)==sum(len(d['images']) for d in ia)
 pixels={v['k']:v for v in pixels}
 mismatch=[];out={k:dict(images=0,pixels=0,different=0,affected=0,max=0) for k in LANES}
 for i,(x,y) in enumerate(zip(ia,ib)):
  assert x['tag']==y['tag'] and x['pose']==y['pose']
  name=x['tag'];m=matches[name]
  for key in ('actor','input','settings'):
   assert m[key]==(x[key]==y[key]) and m[key]
  assert m['serial']
  for j,k in enumerate(LANES):
   r=x[k];s=y[k]
   assert m['cameras'][j]==(r.get('camera')==s.get('camera')) and m['cameras'][j]
   assert (r['draw'],r['tri'])==(s['draw'],s['tri']),(name,k)
   assert m['monitored'][j]==([a[:6] for a in r['rows']]==[a[:6] for a in s['rows']])
   if not m['monitored'][j]:mismatch.append([name,k])
   if k not in x['images']:continue
   ai=x['images'][k];bi=y['images'][k];v=pixels[name+'/'+k];t=out[k]
   assert ai['width']==bi['width'] and ai['height']==bi['height']
   assert v['n']==ai['width']*ai['height'] and 0<=v['count']<=v['n']
   assert (ai['sha']==bi['sha'])==(v['method']=='sha256-equal')==(v['count']==0)
   assert v['count']<=v['channels']<=4*v['count'] and 0<=v['max']<=255
   assert v['channels']<=v['total']<=v['max']*v['channels'] and v['max']<=v['total']
   t['images']+=1;t['pixels']+=v['n'];t['different']+=v['count'];t['affected']+=int(v['count']>0);t['max']=max(v['max'],t['max'])
 return dict(equalCamerasInputsActorAndTotals=len(ia),differentMonitoredOrder=mismatch,images=out,
   changed=[v for v in pixels.values() if v['count']],softwareRenderMs={name:[round(d['trace']['render'],3) for d in seq] for name,seq in [('probe',ia),('control',ib)]})
def summarize(result):
 views=result['views']
 def subtotal(seq):
  whole=sum(v['whole'] for v in seq)
  lanes=[v['lanes'][k] for v in seq for k in ('main','mirror')]
  lower=sum(p['lowerCovered'] for p in lanes);tower=sum(p['towerCovered'] for p in lanes)
  return dict(total=whole,tower=tower,lower=lower,upperPercent=round(100*lower/whole,4),allDiagnostic=sum(p['coveredDraw'] for p in lanes))
 result['screen']={k:subtotal(v) for k,v in [('first',views[:1]),('play',views[:8]+views[-1:]),('all',views)]}
 result['decision']=dict(status='HOLD',runtimeChanges=0,skipped=0,provenProductionSaving=None,original='R8-69')
 return result
def evidence(meta,fs,raw):
 groups=meta['groups']
 comp={'baseOrder':{},'examples':{},'views':[]}
 for lane in LANES:
  first=fs[0][lane]
  ref=raw[lane]
  assert first['draw']==len(ref)==raw['totals'][lane][0] and first['tri']==raw['totals'][lane][1]
  assert first['rows']
  order={};hits=0
  for i,f,j,n,t,c,v,at in first['rows']:
   recorded=ref[at-1]
   assert (recorded[0],recorded[6],recorded[7])==(i,t,n)
   if v is not None and recorded[10] is not None:
    assert v==recorded[10];hits+=1
   order.setdefault(f,[]).append(at)
  ground=[i for i,row in enumerate(ref,1) if raw['labels'][row[2]]=='valley-floor']
  assert len(ground)==first['terrainCalls']
  if ground:
   assert [[ref[pos-1][0],ref[pos-1][6]] for pos in ground]==first['terrain']
   order['valley-floor']=ground
  comp['baseOrder'][lane]=dict(matched=len(first['rows']),sameHits=hits,ranges={k:[min(v),max(v),len(v)] for k,v in order.items()})
  if lane!='shadow':
   assert max(order['lantern'])<min(ground)<=max(ground)<min(order['shaft-steel'])
   for k in STATIC:assert max(ground)<min(order[k])
 stability=collections.Counter();prior={};prior_rows={}
 for pos,frame in enumerate(fs):
  name=frame['tag'];current={};current_rows={}
  view={'tag':name,'observed':{},'timingMs':round(frame['trace']['render'],3)}
  for lane in LANES:
   p=frame[lane];rows=p['rows']
   if not p.get('camera'):continue
   checked={i:out for i,rect,out in p['boxes'] if isinstance(rect,list)}
   seen=collections.defaultdict(list);different=0
   for row in rows:
    obj,fam,idx,n,t,c,hit,order=row
    if idx<0:continue
    seen[idx].append(row);current_rows[lane,obj]=hit
    if prior_rows.get((lane,obj))==0 and hit==1:
     category=f'{fam}/zeroThenHit'
     stability[category]+=1
     comp['examples'].setdefault(category,[fs[pos-1]['tag'],name,lane,obj])
   for idx,items in seen.items():
    family=groups[idx]['family'];hit=any(r[6] for r in items);covered=checked.get(idx)==0
    if hit and covered:
     different+=sum(r[6] for r in items)
     stability[family+'/earlyPositiveRows']+=sum(r[6] for r in items)
    if lane=='shadow':continue
    current[lane,idx]=[covered,hit]
    if prior.get((lane,idx))==[True,False] and hit:
     category=family+'/coveredZeroThenHit'
     stability[category]+=1
     comp['examples'].setdefault(category,[fs[pos-1]['tag'],name,lane,idx])
   assert not any(r[6]==1 and r[1] in (*STATIC,'shaft-steel') and checked.get(r[2])==0 for r in rows)
   q=[r for r in rows if r[1] in (*STATIC,'shaft-steel')]
   view['observed'][lane]=dict(draw=p['draw'],towerAndLower=counted(q),zeroAndCovered=sum(checked.get(r[2])==0 and r[6]==0 for r in q),
     earlyHitCovered=different,shaftGroupPasses={str(i):out if out is not None else rect for i,rect,out in p['boxes'] if groups[i]['family']=='shaft-steel'})
  for (k,idx),(occ,hit) in current.items():
   if k!='main' or ('mirror',idx) not in current:continue
   b,hit2=current['mirror',idx];fam=groups[idx]['family']
   if occ!=b:stability[fam+'/cameraCoverageDiff']+=1
   if hit!=hit2:stability[fam+'/cameraAnyDiff']+=1
  prior=current;prior_rows=current_rows
  comp['views'].append(view)
 comp['transitions']=dict(sorted(stability.items()))
 return comp

def verify():
 assert census(unpack('census'))==read('census.json')
 rows=unpack('instrumented');result=summarize(profile(*split(rows)))
 meta,fs=split(rows)
 assert evidence(meta,fs,unpack('census'))==read('detail.json')
 result['sameBuild']=pairs(rows,unpack('control'))
 return result
if __name__=='__main__':
 result=verify()
 if '--write' in sys.argv:
  import json
  from records import here
  (here/'result.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n')
 assert result==read('result.json')
 print(result['decision'],result['guard'],result['screen'],result['sameBuild']['images'])
