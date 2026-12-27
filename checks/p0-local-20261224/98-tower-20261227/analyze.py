"""Recompute numeric pass and pixel reports, with no private files or WebGL context."""
from records import *
import csv,io,statistics as st
from collections import Counter,defaultdict
from itertools import groupby
sides=('B','A2')
lanes=('main','mirror','shadow')
allpasses=(*lanes,'post')
pairs=('A2-B',)
def rows(log,key):return [i['value'] for i in log if i['key']==key]
def compact(item):return json.dumps(item,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
def count(k,seq):return sum(a[k] for a in seq)
def meter(x):
 return dict(n=len(x),median=round(st.median(x),3),mean=round(st.mean(x),3),min=round(min(x),3),max=round(max(x),3))
def save(name,data,check):
 if check:assert (here/name).read_bytes()==data,name
 else:(here/name).write_bytes(data)
def jsonout(name,value,check):
 save(name,(json.dumps(value,indent=2,ensure_ascii=False,allow_nan=False)+'\n').encode(),check)
def builds():
 i=read('inputs.json');assert i==read('after.json')
 assert i['sourceFiles']==849 and i['originalFiles']==100 and i['fixed']==70 and i['flags']==34 and i['originalCLI']
 b={name:read(name+'.json') for name in ('on','off','reverse')}
 assert b['on']['source']==b['off']['source']!=i['baseline']==b['reverse']['source']
 for key,v in b.items():
  assert v['mode']==key and v['verified'] and v['originalIntact'] and v['inverse'] and v['webCount']==100
  assert v['patch']==digest((here/'tower98.patch').read_bytes()) and v['fixed']==70 and len(v['changed'])==3
  assert v['flags']==34+(key=='on') and v['identical']==(key!='on')
  if key=='on':assert v['typechecked'] and v['web']!=i['original'] and v['sameWeb']>=70
  else:assert v['web']==i['original'] and v['launcher']==i['launcher69'] and v['sameWeb']==100
 f=read('fixture.json')
 a,c=f['a'],f['b']
 assert a['members']==c['members']==274 and a['over8']==c['over8']==12
 assert a['setup']==c['setup'] and a['colliderCount']==c['colliderCount']==325 and len(set(c['controls']))==20
 assert len(a['sequence'])==len(c['sequence'])==9
 for x,y in zip(a['sequence'],c['sequence']):
  assert x['batches']==0<y['batches'] and x['draw']>y['draw']
  assert all(x[k]==y[k] for k in x if k not in ('batches','draw'))
 assert len({z['matrices'] for z in c['sequence']})>=5
 replay=read('replay.json');r=replay['rows']
 assert len(r)==36 and len({(o['tag'],o['k']) for o in r})==36
 assert all(o['matchedFullOrder'] and o['matchedFixedOrder'] and not o['otherDrawGaps'] and
  o['saved']==o['packed']-o['batches']==o['fixed']-o['modeledFixedDraw'] for o in r)
 assert count('fixed',r)==6301 and count('saved',r)==3297
 return i,b
def expected(original,index):
 # Independently regroup the A records using actual PASS order. No approximation
 # from identifiers or material counts. Dynamic or unrelated draws create gaps.
 out=[]
 for _,start,mat,band,ids in original:
  assert len(ids)==1
  if out:
   prev,pm,pb,last=out[-1]
   if (prev+len(last)==start and pm==mat and pb==band and len(last)<12
       and not index[last[-1]][2] and not index[ids[0]][2]):
    last.extend(ids);continue
  out.append([start,mat,band,ids.copy()])
 return out
def validate_lane(side,r,index):
 assert r['gl'][5]==0 and all(isinstance(x,int) and x>=0 for x in r['gl'])
 assert r['gl'][:4]==[r['batches']]*4,(side,r['gl'],r['batches'])
 used=[];packed=0;prev=0;saved=0;nb=0
 for nth,expanded,mat,band,seq in r['runs']:
  assert nth>prev and nth<=r['draw'] and expanded==nth+saved and 1<=len(seq)<=12
  prev=nth
  for idx in seq:
   m,b,long=index[idx]
   assert (m,b)==(mat,band) and (not long or len(seq)==1)
  if len(seq)>1:packed+=len(seq);nb+=1
  saved+=len(seq)-1;used.extend(seq)
 assert nb==r['batches'] and (nb==0 or side=='B') and len(set(used))==len(used)
 assert len(used)*12==r['fixedTri'] and packed*41==r['gl'][4]
 assert all(obj not in index for _,obj,_,_,_ in r['motion'])
 return used
def run(logs):
 inputs,b=builds()
 survey=read('survey.json')
 headers={k:rows(logs[k],'begin')[0] for k in sides}
 end={k:rows(logs[k],'end')[0] for k in sides}
 frames={k:rows(logs[k],'frame') for k in sides}
 assert all(end[x]['end']<=headers[y]['start'] for x,y in zip(sides,sides[1:]))
 h=headers['A2']
 assert h['nodes']==14663 and h['root']==12718 and h['shaft']==12764 and 'SwiftShader' in h['gpu']
 assert h['uniformLimit']>=256 and h['view']=={'width':1280,'height':720}
 assert h['dynamic']['rear']==h['dynamic']['front']==5 and h['dynamic']['cables']==4 and h['dynamic']['weight']==4
 index={i:(m,band,long) for i,m,band,long in h['fixed']}
 assert len(index)==274 and sum(v[-1] for v in index.values())==12 and len(h['materials'])==5
 assert {x[1] for x in h['materials']}=={'58686a','4a514b','688087','48565c','789092'}
 assert set(index)=={a[1] for a in survey['lanes']['main']['fixed']}
 for k in sides:
  meta=headers[k]
  assert meta['fresh'] and meta['empty'] and meta['isolatedContext'] and meta['offline'] and not end[k]['errors']
  assert meta['entry']=='https://appassets.androidplatform.net/index.html' and meta['web']==100
  assert meta['expected']==(b['on']['web'] if k=='B' else inputs['original'])
  assert meta['launcherHash']==(b['on']['launcher'] if k=='B' else inputs['launcher69'])
  for name in h:
   if name not in ('expected','launcherHash','start','seen'):assert h[name]==meta[name],(name,k)
  assert rows(logs[k],'settings')==rows(logs['A2'],'settings')
  assert len(frames[k])==len(frames['A2'])
 tags=[x['tag'] for x in frames['A2']]
 assert len(set(tags))==len(tags) and {'meadow','walk','right','left','back','high','follow','ridge-cut','ridge-down','high-ridge-cut','high-ridge-down','edge-in','edge-out'}<=set(tags)
 pixels={}
 for log in logs.values():
  for x in rows(log,'pixels'):
   key=(x['pair'],x['k']);assert key not in pixels;pixels[key]=x
 audits=[];csvrows=[];matches=[];stats=defaultdict(Counter);imgs=[];renderTimes={k:[] for k in sides}
 replay={(x['tag'],x['k']):x for x in read('replay.json')['rows']}
 for i,tag in enumerate(tags):
  f={k:frames[k][i] for k in sides};a=f['A2'];t=a['trace']
  for side,z in f.items():
   trace=z['trace']
   assert trace['serial']==i+1 and trace['pins'] and not trace['fallback'] and trace['steps']==trace['solverCalls']==6 and trace['active']==106
   assert all(trace[k]==t[k] for k in ('serial','tri','steps','ownerSteps','solverCalls','active','pins','fallback'))
   assert all(z[k]==a[k] for k in ('tag','pose','input','settings','actor','geometry','post')),(tag,side)
   assert z['actor'][-1]=='L0' and z['settings'][1:6]==[0,False,False,False,False] and z['settings'][-2:]==[1,1]
   assert trace['draw']==sum(z[k]['draw'] for k in allpasses) and trace['tri']==sum(z[k]['tri'] for k in allpasses)
   assert set(z['images'])==set(a['images'])==({'main','mirror','shadow'} if z['mirror']['draw'] else {'main','shadow'})
   renderTimes[side].append(trace['render'])
  if tag.endswith('edge-in'):assert a['pose']['eye'][2]==162.99 and a['mirror']['draw']>0
  if tag.endswith('edge-out'):assert a['pose']['eye'][2]==163.01 and a['mirror']['draw']==0
  if tag=='meadow':assert (t['draw'],t['tri'])==(4519,5598671)
  q=a['settings'][0];assert q==(2 if tag.startswith('high') else 1)
  assert a['post']['draw']==(q==2)
  audits.append(dict(tag=tag,q=q,diagnostic=bool(a['pose']),original=t['draw'],candidate=f['B']['trace']['draw'],
    tri=t['tri'],saving=t['draw']-f['B']['trace']['draw'],post=a['post']['draw']))
  for k in lanes:
   base=a[k];cand=f['B'][k]
   ids=validate_lane('A2',base,index)
   assert validate_lane('B',cand,index)==ids
   for field in ['tri','expanded','order','components','target','camera','state','fixedTri','motion','shared']:
    assert base.get(field)==cand.get(field),(tag,k,field)
   if base.get('state'):assert base['state']['active']==274
   assert [r[1:] for r in cand['runs']]==expected(base['runs'],index),(tag,k,'different packing')
   assert base['draw']-cand['draw']==len(base['runs'])-len(cand['runs'])
   if k=='shadow':assert not ids and base['draw']>0
   if not base['draw']:continue
   if tag=='meadow':
    assert [x[1]for x in survey['lanes'][k]['fixed']]==ids
    if k!='shadow':assert base['shared']==14
   archived=replay.get((tag,k))
   if archived:
    matches.append(dict(tag=tag,k=k,members=archived['order']==digest(compact(ids)),matrices=archived['components']==base['components'],
       batches=archived['modeledFixedDraw']==len(cand['runs'])))
   st0=stats[k];motion=Counter(row[2]for row in base['motion'])
   st0.update(dict(targets=1,original=base['draw'],candidate=cand['draw'],saving=base['draw']-cand['draw'],tri=base['tri'],
      boxes=len(ids),towerDraw=len(cand['runs']),towerTri=base['fixedTri'],batches=cand['batches'],
      packed=cand['gl'][4]//41,components=cand['gl'][4],dynamic=len(base['motion'])))
   st0.update({'motion_'+family:n for family,n in motion.items()})
   key=tag+'/'+k;im=a['images'][k]
   width,height=im['width'],im['height']
   assert (width,height)==dict(main=(1280,720),mirror=(512,320) if q==1 else (768,480),shadow=(1024,1024) if q==1 else (1536,1536))[k]
   counts=[]
   for pair in pairs:
    first,second=pair.split('-');p=pixels[(pair,key)]
    im0=f[first]['images'][k];im1=f[second]['images'][k]
    assert im0['width']==im1['width']==width and im0['height']==im1['height']==height
    assert p['n']==width*height and 0<=p['count']<=p['n']
    assert (im0['sha']==im1['sha'])==(p['count']==0)==(p['max']==0)
    assert p['count']<=p['channels']<=4*p['count'] and p['channels']<=p['total']<=p['channels']*p['max']
    assert 0<=p['max']<=255 and len(set(p['samples']))==min(16,p['count']) and all(0<=x<p['n'] for x in p['samples'])
    imgs.append(dict(tag=tag,lane=k,**p));counts.append(p['count'])
   assert len(counts)==1
   csvrows.append([tag,q,'diagnostic' if a['pose'] else 'game',k,width,height,base['draw'],cand['draw'],base['tri'],len(ids),len(cand['runs']),base['fixedTri'],
     len(set(index[obj][1] for obj in ids)),cand['batches'],cand['gl'][4]//41,len(base['motion']),*counts])
 assert len(imgs)==len(pixels)
 diffs={}
 for pair in pairs:
  diffs[pair]={}
  for k in lanes:
   sub=[p for p in imgs if p['pair']==pair and p['lane']==k]
   diffs[pair][k]=dict(images=len(sub),pixels=count('n',sub),changed=count('count',sub),channels=count('channels',sub),
      max=max(p['max'] for p in sub),absolute=count('total',sub),tags=[p['tag'] for p in sub if p['count']])
 timings={k:rows(logs[k],'timing') for k in sides}
 warm={}
 assert all(len(v)==2*h['ticks'] for v in timings.values())
 if h['ticks']:
  for q in [1,2]:
   opts={k:[v for v in seq if v['q']==q] for k,seq in timings.items()}
   assert all(len(v)==h['ticks'] for v in opts.values())
   for one in zip(*opts.values()):
    for z in one:
     assert all(z[n]==one[0][n] for n in ['camera','p','q','i','serial','tri','steps','solverCalls','active','pins','fallback'])
     assert z['steps']==z['solverCalls']==6 and z['active']==106 and z['pins'] and not z['fallback']
    assert one[0]['draw']<=one[1]['draw']
   warm[str(q)]={k:{v:meter([x[v] for x in seq[1:]]) for v in ['render','frame','sim','draw']} for k,seq in opts.items()}
 totals={k:count(k,audits)for k in ('original','candidate','tri','saving','post')}
 totals.update(frames=len(tags),game=sum(not row['diagnostic']for row in audits),targets=len(csvrows),
   callbacks=len(tags)+2*h['ticks'],measuredSteps=sum(x['trace']['steps']for x in frames['A2']))
 assert sum(v['saving'] for v in stats.values())==totals['saving']
 assert all(len(x['input'])>0 for x in frames['A2'] if x['tag'] in ['left','right','back','walk'])
 result=dict(decision='HOLD',defaultEnabled=False,base=inputs['commit'],build=b['on']['web'],gpu=h['gpu'],browser=h['browser'],total=totals,
    passes=dict(stats),drift=diffs,observationMs={k:meter(v) for k,v in renderTimes.items()},warmAfterFirstMs=warm,archive=matches,views=audits)
 out=io.StringIO();writer=csv.writer(out,lineterminator='\n')
 writer.writerow('tag Q camera lane width height A_draw B_draw tri_both A_tower B_tower tower_tri_both bands batches instances dynamic A2_B_pixels'.split())
 writer.writerows(csvrows)
 return result,out.getvalue().encode()
if __name__=='__main__':
 check='--write' not in sys.argv
 result,csvdata=run({k:unpack(k) for k in sides})
 jsonout('result.json',result,check);save('passes.csv',csvdata,check)
 print(result['total']);print(result['drift'])
 if '--strict-pixels' in sys.argv and any(y['changed'] for x in pairs for y in result['drift'][x].values()):raise SystemExit(2)
