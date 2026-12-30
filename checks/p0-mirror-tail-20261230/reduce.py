"""Emit only ordinal samples, counters and checksums. Keep addresses and input keys private."""
from pathlib import Path
from collections import Counter
import re,sys,hashlib,csv,json
assert __debug__
raw,dest=[Path(s).resolve()for s in sys.argv[1:3]]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def write(p,rows):
 with (dest/p).open('w',newline='') as f:
  out=csv.DictWriter(f,fieldnames=list(rows[0]),lineterminator='\n')
  out.writeheader();out.writerows(rows)
def put(p,data):(dest/p).write_text(json.dumps(data,indent=2,allow_nan=False)+'\n')
def parse(mark):
 # Marker order, not compiler CPU attribution. No raw V8 addresses, names or paths.
 if ' gc=' in mark:
  x=dict(re.findall(r'\b(gc|allocated|pause)=([^ ]+)',mark))
  return ['gc',x['gc'],float(x['pause']),int(x['allocated'])]
 if mark.startswith('[bailout '):kind='bailout'
 elif mark.startswith('[completed compiling '):kind='compiled'
 elif mark.startswith('[compiling method '):kind='compile'
 elif mark.startswith('[OSR - entry.'):kind='osr'
 elif mark.startswith('[marking dependent code '):kind='invalidate'
 else:return None
 token=re.search(r'(?:function: |<JSFunction )(\w+)',mark)
 op=token[1]if token and token[1]in ('height','path','reserved','tile','point','rand','Float32BufferAttribute')else 'other'
 return [kind,op,'','']
def events(d,label,total):
 stream=(d/'events.log').read_text().splitlines()
 w=t=count=0;post=False;rows=[]
 for s in stream:
  if s.startswith('@@begin '):
   assert not w and not t and not post
   w=int(s.split()[1]);assert count==(w-1)*21
  elif s.startswith('@@end '):
   assert not post and not t and w==int(s.split()[1])and count==21*w
   post=True
  elif s.startswith('@@post '):
   assert post and not t and w==int(s.split()[1])
   w=0;post=False
  elif s.startswith('@@t '):
   n=int(s.split()[1]);assert w and not post
   if n>0:
    count+=1;assert not t and count==n;t=n
   else:
    assert t==-n;t=0
  elif s=='@@measured':
   assert not w and not t and count==total
   break
  elif w:
   data=parse(s)
   if data:
    kind,op,pause,allocated=data
    reason=offset=''
    if kind=='bailout':
     for name,code in [('wrong map','map'),('wrong call target','call'),('prepare for on stack replacement','osr'),('lost precision or NaN','precision'),('Insufficient type feedback','feedback')]:
      if 'reason: '+name in s:reason=code;break
     if not reason:reason='other'
     match=re.search(r'bytecode offset (-?\d+)',s)
     if match:offset=int(match[1])
    rows.append(dict(process=label,window=w,event=t,after=int(post),kind=kind,op=op,pauseMs=pause,allocated=allocated,reason=reason,offset=offset))
 else:raise AssertionError('measurement marker missing')
 return rows
def memory(prefix,values):
 return {prefix+k:v for k,v in zip(['RSS','Heap','External','Arrays','HeapTotal'],values,strict=True)}
def system(prior,post):
 cpu={}
 for i,(a,b) in enumerate(zip(prior['cpu'],post['cpu'],strict=True),1):
  delta=[y-x for x,y in zip(a,b,strict=True)]
  assert len(delta)==8
  cpu.update({f'cpu{i}Ticks':sum(delta),f'cpu{i}Idle':delta[3],f'cpu{i}Steal':delta[7]})
 return dict(load1=prior['load1'],**cpu)
