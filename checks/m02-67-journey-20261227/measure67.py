"""Real positions only. Rebuild a reusable XYZ extract and separate clearance witnesses."""
from pathlib import Path
from verify67 import *
import csv,io
assert __debug__
def body(r):return (r['post'] or {}).get('body',r['link']['shellXYZ'])
def coach(r):return xyz(r['link']['coach']['body'])if r['link']['coach']else None
def exportXYZ(d,rows,m,e,a):
 tags=collections.defaultdict(list)
 for t in e['coach']:
  if t['tick']:tags[t['tick']].append(t['s'])
 for t in e['tape']+e['descent']:tags[t['n']].append(t.get('k')or t['label'])
 for n,k in a['clicks']:tags[n].append('click-'+k)
 for n,*_ in a['changes']:tags[n].append('Tide-change')
 for key,i in a['interlocks']['milestones'].items():tags[i].append('proof-'+key)
 for key,item in a['interlocks']['ports'].items():tags[item['n']].append('port-'+key)
 for start,end in a['runtime']['clockFrozen']:
  tags[start].append('clock-same-start');tags[end].append('clock-same-end')
 tags[a['runtime']['peakActorAt']].append('max-actor-step')
 for i in [6580,6581,6582]:tags[i].append('seam')
 for k,key in [('emptyRail','empty'),('up','lift-up'),('riderRail','reverse'),('down','lift-down')]:
  for start,end in a['tide'][k]['ranges']:
   tags[start].append(key+'-first');tags[end].append(key+'-last')
 for p in m['pauses']:
  tags[p['n']].append('suspended')
  if p.get('resume')and p['n']<len(rows):tags[p['n']+1].append('resumed-first-step')
 for u in m['downControls']:
  if 'key' in u:tags[u['n']].append(u['key']+('-down'if u['down']else '-up'))
 tags[1].append('first-step');tags[len(rows)].append('last-step')
 cols='tick tag actorX actorY actorZ ground enabled busy layer coachBodyX coachBodyY coachBodyZ coachS tideBodyX tideBodyY tideBodyZ tideS tideSpeed liftY liftSpeed mounted calling'.split()
 def make(numbers):
  stream=io.StringIO();w=csv.writer(stream,lineterminator='\n');w.writerow(cols)
  for n in numbers:
   r=rows[n-1];t=r['t'];l=t['l']or{};k=r['link'];c=r['coach']or{}
   w.writerow([n,'|'.join(tags[n]),*r['p'],int(r['ground']),int(r['enabled']),int(r['busy']),k['layer'],*(coach(r)or[None]*3),c.get('s'),
    *(body(r)or[None]*3),*t['train'][:2],l.get('y'),l.get('v'),int(t['mounted']),int(t['calling'])])
  return stream.getvalue().encode()
 seq=set(tags)
 for readpos in [lambda r:r['p'],coach,body]:
  prev=None
  for r in rows:
   p=readpos(r)
   if p and (not prev or math.dist(prev,p)>=.5):
    seq.add(r['n']);prev=p
 (d/'actions-xyz.csv').write_bytes(make(sorted(tags)))
 (d/'route-xyz.csv.gz').write_bytes(gzip.compress(make(sorted(seq)),mtime=0))
