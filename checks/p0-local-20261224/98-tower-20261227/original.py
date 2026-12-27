"""The interrupted 69 entry is a prefix. There is no A pixel cache after its forced stop."""
from analyze import *
import records
def original(tagged):
 rows0=rows(tagged,'frame')
 header=rows(tagged,'begin')[0]
 assert header['expected']==read('inputs.json')['original'] and header['launcherHash']==read('inputs.json')['launcher69']
 assert header['offline'] and header['fresh'] and header['empty'] and header['nodes']==14663 and not rows(tagged,'end')
 assert len(rows0)==11 and [r['tag'] for r in rows0]==['meadow','still','right','left','back','walk','night','high','high-ridge-cut','high-ridge-down','high-ridge-up']
 index={i:(m,b,o) for i,m,b,o in header['fixed']}
 assert len(index)==274 and sum(x[2] for x in index.values())==12
 table=[];rep={(x['tag'],x['k']):x for x in read('replay.json')['rows']}
 for row in rows0:
  t=row['trace']
  assert t['tri']==sum(row[k]['tri'] for k in allpasses) and t['draw']==sum(row[k]['draw'] for k in allpasses)
  assert t['steps']==t['solverCalls']==6 and t['active']==106 and t['pins'] and not t['fallback']
  for k in lanes:
   p=row[k];ids=validate_lane('A',p,index)
   if not p['draw']:continue
   assert p['target'][2:4]==[row['images'][k]['width'],row['images'][k]['height']]
   if k!='shadow':
    assert p['state']['active']==274
    target=rep.get((row['tag'].removeprefix('high-'),k))
    if target:assert target['order']==digest(compact(ids))
   pred=expected(p['runs'],index)
   table.append(dict(tag=row['tag'],camera='diagnostic' if row['pose'] else 'game',q=row['settings'][0],lane=k,draw=p['draw'],tri=p['tri'],
     members=len(ids),modeledRuns=len(pred),moving=len(p['motion']),bands=sorted({index[x][1] for x in ids}),target=p['target']))
 return table
def historical(path):
 old=records.here
 try:
  records.here=Path(path)
  assert read('control.raw.json')['sha256']=='cf5f6ae6832c446f882f93d614873dd8531b8d6a21f600b0643947196daa2c53'
  ctl=unpack('control')
 finally:records.here=old
 header=rows(ctl,'begin')[0];a=unpack('initial');base=rows(a,'begin')[0]
 checks=['entry','expected','launcherHash','browser','gpu','view','fresh','offline','nodes','shaft']
 assert all(header[k]==([base[k]] if k=='shaft' else base[k]) for k in checks)
 out=[]
 for f,p in zip(rows(a,'frame')[:8],rows(ctl,'frame')[:8]):
  assert [f[k] for k in ['tag','input','actor','settings','pose']]==[p[k] for k in ['tag','input','actor','settings','pose']]
  for k in lanes:
   l,r=f[k],p[k]
   assert (l['draw'],l['tri'])==(r['draw'],r['tri'])
   assert l['camera'][:16]+l['camera'][32:32+len(r['camera'])-16]==r['camera']
   assert [v[-1][0]for v in l['runs']]==[v[0] for v in r['rows']if v[1]=='shaft-steel']
   u=p['images'][k];v=f['images'][k];equal=u['sha']==v['sha']
   assert (u['width'],u['height'])==(v['width'],v['height'])
   out.append(dict(tag=f['tag'],lane=k,prior=u['sha'],current=v['sha'],same=equal,changedPixels=None if not equal else 0))
 return dict(archive='6718e587fc8151fc0d2213e876f1d6ae92705921',origin='96 control and 98 interrupted original prefix. Separate browser sessions. Different instrumentation. No retained pixels.',matches=checks,targets=out)
def check():
 builds()
 a=unpack('initial');table=original(a)
 x=read('original-aa.json')
 assert len(table)==30 and len(x['targets'])==24
 known={(f['tag'],k):f['images'][k]['sha']for f in rows(a,'frame')[:8]for k in lanes}
 assert {(o['tag'],o['lane']):o['current']for o in x['targets']}==known
 for o in x['targets']:
  assert o['same']==(o['prior']==o['current']) and o['changedPixels']==(0 if o['same'] else None)
 assert [o['lane'] for o in x['targets']if not o['same']]==['mirror']*6
 v=read('vertex.json')
 assert v['faultDetected'] and v['vertices']==158076==count('vertices',v['passes'])
 assert v['differentFloats']==0 and v['vertexA']!=v['vertexB'] and len(v['outputs'])==5
 rep={(x['tag'],x['k']):x for x in read('replay.json')['rows']if x['packed']}
 assert len(rep)==len(v['passes'])==24
 for p in v['passes']:
  q=rep[(p['tag'],p['lane'])]
  assert q['batches']==p['instanced'] and q['packed']==p['singles'] and p['vertices']==36*p['singles']
  assert p['A']==p['B'] and not p['differentFloats']
 print('A prefix',len(table),'targets; historical A/A mirror mismatches 6/8; vertex outputs',v['vertices']*15)
 return table
if __name__=='__main__':
 if len(sys.argv)>1:jsonout('original-aa.json',historical(sys.argv[1]),(here/'original-aa.json').exists())
 jsonout('initial-summary.json',check(),(here/'initial-summary.json').exists())
