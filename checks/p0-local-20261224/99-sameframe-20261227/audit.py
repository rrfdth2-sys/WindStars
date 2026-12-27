"""Check every per-target receipt offline and aggregate without weighting a camera twice."""
import hashlib,math,json,statistics,sys
from collections import Counter
from pathlib import Path
from archive import read,save,digest,decode,select,here
old=here.parent/'98-tower-20261227'
frames=['meadow','right','back','high-ridge-cut','high-ridge-down','edge-in','edge-out']
modes={'meadow':1,'right':1,'back':1,'high-ridge-cut':2,'high-ridge-down':2,'edge-in':1,'edge-out':1}
view={
 'high-ridge-cut':([-96,35,-168],[-96,-24,-170]),'high-ridge-down':([-96,10,-169],[-96,-24,-170]),
 'edge-in':([0,36,162.99],[0,0,0]),'edge-out':([0,36,163.01],[0,0,0])}
def checkpixels(x):
 assert x==dict(pixels=0,components=0,peak=0,sum=0,alpha=0,over1=0,bbox=None),x
def images(x,k,q):
 w,h={'main':(1280,720),'shadow':(1024,1024) if q==1 else (1536,1536),'mirror':(512,320),'grade':(1280,720)}[k]
 assert x['width']==w and x['height']==h and 0<x['varied']<w*h and len(bytes.fromhex(x['sha']))==32
 return w*h
def validate_gl(x,mode,k,index):
 packed=x['packed'];ns=x['runs'];assert len(ns)==packed and (mode=='B' or not packed)
 numbers=set();stop=0
 for start,mat,band,members in ns:
  assert 2<=len(members)<=12 and start>=stop
  stop=start+len(members);assert stop<=x['rows']
  for n in members:
   assert n not in numbers and index[n]==(mat,band,0)
   numbers.add(n)
 assert x['gl']==[packed]*4+[len(numbers)*41,0]
 saving=len(numbers)-packed
 assert x['fixed']-x['steelDraw']==saving and x['rows']-x['draw']==saving
 if k in ('grade','shadow'):assert not x['fixed'] and not packed
 return saving
def validate_origin(log,pin,paired):
 first,=select(log,'begin');end,=select(log,'end')
 assert end['finished'] and not end['errors'] and first['fresh'] and first['offline'] and first['empty'] and first['isolatedContext']
 assert first['browser']=='158.0.8127.0' and 'SwiftShader' in first['gpu'] and first['view']==dict(width=1280,height=720)
 assert first['entry']==end['entry']=='https://appassets.androidplatform.net/index.html'
 assert first['expected']==end['expected']==pin['web' if paired else 'original']
 assert first['launcherHash']==end['launcherHash']==pin['launcher' if paired else 'launcher69']
 assert first['nodes']==14663 and first['shaft']==12764 and first['fixed']==274 and first['dynamic']==88
 assert first['web']==100 and first['boot']==6
 assert first['chain']==[['unknown',617],['terrain59',1260]]+([['tower98',567]] if paired else [])
 assert first['negatives'][0]['peak']==first['negatives'][1]['mismatch']['material']==first['negatives'][2]['mismatched']==1
 return first,end

def check_visit(f,i,old_shadow,paired):
 tag,q=f['tag'],f['q'];assert tag==frames[i] and q==modes[tag]
 assert f['settings']==[q,0,False,False,False,False,'10.35',1,1]
 if tag in view:assert f['pose']==dict(zip(['eye','aim'],view[tag]))
 else:assert f['pose'] is None
 expected_inputs={'right':[['pointerdown',640,435,2],['pointermove',1040,420,2]],'back':[['pointermove',640,435,2]],
                  'high-ridge-cut':[['pointerup',640,435,0]]}
 assert f['input']==expected_inputs.get(tag,[])
 t=f['trace']
 assert f['steps']==t['steps']==t['solverCalls']==6 and t['ownerSteps']==12+6*i
 assert t['serial']==i+1 and t['pins'] and not t['fallback'] and t['active']==106
 assert f['actor'][1:]==[True,21798,7784,106,True]
 assert len(f['camera'])==51 and abs(f['time']-(i+2)*.1)<1e-6
 mirror=tag in ('meadow','right','back','edge-in')
 assert f['visited']==(['mirror'] if mirror else [])+['main']+(['grade'] if q==2 else [])
 assert set(f['visited'])|{'shadow'}==set(f['targets'])
 assert f['paths'] in (['A','B','A'],['B','A','B']) if paired else f['paths']==['A']
 if mirror:
  h=f['history'];assert h['texture']
  if h['previous'] is not None:
   assert h['previous']==h['retained'];checkpixels(h['drift'])
   if old_shadow:assert h['previous']==old_shadow
  else:assert h['retained'] is None and tag=='edge-in' # changing quality invalidates the old target
 else:assert f['history'] is None
 assert t['draw']==sum(l['draw'] for v in f['targets'].values() for l in v['samples'])
 assert t['tri']==sum(l['tri'] for v in f['targets'].values() for l in v['samples'])
 return f['targets']['shadow']['samples'][0]['image']