def measure(d,rows,m,src):
 import numpy as np
 from scipy.spatial import cKDTree
 assert sha(src.read_bytes())=='6028ccebc6f9e1dbfc05536427772ccee6387a99187b6725cddc20bd15840cf6'
 g=read(src);assert g['bar']==m['session']['crossbar']['p']
 closed=g['paths']['closed'];assert (closed['lo'],closed['hi'],len(closed['v']))==(0,5.8,291)
 ref={'closedLead':closed['v'],'crossbar':[g['bar']],'externalPort':[g['port']]}
 groups={'avatar':[(r['n'],r['p'])for r in rows], 'coach':[(r['n'],coach(r))for r in rows if r['coach']],
         'Tide':[(r['n'],body(r))for r in rows if body(r)], 'transfer':[(r['n'],r['p'])for r in rows[4137:7086]]}
 def witness(samples,line,fit='XYZ'):
  pick=[0,1,2] if fit=='XYZ'else [0,2];idx,ps=zip(*samples)
  points=np.array(ps)[:,pick];refs=np.array(line)[:,pick];r=.5*float(np.linalg.norm(np.diff(points,axis=0),axis=1).max())
  dist,ids=cKDTree(refs).query(points);i=int(np.argmin(dist));j=int(ids[i]);gap=float(dist[i])
  return dict(n=idx[i],point=ps[i],reference=line[j],index=j,min=gap,halfStep=r,bound=gap-r-(.011 if len(line)>1 else 0))
 info=dict(geometrySHA=sha(src.read_bytes()),session=m['session']['id'],steps=len(rows),referenceSpacingM=.02,groups={})
 for name,samples in groups.items():
  dest=info['groups'][name]={}
  for key,line in ref.items():
   dest[key]={fit:witness(samples,line,fit)for fit in ['XYZ','XZ']}
   if name=='avatar' and key in ('closedLead','crossbar') and rows[dest[key]['XYZ']['n']-1]['t']['mounted']:
    # Evaluate the seated actor with the actual car's proved alignment below.
    assert dest[key]['XYZ']['bound']>0
   elif name!='Tide':assert dest[key]['XYZ']['bound']>2.5
   else:assert dest[key]['XYZ']['bound']>0
  if name=='transfer':
   dest['rails']={k:witness(samples,v['v'],'XZ')for k,v in g['paths'].items()if k not in ('closed','lead')}
   assert all(q['bound']>.83 for q in dest['rails'].values())
   assert dest['closedLead']['XZ']['bound']>10
 # The closed spur branches from the in-service lane at a common tangent.
 # Separate pedestrian clearance from the train's measured position on that lane.
 # Compare the car at rail datum against the unmodified lane over both approaches.
 line=g['paths']['high']['v'];origin=cKDTree(line);toe=int(origin.query(g['tide'])[1])
 assert toe==2921 and g['tide']==closed['v'][0]
 proof=info['activeLine']={'boundsM':[85,110],'toeIndex':toe,'datumM':.63,'parts':{}}
 for title,direction in [('empty',1),('loaded',-1)]:
  group=[r for r in rows if 85<=r['t']['train'][0]<=110 and r['t']['train'][1]*direction>0]
  if not group:continue
  n0,n1=group[0]['n'],group[-1]['n']
  assert n1-n0+1==len(group)
  assert all(r['t']['z']['real']['locked']=='west' and r['t']['z']['authorized'] and r['link']['crossbar'] and not r['coach']['donor'] and r['coach']['shaft'] is None and r['t']['mounted']==(direction<0) for r in group)
  points=np.array([body(r)for r in group])-[0,.63,0];ds,indices=origin.query(points)
  i=int(np.argmax(ds));ix=int(indices[i]);src=group[i]
  assert ds[i]<.015
  if len(group)>1:
   delta=direction*np.diff(indices);assert delta.min()>=0 and delta.max()<=2
  proof['parts'][title]=dict(first=n0,last=n1,count=len(group),direction=direction,fromIndex=int(indices[0]),toIndex=int(indices[-1]),worstM=float(ds[i]),n=src['n'],s=src['t']['train'][0],body=body(src),sampleIndex=ix,reference=line[ix])
 (d/'clearance.json').write_text(json.dumps(info,indent=2,allow_nan=False)+'\n')
 return info
if __name__=='__main__':
 d=Path(sys.argv[1]);rows,m,e=evidence(d/'raw');a=read(d/'audit.json');assert len(rows)==a['ticks'] and a['project']==m['projectionsSha256']
 exportXYZ(d,rows,m,e,a)
 if len(sys.argv)>2:
  info=measure(d,rows,m,Path(sys.argv[2]));print('NO-GO lower distances',[(k,round(v['closedLead']['XYZ']['bound'],5))for k,v in info['groups'].items()])
