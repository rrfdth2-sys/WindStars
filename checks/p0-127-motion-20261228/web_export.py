"""Check production-level touch traces and original, unedited frames offline.
All content and raw saves stay local. Only aggregate measurements and hashes leave.
"""
import hashlib,json,sys,math,collections
from pathlib import Path
from PIL import Image
import numpy as np
from verify import digest,sha,j
assert __debug__
BASE='84b734187b5d1213b64965e5cae3a1ad08b603a232fc51af2a4362e9a13f90cb'
CAND='215ba4afc20bfc6b029b47eacccd863123f2d6d8d4a1fcf8653a32156d3ad76a'
KONLY='ea9cdc2033594a1835f7bce6ebffd2a6a4114c74378d2f351baf99a04af9e209'
NUMBERS={BASE:(7784,1414,21802),KONLY:(7784,627,19640),CAND:(5069,627,16925)}
CHECK='aefb32a4f6eceb5d4a1c2602a654a16ec7e77aed68d774a9258c15e665ae70dc'
END={'full':10884,'emergency':2616,'brakeWest':570}
CLICKS={'brakeWest':[(150,'call'),(420,'stop-tide')],'emergency':[(108,'call'),(2400,'stop-tide')],'full':[(150,'call'),(10530,'board'),(10704,'exit')]}
COST='wall reads readMs rapier queries ms total body cpu full local'.split()
def profile(x):
 a=sorted(x);assert all(math.isfinite(v) and v>=0 for v in a)
 return [round(v,3) for v in [a[math.ceil(len(a)*.5)-1],a[math.ceil(len(a)*.95)-1],sum(a)/len(a)]]
def bench(rows):
 d=dict(count=len(rows),bounds=[rows[0]['n'],rows[-1]['n']])
 for field,k in [('ms',['frame','sim','solver','render']),('cpu',['rendererThread','process','taskWall','scriptWall'])]:
  for i,name in enumerate(k):d[name]=profile(x[field][i] for x in rows)
 for k in ['wall','readMs','reads','rapier']:d[k]=profile(x[k]for x in rows)
 return d
def pixels(x,y,width=844,height=390):
 assert x.shape==y.shape and x.shape[:2]==(height,width)
 d=np.abs(x.astype('int16')-y)
 v,u=np.where(d.any(axis=2))
 return dict(changed=len(v),bounds=[int(z)for z in (u.min(),v.min(),u.max(),v.max())]if len(v) else None,
  max=int(d.max()),mae=round(float(d.mean()),9))
def compare_shots(left,right,width=844,height=390):
 out={}
 for tag,item in left[0]['shots'].items():
  raw=[];images=[];hashes=[]
  for report,d in [left,right]:
   stamp=report['shots'][tag]
   assert item['frame']==stamp['frame'] and item['n']==stamp['n'] and stamp['width']==width and stamp['height']==height
   rgba=(d/(tag+'.rgba')).read_bytes()
   png=d/(tag+'.png')
   assert sha(rgba)==stamp['rgba'] and sha(png.read_bytes())==stamp['png']
   raw.append(np.frombuffer(rgba,dtype='u1').reshape(height,width,4))
   assert len(np.unique(raw[-1][::16,::16,0]))>32
   with Image.open(png)as im:
    assert im.mode in ['RGB','RGBA']
    images.append(np.array(im))
   hashes.append([stamp['rgba'],stamp['png']])
  out[tag]=dict(n=item['n'],sha256=hashes,webGL=pixels(*raw,width,height),screen=pixels(*images,width,height))
 return out
