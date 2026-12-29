"""Reconstruct each guard decision from observed pre-padding inputs. No game writes."""
import csv,json,math,statistics,sys
from pathlib import Path
assert __debug__
def read(path):return json.loads(path.read_bytes())
def swept(a,pad=0):
 return [min(a[k],a[k+3])-a[6]-pad for k in range(3)]+[max(a[k],a[k+3])+a[6]+pad for k in range(3)]
def margins(b,prev):return [b[k]-prev[k]for k in range(3)]+[prev[k]-b[k]for k in range(3,6)]
def cross(a,b):return all(a[k]<=b[k+3]and b[k]<=a[k+3]for k in range(3))
def cells(b):
 q=[math.floor(v/6)for v in b]
 return q,math.prod(q[k+3]-q[k]+1 for k in range(3))
def contains(q,k):return all(q[i]<=k[i]<=q[i+3] for i in range(3))
def summarize(root,ref,out):
 data=read(root/'trace/trace.json')
 orig=read(ref/'r3/source.json')
 probe=read(root/'trace/source.json')
 for k in ['states','marks','calls']:assert orig[k]==probe[k]
 meta=data['meta'];frames=data['frames'];keys=[list(map(int,k.split(',')))for k in meta['keys']]
 halos=[i['min']+i['max']for i in meta['pinHalos']]
 assert meta['cell']==6 and len(keys)==932 and len(meta['bounds'])==7784 and len(frames)==121
 last=frames[48];assert last['plan']
 rows=[];totals=[];tags=[];schedule=[];actors=set()
 for n,d in enumerate(frames[49:],49):
  assert d['n']==n and d['ok']and d['exact']and not d['fault']and d['bounded']and d['priorBounded']
  assert d['version']==9 and d['epoch']==1 and d['names']==last['names'] and len(d['inputs'])==45
  assert d['active']==106 and d['changes']==0 and d['held']==last['held'] and d['live']==last['live']
  assert len(d['held'])==29 and len(d['live'])==14
  misses=[];changed=[];raw=0;occupied=0;triggerMask=[]
  for i,(a,old,prev) in enumerate(zip(d['inputs'],d['previous'],last['inputs'],strict=True)):
   assert old==swept(prev,1)
   name=d['names'][i][0]
   if a!=prev:changed.append(name)
   m=margins(swept(a),old)
   expired=min(m)<0 or max(m)>4
   if expired:
    assert isinstance(name,int) and not(min(m)<0 and max(m)>4)
    misses.append(i)
   if i==0:
    playerSlack=min(m);playerDrift=math.dist(a[:3],prev[:3]);continue
   if not d['plan']:continue
   b=swept(a,1);q,count=cells(b)
   assert count<=8192
   raw+=count;hits=sum(contains(q,k)for k in keys);occupied+=hits
   if expired:
    assert not hits and not any(cross(b,x)or cross(old,x)for x in meta['bounds']+halos)
    v0=last['speeds'][i][0];v1=d['speeds'][i][0]
    word='expand' if min(m)<0 else 'retire'
    assert (v1>v0)==(word=='expand')
    actors.add(name);triggerMask.append(str(name))
    fmt=lambda x:f'{x:.6f}'
    s=min(m)if word=='expand'else max(m)
    rows.append([n,n-48,last['n'],name,word,'xyzXYZ'[m.index(s)],*map(fmt,[min(m),max(m),v0,v1,a[6]-prev[6],math.dist(a[:3],prev[:3]),playerDrift,playerSlack]),hits])
  assert bool(d['plan'])==bool(misses)
  assert all(isinstance(k,int)or k=='player' for k in changed)
  if misses:
   p=d['plan'];assert not p['fallback']and p['halos']==[False,False]and p['handles']==last['plan']['handles'] and len(p['handles'])==47
   assert occupied==30
   tag=rows[-1][4];assert len({r[4]for r in rows if r[0]==n})==1
   tags.append(tag);totals.append(raw)
   schedule.append([n,last['n'],tag,'+'.join(triggerMask),len(changed),raw,occupied,len(p['handles']),len(d['held']),len(d['live']),d['active']])
   last=d
 assert actors=={0,1,2,4}and tags.count('expand')==17 and tags.count('retire')==5
 for name,h,data in [('triggers','tick sample_tick prior_tick prop cause face min_margin_m max_margin_m prior_mps current_mps delta_radius_m center_shift_m player_shift_m player_min_margin_m prop_cells_hit',rows),
                     ('schedule','tick prior_tick cause props changed_inputs dense_per_pass occupied_per_pass selected held live active',schedule)]:
  with(out/(name+'.csv')).open('w')as f:
   w=csv.writer(f,lineterminator='\n');w.writerow(h.split());w.writerows(data)
 print(len(rows),len(tags),min(totals),statistics.median(totals),max(totals),sum(totals),2*sum(totals),sum(x[6]for x in schedule))
 return {r[0]for r in schedule}
if __name__=='__main__':summarize(*map(Path,sys.argv[1:]))