samples=[];segments=[];groups=[];windows=[];markers=[];controls=[]
manifest={'order':{},'bytesByIndex':{},'rawDigests':{},'emptyClockPairUs':{},'platform':{},'checks':{}}
geom=None
for label,order in [('P1','ABBAAB'),('P2','BAABBA'),('D1','ABBA'),('D2','BAAB')]:
 d=raw/label
 data=json.loads((d/'window.json').read_bytes())
 assert data['label']==label and data['order']==order
 assert data['events']==len(order)*21 and len(data['windows'])==len(order)
 common={k:data[k]for k in ['node','v8','three']}
 assert not manifest['platform'] or manifest['platform']==common
 manifest['platform']=common
 manifest['order'][label]=order
 manifest['rawDigests'][label]={p:sha(d/p)for p in ['events.log','window.json']}
 manifest['emptyClockPairUs'][label]=data['clockTest']
 assert not geom or geom==data['geometry']
 geom=data['geometry']
 assert [k for k,_ in geom]==list(range(42,63))
 fragment=(d/'host.mjs').read_text().split('// Appended to the pinned unit host after its digest function.',1)[1]
 fragment='// Appended to the pinned unit host after its digest function.'+fragment
 measured=hashlib.sha256(fragment.encode()).hexdigest()
 oldHost=measured=='42bbca19e864b238f80d7d6e9a297fa1399e04163a64367d298ad992e1771101'
 assert oldHost or measured==sha(Path(__file__).with_name('window.mjs'))
 manifest['rawDigests'][label]['measuredWindow']=measured
 trace=events(d,label,data['events'])
 markers+=trace
 for c in data['controls']:
  controls.append(dict(process=label,**c))
 for w,(side,v) in enumerate(zip(order,data['windows'],strict=True),1):
  assert side==v['side'] and w==v['id'] and v['cold']==(w<=2)
  base=dict(process=label,window=w,side=side,first=int(v['cold']))
  local=[e for e in trace if e['window']==w and e['kind']=='gc']
  assert sum(e['after']for e in local)==1 and local[-1]['op']=='mc'and local[-1]['after']
  windows.append(dict(**base,**memory('start',v['start']),**memory('end',v['end']),**memory('post',v['post']),
   natural=len(local)-1,pauseMs=round(sum(e['pauseMs']for e in local[:-1]),3),allocated=sum(e['allocated']for e in local)))
  for group,g in zip([6,7,8],v['groups'],strict=True):
   assert group==g['group']and g['bytes']==sum(val[0]for k,val in geom if k//7==group)
   assert g['cpu']==round(sum(x['cpu']for x in g['rows']),3)
   groups.append(dict(**base,group=group,byteCount=g['bytes'],cpu=g['cpu'],wall=g['wall'],spanCPU=g['spanCPU'],spanWall=g['spanWall'],
    **memory('start',g['initial']),**memory('end',g['memory']),**system(g['prior'],g['post'])))
   for j,vv in zip(range(group*7,group*7+7),g['rows'],strict=True):
    t=vv['id'];assert vv['j']==j and t==(w-1)*21+j-41
    per=[e for e in trace if e['event']==t]
    counts=Counter(e['kind']for e in per)
    bins=vv['bins'];assert bool(bins)==label.startswith('D')
    m=dict(**base,group=group,event=t,j=j)
    samples.append(dict(**m,**{k:v for k,v in vv.items()if k not in ['id','j','bins']},
     **{k:counts[k]for k in ('gc','compile','compiled','osr','bailout','invalidate')},pauseMs=round(sum(e['pauseMs']for e in per if e['kind']=='gc'),3)))
    if bins:
     # The final global bin in D1 and D2 also accumulated the two post-run controls.
     # Check counts exactly. Preserve those rows and all plain timer samples.
     carry=int(oldHost and j==62 and w==len(order))
     assert bins['samples']==1560*(1+14*carry)
     assert bins['vertices']*28==geom[j-42][1][0]+carry*2*4091724
     assert bins['attrs']==3*(1+14*carry)
     assert bins['allocs']==int(j%7==0 and side=='B')+carry
     segments.append(dict(**m,includesControls=carry,**bins))
assert [len(v)for v in (windows,groups,samples,segments,controls)]==[20,60,420,168,8]
manifest['geometry']=hashlib.sha256(json.dumps(geom,separators=(',',':')).encode()).hexdigest()
manifest['bytesByIndex']={k:b for k,(b,h) in geom}
manifest['checks']=dict(unique=21,allMatched=True,measured=420,retention=56,windows=20,batches=60,segments=168,cleanSegments=sum(1-r["includesControls"]for r in segments),segmentsWithControls=sum(r["includesControls"]for r in segments))
write('tiles.csv',samples);write('segments.csv',segments);write('groups.csv',groups)
write('windows.csv',windows);write('markers.csv',markers)
put('controls.json',controls);put('manifest.json',manifest)
print('Reduced',len(samples),'cells,',len(segments),'detailed cells,',len(markers),'GC and JIT marker rows')