def verify(d,web):
 r=j(d/'report.json');mode=r['mode']
 assert r['status']=='CAPTURED' and not r['errors'] and r['web']==web and r['checkpoint']==CHECK
 src=Path(__file__).with_name('web.mjs').read_bytes()
 from grid import origin
 assert r['observer']in (sha(origin().encode()),sha(src),sha(src.replace(b'directory:process.env.HOME,browser:chrome',b'directory:out,browser:chrome')))
 assert r['cpu']==['ThreadTime','ProcessTime','TaskDuration','ScriptDuration']
 e=r['env']
 assert all(e[k]for k in ['loop','cam','scene','offline','touch','notPublic']) and e['viewport']==[844,390,1] and e['port']=='m02.ridge-link.run.end'
 assert e['quality']=='高' and e['authority']=='native-services-only' and 'SwiftShader' in e['renderer']
 assert len(r['fixed'])>=62 and {'liora.glb','scenery.glb'}<={f['name']for f in r['fixed']}
 assert all(v[3]and v[4]=='touch'for v in r['touches'])
 assert [(v[0],v[2])for v in r['touches']if v[1]=='click']==CLICKS[mode]
 assert [v[1]for v in r['touches']]==['pointerdown','pointerup','click']*len(CLICKS[mode])
 raw=(d/'frames.jsonl').read_bytes();rows=list(map(json.loads,raw.splitlines()))
 assert len(rows)==r['count'] and [v['n']for v in rows]==list(range(12,END[mode]+1,6))
 assert [(x['tag'],x['n'])for x in rows if x['tag']]==[(k,v['n'])for k,v in r['shots'].items()]
 total,bodies,count=NUMBERS[web]
 data={x['n']:x for x in rows}
 for i,x in enumerate(rows,1):
  assert x['fixed']==x['solves']==6 and x['frame']==i and x['active']==106 and x['total']==total
  # The original terrain streamer installs and releases chunk colliders.
  # Check its true trajectory pairwise below, including movements near seams.
  assert x['body'][1]==bodies and x['body'][0]>0
  if i==1:assert x['body'][0]==count
  assert x['quality']==2 and not x['auto'] and x['shadow'] and [x['width'],x['height']]==[844,390] and x['rig'][:2]==[65,28]
  assert len(x['cam'])==33 and x['tri']>0 and x['draw']>0
  assert not(x['lost']or x['fallback']or x['jade']['firstFault']or x['jade']['authorized']or x['jade']['public'])
  assert x['fleet']==[5,2] and x['buffers']==[True,True] and x['preserved']==8 and x['hp']==100
  assert x['tide']['live'] and x['tide']['id']=='m02.ridge-tide.loaded'
  assert not x['lift']or not x['lift']['movingWithPin']
  if x['lift'] and abs(x['lift']['dy'])>1e-9:assert not any(x['lift']['pins']+x['lift']['gate'])
  if x['tide']['calling']:assert not x['controls']['board'] and not x['busy'] and x['capsule']
  if x['phase']=='ride':assert x['busy'] and not x['capsule']
  if i>1:assert x['full']>=rows[i-2]['full'] and x['queries']>=rows[i-2]['queries']
 t=data[CLICKS[mode][0][0]]
 assert t['controls']['call'] and t['ground'] and not t['busy'] and t['capsule']
 final=rows[-1]
 if mode=='brakeWest':
  assert data[420]['stock'][2][2]==1.15 and data[420]['points']['real']['locked']=='west'
  assert data[426]['stock'][2][2]>data[432]['stock'][2][2]>0 and data[438]['stock'][2][2]==0
  assert all(x['stock'][2]==data[438]['stock'][2] and x['tide']['fault']=='user-stop' for x in rows if x['n']>=438)
 if mode=='emergency':
  assert data[2400]['lift']['phase']=='transfer' and data[2400]['lift']['v']>0
  assert final['tide']['fault']=='user-stop' and not final['tide']['calling'] and final['lift']['v']==0
 if mode=='full':
  assert all(not x['tide']['fault']for x in rows)
  assert data[10530]['controls']['board'] and data[10704]['controls']['exit'] and data[10704]['phase']=='ride'
  assert final['phase']=='walk' and final['capsule'] and final['ground'] and final['canBoard'] and final['dismount']
 kept=[x for x in rows if x['n']>=48];plain=[x for x in kept if not x['tag']]
 ranges={'preCall':(48,CLICKS[mode][0][0]),'moving':(CLICKS[mode][0][0]+6,CLICKS[mode][1][0])}
 if mode=='brakeWest':ranges['parked']=(438,570)
 if mode=='emergency':ranges['estop']=(2406,2616)
 if mode=='full':ranges.update(rising=(2400,5100),approach=(5502,10104),ride=(10578,10704),parked=(10770,10884))
 counters=['full','queries','shape']
 out={k:r[k]for k in ['start','end','web','boot','observer','count','seen','load']}
 out.update(rawHash=sha(raw),state=digest([{k:v for k,v in x.items() if k not in COST}for x in rows]),
  at42=[data[42][k] for k in counters],endCounts=[final[k]for k in counters],windowDelta=[final[k]-data[42][k]for k in counters],
  local=final['local'],masked=[min(x['masked']for x in rows),max(x['masked']for x in rows)],
  guard=[final['active'],final['total']],world=final['body'],windowSteps=sum(x['solves']for x in kept),reads=sum(x['reads']for x in kept),
  all=bench(rows),window=bench(kept),windowNoPhoto=bench(plain),
  segments={s:bench([x for x in plain if a<=x['n']<=b])for s,(a,b)in ranges.items()})
 if mode!='brakeWest':
  out['worldColliderRange']=[min(x['body'][0]for x in rows),max(x['body'][0]for x in rows)]
  out['terrainDelta']=digest([x['body'][0]-rows[0]['body'][0] for x in rows])
 print(d.name,'window',out['windowDelta'],'end',out['endCounts'],'plain',out['windowNoPhoto']['rendererThread'],out['windowNoPhoto']['frame'],'sim',out['windowNoPhoto']['sim'],'tail',out['segments'].get('parked',{}).get('rendererThread'),flush=True)
 return out,r,rows
