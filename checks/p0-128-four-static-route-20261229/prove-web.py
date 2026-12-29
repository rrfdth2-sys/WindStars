"""Check the private Web captures and export only non-identifying receipts."""
import json,hashlib,math,statistics as st,csv,sys
from pathlib import Path
from PIL import Image,ImageChops
assert __debug__
D=Path(__file__).resolve().parent
Z=Path(sys.argv[1]).resolve()
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def digest(o):return hashlib.sha256(json.dumps(o,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def read(p):return json.loads(p.read_bytes())
def save(name,x):(D/name).write_text(json.dumps(x,indent=2,ensure_ascii=False)+'\n')
def stats(seq):
 return dict(n=len(seq),p50=round(st.median(seq),3),p95=round(sorted(seq)[math.ceil(.95*len(seq))-1],3),mean=round(st.mean(seq),3))
def actual(live,skip):
 frames=live['rows'][skip:]
 t=[r['start']for r in frames]+[live['end']]
 spans=[b-a for a,b in zip(t,t[1:])]
 solves=sum(q['solves']for q in frames)
 elapsed=(t[-1]-t[0])/1000
 assert all(q['t']>q['previous'] and q['end']>=q['start']and q['end']<=t[i+1]for i,q in enumerate(frames))
 return dict(frames=len(spans),fixed=solves,wallSeconds=round(elapsed,6),simSeconds=round(solves/60,6),
   simPerWall=round(solves/60/elapsed,6),rAFPerSecond=round(len(spans)/elapsed,6),wallMs=stats(spans),
   simMs=stats([q['ms'][1]for q in frames]),renderMs=stats([q['ms'][3]for q in frames]),
   solverMs=stats([q['solver']for q in frames]),callbackMs=stats([q['wall']for q in frames]))
def image(path):
 if path.suffix=='.rgba':
  assert path.stat().st_size==844*390*4
  return Image.frombytes('RGBA',(844,390),path.read_bytes())
 with Image.open(path)as f:
  assert f.size==(844,390)
  return f.convert('RGBA')
def pixel(a,b):
 x,y=image(a),image(b)
 d=ImageChops.difference(x,y)
 m=d.getchannel(0)
 for j in range(1,4):m=ImageChops.lighter(m,d.getchannel(j))
 box=m.getbbox()
 if box:bounds[a.parent.name+'_'+b.parent.name+'_'+a.name]=list(box)
 return [m.width*m.height-m.histogram()[0],m.getextrema()[1]]
cases=('walkA1','walkB','walkA2','riderB','riderA')
proof=read(Z/'webB/proof.json')
observer=sha(Z/'route-control.mjs')
assert observer=='8adcbd6ffce7193e2bba2f5745c67595206281dbdc4b198add1b3724cc9b5582'
fields='frame n fixed solves xyz ground rig body busy anim hp phase owner station revision capsule cart block motion shape stock jade tide points yard controls label buffers active total fleet fallback weather quality auto cam lost width height shadow draw tri full queries local masked preserved canBoard dismount lift reads'.split()
bounds={};allRows={};runs={};shots={};comp={};export=[]
for key in cases:
 target=Z/key
 r=read(target/'report.json')
 run=read(target/'run.json')
 walk=key.startswith('walk')
 candidate=key.endswith('B')
 assert r['web']==proof['verified'][int(candidate)].split()[-1]
 assert run['code']==0 and run['nonblocking']and r['observer']==observer and r['status']=='CAPTURED'and not r['errors']
 assert r['env']['quality']=='高'and r['env']['viewport']==[844,390,1]and r['env']['offline']and r['env']['touch']
 assert r['env']['authority']=='native-services-only'and r['env']['notPublic']and 'SwiftShader'in r['env']['renderer']
 net=r['network']
 assert net['enforced']and net['serviceWorkersBlocked']and not any(net[k]for k in ['foreign','sockets','failures'])
 assert r['settingsOpened']==1 and r['settingsClosed']and r['controls']['mouse'][-2:]==[['settings',True],['close',True]]
 assert all(row[-1]for row in r['controls']['keys'])
 assert [x[1]for x in r['controls']['keys']]==(['ShiftLeft','KeyW','KeyW','ShiftLeft']if walk else ['KeyD','KeyD','KeyA','KeyA'])
 assert all(t[3]and t[4]=='touch'for t in r['touches'])
 assert [(t[0],t[2])for t in r['touches']if t[1]=='click']==([]if walk else[(48,'board'),(126,'exit')])
 rows=[json.loads(s) for s in (target/'frames.jsonl').read_bytes().splitlines()]
 assert len(rows)==r['count']
 live=r.get('live',{});natural=live.get('rows',[])
 assert len(natural)==(12 if walk else 0)
 rows=sorted(rows+natural,key=lambda q:q['frame'])
 assert all(b['frame']==a['frame']+1 and b['n']==a['n']+b['fixed']for a,b in zip(rows,rows[1:]))
 trace={q['n']:q for q in rows}
 allRows[key]=rows
 for q in rows:
  assert q['fixed']==q['solves']==6 and not q['fallback']and q['hp']==100 and q['preserved']==8
  assert not q['lost']and q['width']==844 and q['height']==390 and q['quality']==2 and q['shadow']and not q['auto']
  assert q['buffers']==[True,True]and q['fleet']==[5,2]and q['total']==7784 and not q['jade']['firstFault']
  assert q['cam'] and q['draw']>0 and q['tri']>0
  if walk:assert q['ground']and q['capsule']and not q['busy']
  s=q['stationary']
  if candidate:assert s and not s['stopped']
  else:assert s is None
  s=s or {}
  get=lambda k:round(q[k],4)if k in q else ''
  end=''
  if 'start'in q:
   j=q['frame']-natural[0]['frame']
   end=round(natural[j+1]['start']if j+1<len(natural)else live['end'],4)
  export.append([key,q['frame'],q['n'],q['fixed'],q['solves'],q['tag']if 'tag'in q else 'natural',
    get('t'),get('start'),get('end'),end,round(q['wall'],4),*[round(v,4)for v in q['ms']],
    q['draw'],q['tri'],q['full'],q['queries'],q['body'][0],q['active'],q['masked'],
    *[s.get(k,'')for k in ('sleeping','entered','asked','lookups','writes')],q['phase'],int(q['ground']),int(q['capsule']),int(q['busy'])])
 rec=dict(run=run,sha256={s:sha(target/s)for s in ['frames.jsonl','report.json']},
    browser=r['browser'],load=r['load'],web=r['web'],launcher=r['boot'],start=r['start'],end=r['end'],profile=r['env'],
    network=net,keys=r['controls']['keys'],mouse=r['controls']['mouse'],touch=[t[:5]for t in r['touches']],seen=r['seen'],
    count=len(rows),steps=[rows[0]['n'],rows[-1]['n']],scriptedWindowWithReadback=r['measure'],
    stateHash=digest([[v[f]for f in fields]for v in rows]),touchOrKeys=True,savedKeysRetained=8,errors=r['errors'],
    reports=[dict(n=q['n'],tag=q['tag'],phase=q['phase'],ground=q['ground'],capsule=q['capsule'],busy=q['busy'],canBoard=q['canBoard'],
                 sleep=q['stationary'])for q in rows if q.get('tag')])
 if walk:
  assert r['walkM']>13 and trace[78]['xyz'][0]<150.7<trace[96]['xyz'][0] and trace[162]['xyz'][0]>159
  assert natural[0]['n']==84 and natural[-1]['n']==150
  assert all(abs(v['previous']-u['t'])<1e-6 for u,v in zip(natural,natural[1:]))
  rec.update(distanceM=r['walkM'],previousControlledStamp=natural[0]['previous'],sentinelStamp=live['endStamp'],allNatural=actual(live,0),lastTen=actual(live,2),
             liveCpuScope='all 12 with CDP and observer, not trimmed',liveCpu=dict(zip(r['cpu'],live['cpu'])))
  if candidate:
   assert trace[78]['stationary']['sleeping']==3413 and trace[108]['stationary']['sleeping']==3412
   assert trace[108]['stationary']['entered']==trace[78]['stationary']['entered']+1
 else:
  assert trace[48]['canBoard'] and trace[102]['phase']=='ride'and trace[102]['busy']and not trace[102]['capsule']
  assert trace[180]['dismount']['capsuleEnabled']and trace[228]['canBoard']
  assert all(trace[n]['ground']and trace[n]['capsule']and not trace[n]['busy']for n in (48,180,204,228))
  assert r['outward']>.06 and r['back']<r['outward']
  rec.update(outwardM=r['outward'],backM=r['back'])
 for tag,v in r['shots'].items():
  for ext in ('rgba','png'):
   assert sha(target/(tag+'.'+ext))==v[ext]
 shots[key]=r['shots']
 runs[key]=rec
 print(key,rec['stateHash'][:12],rec.get('lastTen',{}).get('wallMs'),rec.get('distanceM'),rec.get('outwardM'))
for first,other in [('walkA1','walkB'),('walkA2','walkB'),('walkA1','walkA2'),('riderA','riderB')]:
 a,b=allRows[first],allRows[other]
 assert len(a)==len(b)and runs[first]['profile']==runs[other]['profile']
 assert set(shots[first])==set(shots[other])
 diff={k:sum(x[k]!=y[k]for x,y in zip(a,b))for k in fields}
 pairs={}
 for tag,shot in shots[first].items():
  assert shot['n']==shots[other][tag]['n']
  pairs[tag]={e:pixel(Z/first/(tag+'.'+e),Z/other/(tag+'.'+e))for e in ('rgba','png')}
 comp[first+'_'+other]=dict(frames=len(a),differentFields={k:c for k,c in diff.items()if c},pixels=pairs)
 print(first,other,comp[first+'_'+other]['differentFields'],[(k,v)for k,v in pairs.items()if any(v['rgba']+v['png'])])
with (D/'frames.csv').open('w',newline='')as f:
 out=csv.writer(f,lineterminator='\n')
 out.writerow('case serial step fixed solves capture browserRaf_ms start_ms end_ms nextStart_ms callback_ms app_ms sim_ms solver_ms render_ms draws triangles full queries members forge masked asleep entered asked lookup writes phase ground capsule busy'.split())
 out.writerows(export)
save('browser.json',dict(observer=observer,runs=runs,fields=fields,compare=comp,nonzeroBounds=bounds))
save('pixels.json',shots)