def archived():
 import zlib,base64
 def read98(key,sha):
  raw=zlib.decompress(base64.b64decode((old/(key+'.00.b64')).read_bytes()))
  assert digest(raw)==sha
  rows=[json.loads(l) for l in raw.splitlines()]
  return select(rows,'begin')[0],select(rows,'frame')
 ha,a=read98('initial','1c20ef57f3ccace8fd0fdfa9fa7bb3aab3e764b4a07079c2634d172ee43b62e1')
 hb,b=read98('candidate','7c798fc6a75fe15fb7c55f47eb51901194f16e4e90cf5ed007bf671a060d851f')
 assert len(a)==11 and len(b)==15 and ha['fixed']==hb['fixed']
 index={i:(mat,band,span) for i,mat,band,span in ha['fixed']}
 assert len(index)==274 and sum(x[2] for x in index.values())==12
 counts=Counter()
 for x,y in zip(a,b):
  assert x['tag']==y['tag'] and x['trace']['tri']==y['trace']['tri']
  for k in ['main','shadow','mirror']:
   if k not in x['images']:assert k not in y['images'];continue
   assert x[k]['camera']==y[k]['camera']
   counts[k]+=1
   if x['images'][k]!=y['images'][k]:counts[k+'Different']+=1
   if x[k]['order']!=y[k]['order']:counts['orderDifferent']+=1
 assert counts==dict(main=11,shadow=11,mirror=8,mirrorDifferent=6,orderDifferent=19)
 return index,a[0],b[0],counts
def timing(log):
 rows=select(log,'timing')
 if not rows:return None
 assert ''.join(x['path'] for x in rows)=='AABBABAAB'
 for i,r in enumerate(rows,8):
  assert r['serial']==i and r['ownerSteps']==6*(i+1) and r['steps']==r['solverCalls']==6
  assert r['pins'] and not r['fallback'] and r['active']==106
 def stats(v):
  return dict(n=len(v),median=round(statistics.median(v),3),mean=round(statistics.mean(v),3),maximum=round(max(v),3),minimum=round(min(v),3))
 return dict(excluded='first return only',note='Consecutive moving game ticks. No GPU fences, presentation or FPS inference.',
  samples={k:{field:stats([r[field] for r in rows[1:] if r['path']==k]) for field in ['render','sim','frame','ms','draw','tri']} for k in 'AB'})
def check_delta(x,n):
 assert x['pixels']>=0 and x['pixels']<=n and x['peak'] in (0,1)
 assert 0<=x['pixels']<=x['components']==x['sum']<=3*x['pixels']
 assert x['alpha']==x['over1']==0
 if x['pixels']:
  assert x['peak']==1
  a,b,c,d=x['bbox'];assert 0<=a<=c<512 and 0<=b<=d<320 and (1+c-a)*(1+d-b)>=x['pixels']
 else:checkpixels(x)
