"""Export a strict allowlist only. All files in the private work tree stay local."""
import csv,hashlib,json,sys
from pathlib import Path
assert __debug__
W,O=(Path(x) for x in sys.argv[1:])
def load(path): return json.loads((W/path).read_bytes())
def save(path,data): (O/path).write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
def pick(d,*keys):return {k:d[k] for k in keys}
def csv_out(name,keys,rows):
 with (O/name).open('w',newline='') as fp:
  writer=csv.writer(fp,lineterminator='\n');writer.writerow(keys.split());writer.writerows(rows)
def us(x):return round(x*1000)
names=['A1','B1','B2','A2']
logs=(W/'order.log').read_text().splitlines()[:8]
assert [x.split()[:2] for x in logs]==[[a,b] for a in names for b in ['start','done']]
summary={'order':logs,'native':{},'web':{}}
base=None
for d in names:
 r=load(d+'/private.json')
 assert r['ticks']==1270==len(r['samples'])==r['solver']['steps']==r['path']['worldSteps']
 assert r['path']['noRescueWarp'] and r['end72']['legacy']==8 and r['state']=='PASS_RIDE'
 assert r['firstFallback']['tick']==983 and r['firstFallback']['why']=='new-attachment'
 assert [x['at'] for x in r['buttons']]==[982,1240]
 s=r['samples']
 if base is None:base=s
 rows=[];prev={'full':1}
 for i,(x,a) in enumerate(zip(s,base),1):
  assert x['tick']==i and x['trees']==x['full']-prev['full'] and x['solves']==x['outers']==1
  for k in 'dist v phase permitted heads shapes position ground health body72 point seat door cap lock parts gap controls active full'.split():
   assert x.get(k)==a.get(k),(d,i,k)
  diff=lambda k:x.get(k,0)-prev.get(k,0)
  assert a['reads']-x['reads']==a.get('normal',0)-x.get('normal',0)==diff('analytic')
  rows.append([i,*[us(x[k]) for k in ['sim','cpu','query','inner','tree']],x['reads'],x.get('normal',0),x['trees'],diff('heads'),diff('shapes'),diff('analytic')])
  prev=x
 csv_out(d+'.csv','step wall_us cpu_us query_us inner_us tree_us reads normals trees supports bodies analytic',rows)
 end=r['end72']
 assert end['hold']=='user-stop' and end['lock'] and not end['door']
 assert all(a['dist']==s[1239]['dist'] and a['v']==0 and a['lock'] and a['seat']=='seated' for a in s[1240:])
 summary['native'][d]={**pick(r,'ticks','source','test','state67','audit67','initialCount'),'routeHash':r['path']['coachTrace'],
  'metres':end['metres'],'gapMax':max(x.get('gap',0) for x in s),'firstFull':r['firstFallback']['tick'],'departTrees':r['buttons'][0]['trees'],
  'stopSpeed':s[1239]['v'],'stopNext':s[1240]['v'],'holdSteps':30,'legacy':end['legacy'],'noWarp':r['path']['noRescueWarp']}
webs=[]
for d in ['A','B']:
 r=load('web'+d+'/run/station.json')
 f=r['trace']['frames'];clicks=r['trace']['clicks']
 assert r['fresh'] and r['start']['offline'] and r['start']['quality']==0 and r['protectedKeys']==8 and not r['errors']
 assert all(x['trusted'] for x in clicks)
 assert r['arrive']['legs']==1 and r['arrive']['speed']==0 and r['arrive']['brake']=='brake' and r['arrive']['ready']
 assert [x['name'] for x in clicks]==['passenger','deploy','retract','sit','depart','stop']
 assert all(x['steps']==x['solves'] and x['safe'] and x['draw']>0 for x in f)
 dep,stop=[x['at'] for x in clicks[-2:]]
 assert stop-dep==252 and len([x for x in f if x['phase']=='hold'])==6
 end=next(x for x in f if x['t']==stop)
 assert all(x['dist']==end['dist'] and x['v']==0 and x['hold']=='user-stop' and x['lock'] and not x['door'] for x in f if x['t']>stop)
 q=[x for x in f if 30<=x['t']-dep<=222]
 assert len(q)==33 and all(x['steps']==6 and x['phase']=='outbound' and x['seat']=='seated' and not x['capsule'] and x['lock'] and not x['door'] and x['gap']<.001 and x['active']==7784 and x['fallback']=='new-attachment' for x in q)
 webs.append(q)
 csv_out('web'+d+'.csv','frame relative_step steps raf_us callback_us sim_us rapier_us render_us reads cumulative_trees cumulative_supports cumulative_bodies cumulative_analytic draw triangles phase metres speed',
  [[x['i'],x['t']-dep,x['steps'],*[us(x[k]) for k in ['ms','cpu','sim','solve','render']],x['reads'],x['full'],x['heads'],x['shapes'],x.get('analytic',0),x['draw'],x['tri'],x['phase'],round(x['dist'],8),round(x['v'],8)] for x in f])
 summary['web'][d]={**pick(r,'version','web','launcher','browser','viewport','fresh','assets','protectedKeys','errors','arrive'),
  'quality':r['start']['quality'],'engine':r['start']['engine'],'totalFrames':len(f),'stepsToAisle':r['moves'][0]['steps'],
  'walkingMm':[x['displacementMm'] for x in r['moves']],'milestones':[x['label'] for x in r['rows']],
  'refusals':r['rows'][-1]['refusals'],'clicks':[dict(name=x['name'],step=x['at'],trusted=x['trusted'],handlerUs=us(x['end']-x['begin']),toRafUs=us(x['raf']-x['time'])) for x in clicks],
  'stopBefore':end['v'],'stopAfter':f[-1]['v'],'stopTravelM':end['dist']-next(x for x in f if x['phase']=='docked')['dist'],'lockedHoldFrames':6}
assert all(a[k]==b[k] for a,b in zip(*webs) for k in ['dist','v','heads','shapes','full','permitted','draw','lock','seat','gap'])
summary['triangleDifferences']=[(i,b['tri']-a['tri']) for i,(a,b) in enumerate(zip(*webs)) if i and a['tri']!=b['tri']]
r=load('Bexit/private.json')
assert r['ticks']==1308 and r['end72']['ground'] and r['end72']['keys']==8 and r['audit67']['removed']==15 and not r.get('firstFallback')
summary['exit']={**pick(r,'ticks','test','state67','audit67','end72'),'routeHash':r['path']['coachTrace'],'finalParts':r['samples'][-1]['parts'],'phases':list(r['perf'])}
save('observations.json',summary)
if (W/'identity/private.json').exists():
 out={}
 for k in ['missing','resize','obstacle','shadow','identity']:
  x=load(k+'/private.json');assert x['state']=='PASS_RIDE' and x['end72']['legacy']==8
  out[k]={**pick(x,'ticks','test','source','state67','safety80'),'routeHash':x['path']['coachTrace']}
 save('safety.json',out)