def run(dest,a,b):
 left,l,x=verify(a,BASE)
 variant=j(b/'report.json')['web']
 assert variant in (KONLY,CAND)
 right,r,y=verify(b,variant)
 assert l['end']<=r['start']or r['end']<=l['start']
 for key in ['checkpoint','touches','fixed','seen','env','mode','browser','observer','cpu']:assert l[key]==r[key],key
 assert list(l['shots'])==list(r['shots'])
 reduction=NUMBERS[BASE][2]-NUMBERS[variant][2]
 assert all(i['body'][0]-h['body'][0]==reduction for i,h in zip(x,y,strict=True))
 dif=collections.Counter(k for i,h in zip(x,y,strict=True)for k in sorted(set(i)|set(h))if k not in i or k not in h or i[k]!=h[k])
 print('Different fields',dif)
 assert not set(dif)-set(COST) and left['state']==right['state']
 shots=compare_shots((l,a),(r,b))
 print('pixel changes',[(k,v['webGL']['changed'],v['screen']['changed'])for k,v in shots.items()])
 assert all(not q['webGL']['changed']for q in shots.values())
 report={k:l[k]for k in ['mode','browser','env','touches','checkpoint']}
 report.update(units='ms, nearest-rank P50 / P95 / mean. CPU=CDP ThreadTime (includes probe). Each controlled rAF advances 100ms and 6 solver steps. No device FPS estimate. Window n>=48. Segments omit readback. Counts = full, scene, train. Hash pairs = WebGL and screen per run.',
   fixedCount=len(l['fixed']),fixedDigest=digest(l['fixed']),fields=sorted(x[-1]),differentRows=dif,
   base=left,candidate=right,shots=shots)
 dest.write_text(json.dumps(report,indent=1,ensure_ascii=False)+'\n')
if __name__=='__main__':run(*map(Path,sys.argv[1:]))