def assess(log,pin,foot):
 index,oldA,oldB,oldCounts=archived()
 origin,end=validate_origin(log,pin,True)
 r=select(log,'frame');assert [f['tag'] for f in r]==frames
 stat=Counter();per={};table=[];history=None;reflections=[];ms=timing(log)
 for pos,f in enumerate(r):
  tag=f['tag'];history=check_visit(f,pos,history,True)
  assert f['paths']==['A','B','A']
  draws=[0,0,0];tri=0
  for k,data in f['targets'].items():
   a,b,c=data['samples'];samples=[a,b,c]
   assert len(data['pairs'])==3 and a['rows']>0 and a['len']>0
   assert a['clears']==[[True,True,True]]
   n=images(a['image'],k,f['q'])
   for i,(path,x) in enumerate(zip(f['paths'],samples)):
    saved=validate_gl(x,path,k,index)
    assert x['draw']+saved==a['draw'] and x['rows']==a['draw']
    assert images(x['image'],k,f['q'])==n
    assert x['copies']==(f['q']==2 and k=='main')
    for field in ['rows','fixed','moving','shared','transparent','tri','instances','copies','clears','zeroCalls','len','geometries','buffers','content','camera','state','fixture','sequence','full','visual']:
     assert a[field]==x[field],(tag,k,field)
    assert all(len(bytes.fromhex(x[name]))==32 for name in ['full','visual','camera','state','content','sequence'])
    draws[i]+=x['draw']
   for (i,j),pair in zip([(0,1),(0,2),(1,2)],data['pairs']):
    assert pair['size']==a['rows'] and pair['mismatch']==dict.fromkeys(['order','node','geometry','material','matrices','animation','blend','look'],0)
    assert not pair['examples'] and pair['camera'] and pair['state'] and pair['fixture']
    assert pair['buffers']==dict(mismatched=0,bytes=a['len'])
    p=pair['pixels']
    assert (samples[i]['image']['sha']==samples[j]['image']['sha'])==(p['pixels']==0)
    (check_delta(p,n) if k=='mirror' else checkpixels(p))
   if k=='mirror':
    ab,aa,ba=[p['pixels'] for p in data['pairs']]
    # A post-observation game-level criterion. Require both comparisons to
    # fit A/A on each view. Report any differing pixels even on a pass.
    assert max(ab['pixels'],ba['pixels'])<=aa['pixels']
    assert max(ab['components'],ba['components'])<=aa['components']
    fp=foot[tag];assert fp['checked']==274 and fp['submitted']==a['fixed'] and fp['actualId']==a['camera']
    if a['fixed']:
     assert fp['exactCamera'] and fp['allForward'] and fp['mirrorId']==a['camera']
     x0,y0,x1,y1=fp['extent']
     assert 0<=x0<=x1<512 and 0<=y0<=y1<320
     for q,h in zip([ab,aa,ba],fp['pairs']):
      assert h['changed']==q['pixels'] and h.get('bbox')==q['bbox']
      if q['pixels']:
       u,v,w,z=q['bbox'];gap=max(x0-w,u-x1,y0-z,v-y1)
       assert h['gap']==gap and h['separate']==(gap>0)
     assert fp['pairs'][2]['separate'] # B and the final A agree everywhere the tower can cover.
    else:assert tag=='right' and not (ab['pixels']+aa['pixels']+ba['pixels'])
    reflections.append(dict(tag=tag,ab=ab,aa=aa,ba=ba,region=fp['extent'],gapFinal=fp['pairs'][2].get('gap')))
    stat.update(ab=ab['pixels'],aa=aa['pixels'],ba=ba['pixels'],abComponents=ab['components'],aaComponents=aa['components'],baComponents=ba['components'])
   if tag=='right':assert a['fixed']==0 and a['draw']==b['draw']
   if tag=='meadow' and k in ['main','mirror']:
    assert a['fixed']==274 and b['steelDraw']==(146 if k=='main' else 144)
    assert sum(a['moving'].values())==88 and a['shared']==14
   if k=='grade':assert a['draw']==1 and a['tri']==2
   delta=Counter(targets=1,pixels=n,drawA=a['draw'],drawB=b['draw'],saved=a['draw']-b['draw'],triangles=a['tri'],
    fixedA=a['fixed'],fixedB=b['steelDraw'],expanded=a['rows'],animatedLift=sum(a['moving'].values()),
    transparent=a['transparent'],matrices=b['gl'][4],batches=b['packed'],buffers=a['buffers'],bufferBytes=a['len'],otherInstances=a['instances'])
   stat.update(delta);per.setdefault(k,Counter()).update(delta)
   tri+=a['tri']
  assert draws[0]==draws[2]
  if tag=='meadow':assert draws==[4519,4261,4519] and tri==5598671
  table.append(dict(tag=tag,drawA=draws[0],drawB=draws[1],triangles=tri,saved=draws[0]-draws[1],diagnostic=bool(f['pose'])))
 assert stat['targets']==20 and stat['expanded']==stat['drawA'] and stat['saved']==stat['fixedA']-stat['fixedB']
 assert r[0]['actor']==oldA['actor'][:6]==oldB['actor'][:6] and r[0]['camera']==oldA['main']['camera']==oldB['main']['camera']
 historical={}
 for k in ('main','mirror','shadow'):
  s=r[0]['targets'][k]['samples'][0]
  historical[k]=dict(sameAs98A=s['sequence']==oldA[k]['order'],sameAs98B=s['sequence']==oldB[k]['order'],
    pixelsMatch98A=s['image']==oldA['images'][k],pixelsMatch98B=s['image']==oldB['images'][k])
  if k!='mirror':assert historical[k]['pixelsMatch98A'] and historical[k]['pixelsMatch98B']
 return dict(receipt='One shared simulation tick per view. Three render submissions per lane.',
  scope='Pass-level comparison only. Main used final A reflection. Independent final output cross-checks in archive 98.',
  stats=stat,perChannel=per,views=table,reflections=reflections,prior98=oldCounts,meadowLink=historical,timing=ms)

