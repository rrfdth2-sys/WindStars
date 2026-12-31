"""Recover the candidate evidence from independent native A and live B dispatches."""
import sys,json,hashlib,csv,io,re
from pathlib import Path
from collections import Counter,defaultdict
assert __debug__
def read(p):return json.loads(Path(p).read_bytes())
def sha(b):return hashlib.sha256(b).hexdigest()
def enc(v):return json.dumps(v,separators=(',',':'),ensure_ascii=False)
def digest(v):return sha(enc(v).encode())
def save(d,k,v):
 b=v if isinstance(v,str)else json.dumps(v,ensure_ascii=False,indent=1)+'\n'
 with (d/k).open('xb')as f:f.write(b.encode())
def table(rows):
 s=io.StringIO();csv.writer(s,lineterminator='\n').writerows(rows);return s.getvalue()
def norm(rows):
 return [enc([v for i,v in enumerate(x)if i not in (1,4,6)])for x in rows]
def totals(rows):
 return [len(rows),sum(x[14] for x in rows),len(set(x[1]for x in rows))]
passes=['main','mirror','shadow','grade']
target='cc0/CommonTree_1/CommonTree_1/'
def clean(x):
 return {k:v for k,v in x.items()if k not in ('id','stamp','decision','before')}
def rail(rows):
 out={}
 for k in passes:
  q=[x for x in rows if x[2] and x[2][0].startswith('m02.ridge-tide')and x[0]==k]
  if k in ['shadow','grade']:assert not q;continue
  def pairs(a):return Counter((x[4],x[6])for x in a if not x[17])
  sets=pairs(q).most_common()
  assert [n for _,n in sets[:7]]==[144,112,104,66,42,28,16]
  head=[]
  for (g,m),n in sets[:6]:
   a=[x for x in q if not x[17]and x[4]==g and x[6]==m]
   assert all(x[5]=='BoxGeometry'and x[8:17]==['MeshLambertMaterial',False,0,0,36,1,12,False,False]for x in a)
   names=[x[2][-1]for x in a]
   if n==112:
    assert all(re.search(r'\.foot\.\d+$',p)for p in names)
    assert sum('.sill.'in p for p in names)==104 and sum('.board.'in p for p in names)==8
   elif n==104:assert all(re.search(r'\.sill\.\d+\.[lr]$',p)for p in names)
   else:assert names==['m02.ridge-tide']*n
   head.append(dict(count=n,slot=[g,m],root=a[0][2][0],names=digest(sorted(names))))
  out[k]=dict(calls=len(q),triangles=sum(x[14]for x in q),instanced=sum(x[17]for x in q),
   transparent=sum(x[9]for x in q),roots=dict(sorted(Counter(x[2][0]for x in q).items())),largestNonInstanced=head,nextGroup=sets[6][1])
 assert out['main']==out['mirror']
 return out
def run(prev,trial,d):
 a=read(prev);b=read(trial)
 assert a['m']==b['m'] and a['pins']==b['pins'] and b['m']['mode']=='A'
 assert b['known']==198 and b['restored']
 assert len(a['log'])==len(b['log'])==37 and len(a['frames'])==len(b['frames'])==9
 events=[['render','Acalls','Bcalls','Atri','Btri','candidates','kept','default','out','triOut','points']]
 for i,(x,y)in enumerate(zip(a['log'],b['log'])):
  assert x['calls']==y['calls']+y['skipped'] and x['triangles']==y['triangles']+y['avoided']
  assert y['attempts']==y['kept']+y['skipped']and y['unknown']==0
  assert x['lines']==y['lines']==0 and x['points']==y['points']
  events.append([i,x['calls'],y['calls'],x['triangles'],y['triangles'],y['attempts'],y['kept'],y['unknown'],y['skipped'],y['avoided'],y['points']])
 stats=dict(rawA=sha(prev.read_bytes()),rawB=sha(trial.read_bytes()),build=b['m'],known=b['known'],restored=b['restored'],views=[])
 decisions=[['view','pass','key','part','n','triangles','decision','preIndex','keptIndex','minimumSeparationMm','vertexChecks']]
 for i,(x,y)in enumerate(zip(a['frames'],b['frames'])):
  assert all(x[k]==y[k]for k in x if k not in ['draw','proof','totals'])
  assert x['ground']and x['buffers']==[True,True]and x['quality']==2 and x['resolution']==1
  assert len(x['draw'])==y['offered']==len(y['commands'])and len(y['draw'])==len(y['post'])
  assert all(k==0 and v>=0 for _,k,v in y['nativeEmpty'])
  for z in [x,y]:
   assert [z['totals'][k]for k in ('calls','triangles')]==totals(z['draw'])[:2]
  lost={(v['pass'],v['id'])for v in x['proof'] if v['whole']}
  removed=set(y['removed'])
  assert len(removed)==len(lost)==len(y['removed'])
  post=[v for j,v in enumerate(y['commands'])if j not in removed]
  assert post==y['post'] and y['hash']==dict(pre=digest(y['commands']),expected=digest(post),actual=digest(y['post']))
  assert all([a1[0],a1[1],a1[4]]==b1[:3]for a1,b1 in zip(y['draw'],post))
  assert len(y['proof'])==len(x['proof'])
  for v,w in zip(x['proof'],y['proof']):
   assert clean(v)==clean(w)and not w['why']
   j=w['before'];p=w['pass'];skip=w['decision']>0
   assert abs(w['decision'])==1+passes.index(p) and skip==w['whole']==(j in removed)
   assert y['commands'][j][:2]==[p,w['id']]
   dest=''if skip else j-sum(k<j for k in removed)
   if not skip:assert post[dest]==y['commands'][j]
   decisions.append([x['label'],p,w['key'],w['part'],w['n'],w['tris'],w['decision'],j,dest,min(w['marginMm']),sum(t[2]for t in w.get('proofs',[]))])
  assert removed=={w['before']for w in y['proof']if w['whole']}
  actual=[(v[0],v[1])for v in y['draw'] if v[2]and v[2][-1].startswith(target)]
  assert actual==[(v['pass'],v['id'])for v in y['proof'] if not v['whole']]
  expected=[v for v in x['draw']if(v[0],v[1])not in lost]
  e=norm(expected);a2=norm(y['draw'])
  assert Counter(e)==Counter(a2)
  record={k:x[k]for k in ['label','n','p','queries','quality','resolution','buffers','nodes','ground']}
  record.update(poses=digest([x['cameras'],x['planes']]),commands=y['hash'],nativeEmpty=len(y['nativeEmpty']),
    normalizedExpected=digest(sorted(e)),normalizedActual=digest(sorted(a2)),otherOrderPositions=sum(v!=w for v,w in zip(e,a2)))
  record['channels']={p:[totals([v for v in z['draw']if v[0]==p or p=='all']) for z in [x,y]]for p in passes+['all']}
  stats['views'].append(record)
  if x['label']=='meadow60':
   check=rail(y['draw']);old=rail(x['draw'])
   for k in old:
    for pair,other in zip(old[k]['largestNonInstanced'],check[k]['largestNonInstanced']):
     assert all(pair[j]==other[j]for j in ['root','count','names'])
    assert all(old[k][j]==check[k][j]for j in old[k]if j!='largestNonInstanced')
   save(d,'rail.json',check)
 save(d,'views.json',stats)
 save(d,'decisions.csv',table(decisions));save(d,'events.csv',table(events))
if __name__=='__main__':run(*(Path(x).resolve()for x in sys.argv[1:]))
