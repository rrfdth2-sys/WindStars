"""Reduce only the measured, no-raster world; public data never includes full scene transforms."""
from pathlib import Path
from collections import Counter,defaultdict
import hashlib,json,csv,sys,math,itertools
assert __debug__
src,out=map(Path,sys.argv[1:])
here=Path(__file__).resolve().parent
out.mkdir(exist_ok=True)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def js(p):return json.loads(p.read_bytes())
def dump(name,o): (out/name).write_text(json.dumps(o,ensure_ascii=False,separators=(',',':'))+'\n')
def table(name,header,rows):
 with (out/name).open('w',newline='') as f:
  w=csv.writer(f,lineterminator='\n');w.writerow(header.split());w.writerows(rows)
a=js(src/'list.json');b=js(src/'batched.json');s=js(src/'witness.json')
lease=js(src/'web/lease.json')
assert a['m']==b['m']==s['m'] and a['pins']==b['pins']==s['pins']
assert lease['web']==a['m']['raw'] and lease['source']==a['m']['source']
assert s['check']['disposed'] and s['probes']==1
for k,x in lease['drivers'].items():assert sha(here/k)==x
d=s['items'];tri=[];profile=[];seen=[];pre=[];coverage=[];owners=[];order=[];passes=[];raw=[]
names=['m02.return.foothill.s43.turnout','m02.ridge-tide','m02.ridge-tide.exchange.physical-lab','m02.lift-field.manual','m02.jade-west-return.forge']
def root(i):
 owner=(i['chain']or [''])[0]
 return owner if owner in names else 'other'
fixed={i['slot']:i for i in d.values() if i.get('slot',9999)<786}
assert len(fixed)==786
def band(j):return 0 if j<294 else 1 if j<546 else 2
def part(j):return ((j-[0,294,546][band(j)])//[49,42,40][band(j)])%3
for j,t in fixed.items():
 assert t['tint']==[0x516b74,0x718992,0xc1d4d3][part(j)] and t['scale'][1:]==[[.024,.105],[.062,.038],[.032,.077]][part(j)]
 assert t['kind']=='Mesh' and t['type']=='MeshLambertMaterial' and not any(t[k] for k in ['inst','trans','group','cast','receive','custom']) and t['layer']==1 and t['frustum']
 assert t['key']=='onBeforeCompile(){}'
assert len({i['geo'] for i in fixed.values()})==1 and len({i['m']for i in fixed.values()})==3
assert not any('slot'in d[str(o)] and d[str(o)]['slot']<786 for o in s['moved'])
for i in range(3):
 ar=[t for j,t in fixed.items() if band(j)==i]
 profile.append(dict(source=['stock','main','west'][i],slots=len(ar),centerExtents=[round(max(v)-min(v),4)for v in zip(*(x['pos']for x in ar))],profiles=[sum(part(k)==p and band(k)==i for k in fixed)for p in range(3)]))
for u,v in zip(a['frames'],b['frames'],strict=True):
 assert [u[k] for k in ['label','cameras','queries','n','p','buffers','quality','resolution']]==[v[k]for k in ['label','cameras','queries','n','p','buffers','quality','resolution']]
 assert len(u['draw'])==len(v['expanded'])
 diff=[(i,j) for i,j in zip(u['draw'],v['expanded']) if i!=j]
 pre.append([u['label'],u['n'],u['totals']['calls'],v['totals']['calls'],u['totals']['triangles'],v['totals']['triangles'],len(diff),sum('slot'in a['items'][str(i[1])] for i,j in diff),u['queries']])
def expected(rows):
 def key(i):
  z=i.get('slot',9999)
  return (band(z),part(z),i['m']) if z<786 else None
 runs=[]
 for k,g in itertools.groupby(rows,key):
  if k is not None:
   x=[v['slot'] for v in g]
   for i in range(0,len(x),16):
    if len(x[i:i+16])>1:runs.append([*k[:2],*x[i:i+16]])
 return runs
for f in s['frames']:
 label=f['label']
 assert f['ground'] and f['buffers']==[True,True] and f['quality']==2 and f['resolution']==1
 assert sum(p['triplet'][0]['draw'][0]for p in f['same'])==f['totals']['calls']
 assert sum(p['triplet'][0]['draw'][1]for p in f['same'])==f['totals']['triangles']
 new=sum(p['triplet'][1]['draw'][0]for p in f['same'])
 coverage.append([label,f['n'],f['queries'],*f['p'],int(f['ground']),int(all(f['buffers'])),f['quality'],f['resolution'],f['totals']['calls'],new,f['totals']['triangles']])
 for phase in ['main','mirror','shadow','grade']:
  entries=[(d[str(i)],t,n)for p,i,t,n in f['draw']if p==phase]
  rows=[x[0]for x in entries]
  slotrows=[x for x in rows if 'slot'in x]
  assert all(t==12 and n==1 for i,t,n in entries if 'slot'in i)
  pats=expected(rows)
  count=sum(len(r)-3 for r in pats)
  passes.append([label,phase,len(rows),len(rows)-count,sum(t for i,t,n in entries),sum(i['inst']for i in rows),sum(i['trans']for i in rows),len(slotrows),sum(i['slot']<786 for i in slotrows),len(pats),count])
  if phase in ['main','mirror']:
   for ordinal,i in enumerate(rows):
    if 'slot'in i:order.append([label,phase,ordinal,i['slot']])
   for name in names+['other']:
    group=[t for t in rows if root(t)==name]
    if group:
     pairs=Counter((t['parent'],t['geo'],t['m'],t['cast'],t['receive'],t['layer'])for t in group if t['mesh'] and not(t['inst'] or t['trans'] or t['group']))
     owners.append([label,phase,name,len(group),sum(x['inst'] for x in group),sum(pairs.values()),*([v for k,v in pairs.most_common(3)]+[0,0,0])[:3]])
  if phase=='shadow':
   assert len(slotrows)==0
   continue
  w=next((p for p in f['same']if p['pass']==phase),None)
  if not w:
   assert not rows
   continue
  assert all(p[0]==phase for p in w['runs'])
  assert pats==[r[1:3]+r[4:] for r in w['runs']]
  assert w['triplet'][1]['counts'][3]==count
  assert w['triplet'][1]['counts'][0]==sum(i['slot']<786 for i in slotrows)
  raw.append(dict(label=label,camera=f['cameras'][phase],**w))
table('stations.csv','view steps queries x y z grounded buffers quality scale A B triangles',coverage)
table('passes.csv','view pass A B triangles instanced transparent root993 static786 batches saved',passes)
table('owners.csv','view pass family all instanced opaqueOrdinary largestPair pair2 pair3',owners)
table('preflight.csv','view steps A B Atri Btri changedOrdinals s43Changed cumulativeQueries',pre)
# Store sorted ordinal and source slot for every active view, including non-target members.
compact=[]
for (k,p),gg in itertools.groupby(order,lambda row:tuple(row[:2])):
 ar=list(gg);compact.append([k,p,[[x[2],x[3]]for x in ar]])
dump('source-order.json',compact)
dump('same-frame.json',raw)
dump('lease.json',lease)
pins={k:sha(src/k)for k in ('list.json','batched.json','witness.json','web/lease.json')}
dump('pins.json',dict(build=s['m'],three=s['pins'],guard=s['check'],sourceGroups=profile,raw=pins,node='24.24.0',GL='NOT RUN',decision='HOLD / OFF'))
print(coverage);print(profile)