def independent(logs,pin):
 pairings=[];begin={};end={};prior=None;data={}
 index,*_=archived()
 for mode in ['same','control','repeat']:
  log=logs[mode]
  begin[mode],end[mode]=validate_origin(log,pin,mode=='same')
  if prior:assert prior<=begin[mode]['start']
  prior=end[mode]['end']
  assert begin[mode]['terrain']==read('verified.json')['verified']['B' if mode=='same' else 'A']['terrain']
  rows=select(log,'frame')
  data[mode]={f['tag']:f for f in rows}
  if mode=='same':continue
  assert len(rows)==3
  history=None
  for i,f in enumerate(rows):
   history=check_visit(f,i,history,False)
   for k,v in f['targets'].items():
    a,=v['samples'];assert not v['pairs']
    images(a['image'],k,1);validate_gl(a,'A',k,index)
    assert a['rows']==a['draw'] and a['fixed']==data['same'][f['tag']]['targets'][k]['samples'][0]['fixed']
  for pair in select(log,'independent'):
   prev=pair['prev'];tag=pair['tag'];assert not pair['setup']
   x=data[prev][tag];y=data[mode][tag]
   assert [x[k] for k in ['settings','actor','camera','pose','input','time','steps']]==[y[k] for k in ['settings','actor','camera','pose','input','time','steps']]
   out={'from':prev,'to':mode,'tag':tag}
   for k in ('main','shadow','mirror'):
    a=x['targets'][k]['samples'][0];b=y['targets'][k]['samples'][0]
    t=pair['targets'][k]
    assert a['rows']==b['rows']==t['n'] and a['tri']==b['tri'] and a['draw']==b['draw']
    assert a['camera']==b['camera'] and a['fixed']==b['fixed'] and a['moving']==b['moving']
    assert ('image' in t['different'])==(a['image']!=b['image'])
    assert (a['sequence']!=b['sequence'])==(t['order']>0)
    assert 0<=t['look']<=t['n'] and 0<=t['order']<=t['n'] and max(t['counts'])<=t['order']
    if k=='shadow':assert t['order']==0 and a['image']==b['image']
    if tag=='right':assert a['fixed']==b['fixed']==0
    out[k]=dict(changedRows=t['order'],changedAppearanceRows=t['look'],sameImage=a['image']==b['image'],rowCount=t['n'])
    if k=='mirror':
     assert set(t['photos'])==set(x['checkpoints'])==set(y['checkpoints'])
     for cut,v in t['photos'].items():
      check_delta(v,512*320)
      assert (x['checkpoints'][cut]['sha']==y['checkpoints'][cut]['sha'])==(v['pixels']==0)
     out[k]['byStage']={cut:v['pixels'] for cut,v in t['photos'].items()}
     out[k]['final']=t['photos']['final']
     out[k]['unchangedStatistics']=all(v==t['photos']['final'] for v in t['photos'].values())
   pairings.append(out)
 assert len(pairings)==9 and len(set((x['from'],x['to'],x['tag']) for x in pairings))==9
 return pairings
def main():
 raw=read('raw.json');pin=read('identity.json');fp=read('footprint.json')
 assert pin==json.loads((old/'on.json').read_bytes())
 verified=read('verified.json')
 assert verified['afterMatch'] and verified['pinMatch'] and verified['terrainOnlyDifference']==dict(length=1260,offsets=[669,891],identifier=['U','j'],declarationAndUse=True)
 assert verified['verified']['A']['existingOwnerObserver']==verified['verified']['B']['existingOwnerObserver']=='6fe8e82b9d5b09b89eda30aae83daf1a175ba2f0b8617e41a2437ee00c2b3a5d'
 assert [i['side'] for i in raw['entries']]==['same','control','repeat']
 assert list(raw['guard'])==['first']
 g=raw['guard']['first']
 assert g[-1]['phase']=='finish' and g[-1]['code']==0 and not g[-1]['stopped']
 assert sum(i['phase']=='launch' for i in g)==1 and not any(i['phase'] in ['HOLD','stop'] for i in g)
 assert all(i['markers']<=1 for i in g if i['phase']=='running')
 assert all(i['markers']==0 and i['recent']==0 for i in g if i['phase']=='launch')
 logs={i['label'].split('-')[-1]:decode(i) for i in raw['sessions']}
 assert len(logs)==3
 foot={x['tag']:x for x in fp['reports']}
 stats=assess(logs['same'],pin,foot)
 stats['independent']=independent(logs,pin)
 stats['minMemoryMiB']=g[-1]['minMemoryMiB']
 save('summary.json',stats,'--check' in sys.argv)
 print(json.dumps(stats['stats']))
if __name__=='__main__':main()
