"""Two fresh profiles at the same desktop high settings with real keyboard
and mouse controls. Controlled game cadence. No extrapolation to hardware."""
from pathlib import Path
import sys,math,json,collections,hashlib
from verify import j,digest,sha
from web_export import BASE,KONLY,CAND,COST,bench,compare_shots
import field
assert __debug__
RANGES={'still':(48,234),'turn':(240,414),'stillAfterTurn':(420,552),
        'away':(558,708),'return':(786,936),'settle':(990,1092)}
def run(d):
 r=j(d/'report.json')
 assert r['status']=='CAPTURED'and r['mode']=='field'and not r['errors']and r['count']==181
 from grid import stabilize
 name='grid-field.mjs'if(d/'grid-field.mjs').is_file()else'field.mjs'
 source=stabilize(field.source())if name.startswith('grid-')else field.source()
 assert r['observer']==sha((d/name).read_bytes())==sha(source.encode())
 assert r['checkpoint']==digest([])and r['cpu']==['ThreadTime','ProcessTime','TaskDuration','ScriptDuration']
 assert r['seen']>=89 and len(r['fixed'])>=62 and {'liora.glb','scenery.glb'}<={v['name']for v in r['fixed']}
 v=r['env']
 assert not v['touch']and v['viewport']==[1912,948,1]and all(v[k]for k in ['loop','cam','scene','offline','notPublic'])
 assert v['quality']=='高'and v['authority']=='native-services-only'and 'SwiftShader'in v['renderer']
 events=r['touches']
 assert all(e[3]for e in events)
 assert [(e[0],e[1],e[2])for e in events if e[1].startswith('key')]==[(552,'keydown','KeyS'),(708,'keyup','KeyS'),(780,'keydown','KeyW'),(936,'keyup','KeyW')]
 assert [e[:3]for e in events if e[1]in ('pointerup','pointerdown','pointercancel')]==[[234,'pointerdown','mouse'],[414,'pointerup','mouse']]
 motion=[(e[0],e[5],e[6])for e in events if e[1]=='pointermove'and e[4]==2]
 assert motion==[(234+6*i,956+18*min(i+1,29-i),474+2*min(i+1,29-i))for i in range(30)],motion
 raw=(d/'frames.jsonl').read_bytes();rows=list(map(json.loads,raw.splitlines()))
 assert [x['n']for x in rows]==list(range(12,1093,6))
 index={q['n']:q for q in rows}
 assert [x['n']for x in rows if x['tag']]==[48,204,324,414,540,630,762,870,1008,1092]
 full=r['web']==BASE
 for i,q in enumerate(rows,1):
  assert q['frame']==i and q['fixed']==q['solves']==6 and q['fleet']==[5,2]and q['buffers']==[True,True]
  assert q['active']==106 and q['total']==(5069 if r['web']==CAND else 7784)
  assert q['quality']==2 and not q['auto']and q['shadow']and q['weather']==0 and q['sky']==[9.1,False,*rows[0]['sky'][2:]]
  assert q['hp']==100 and q['phase']=='walk'and not q['busy']and q['capsule']and not q['preserved']
  assert not(q['lost']or q['fallback']or q['jade']['firstFault']or q['jade']['authorized']or q['jade']['public'])
  assert [q['width'],q['height']]==[1912,948]and q['draw']>0 and q['tri']>0 and q['rig'][:2]==[65,28]
  assert len(q['cam'])==33 and q['body'][1]==(1414 if full else 627)
 assert len({tuple(q['cam'])for q in rows if 234<q['n']<=414})>=25
 origin=index[552]['xyz']
 leg=math.dist(origin,index[708]['xyz']);other=math.dist(index[780]['xyz'],index[936]['xyz'])
 offset=math.dist(origin,index[1092]['xyz'])
 assert min(leg,other)>7 and index[1092]['ground']
 assert max(math.dist(origin,q['xyz'])for q in rows if 48<=q['n']<=552)<.4
 kept=[x for x in rows if x['n']>=48]
 plain=[x for x in kept if not x['tag']]
 result={k:r[k]for k in ['start','end','web','boot','observer','count','seen','load']}
 result.update(rawHash=sha(raw),state=digest([{k:v for k,v in x.items()if k not in COST}for x in rows]),
  settings=rows[0]['sky'],windowSteps=sum(x['solves']for x in kept),walkM=[leg,other],distanceFromStartM=offset,
  ungrounded=[q['n']for q in kept if not q['ground']],drawRange=[min(q['draw']for q in rows),max(q['draw']for q in rows)],
  triangles=[min(q['tri']for q in rows),max(q['tri']for q in rows)],world=rows[0]['body'],active=rows[0]['active'],
  all=bench(rows),window=bench(kept),windowNoPhoto=bench(plain),segments={})
 for k,(a,b)in {'all':(48,1092),**RANGES}.items():
  subset=[q for q in plain if a<=q['n']<=b]
  q=bench(subset)
  q.update(delta=[index[b][x]-index[a-6][x]for x in ['full','queries','shape']])
  result['segments'][k]=q
 print(d.name,result['walkM'],offset,'air',result['ungrounded'][:8],result['segments']['all']['delta'],result['windowNoPhoto']['rendererThread'])
 return result,r,rows
def export(dest,a,b):
 l,ra,x=run(a);h,rb,y=run(b)
 assert l['web']==BASE and h['web']in(KONLY,CAND)
 assert ra['end']<=rb['start']or rb['end']<=ra['start']
 for k in ['observer','browser','env','touches','fixed','seen','cpu','mode']:assert ra[k]==rb[k],k
 diff=collections.Counter(k for i,j in zip(x,y,strict=True)for k in sorted(set(i)|set(j))if i.get(k)!=j.get(k))
 print('different rows',diff)
 assert l['state']==h['state'] and not(set(diff)-set(COST))
 assert all(i['body'][0]-j['body'][0]==(2162 if h['web']==KONLY else 4877)for i,j in zip(x,y,strict=True))
 shots=compare_shots((ra,a),(rb,b),1912,948)
 print('pixels',[(k,q['webGL']['changed'],q['screen']['changed'])for k,q in shots.items()])
 assert all(not q['webGL']['changed']for q in shots.values())
 payload={k:ra[k]for k in ['mode','browser','env','touches','checkpoint']}
 payload.update(units='Milliseconds, nearest-rank P50 P95 mean. Six solves per controlled frame. No device FPS inference. Delta counts = full, scene, train. Timing segments omit readback. Sky = hour, flow, shake, blur.',
     fixedCount=len(ra['fixed']),fixedDigest=digest(ra['fixed']),shots=shots,fields=sorted(x[-1]),differentRows=diff,base=l,candidate=h)
 dest.write_text(json.dumps(payload,indent=1,ensure_ascii=False)+'\n')
if __name__=='__main__':export(*map(Path,sys.argv[1:]))
