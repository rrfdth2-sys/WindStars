"""Compare the first uninterrupted upper-berth runs. Controlled input with no renderer."""
from score import *
from collections import Counter
def readtrace(root,tag):
 p=root/('upper'+tag)/'samples.json';r=json.loads(p.read_bytes());x=r['measurements']
 assert len(x)==r['n'] and r['which']=='trip' and r['n']/60==r['simSeconds']
 assert all(row[0]==i and row[10]==row[12]for i,row in enumerate(x,1))
 d=r['details']
 for y in r['marks']:
  assert y['oldKeys']==8 and y['owned']==7784 and y['buffers']==[True,True] and y['held'] and not y['retired']
  assert y['vehicles']==5 and y['lifts']==2 and y['bodies']==627
 r['sha']=filehash(p)
 return r
def trim(r):
 runs=rsum(r)
 rows=r['measurements'];m=r['marks']
 runs.update(buildsInTicks=sum(x[12]for x in rows),queriesInTicks=sum(x[11]for x in rows),
   buildsInLastMark=m[-1]['full'],queriesInLastMark=m[-1]['queries'],
   perPhase={k:rowsummary([x for x in rows if x[1]==k])for k in sorted(set(x[1]for x in rows if x[1]!='settle'))})
 return runs
def audit(root):
 a,e=[readtrace(root,k)for k in ('A','E')]
 for key in ('n','course','actions','simSeconds','interlocks','details','which'):
  assert a[key]==e[key],key
 assert len(a['marks'])==len(e['marks'])
 for x,y in zip(a['measurements'],e['measurements']):
  assert x[:2]==y[:2] and x[10]==y[10] and x[12:]==y[12:],x[0]
  assert x[11]>=y[11],x[0]
 for x,y in zip(a['marks'],e['marks']):
  assert {k:v for k,v in x.items() if k not in ('resident','queries')}=={k:v for k,v in y.items() if k not in ('resident','queries')},x['label']
 t=a['details'];last=a['marks'][-1]
 status=t.get('completed')and not t['violations'] and last['n']==a['n'] and last['label']=='held' and t['returnErrorM']<.1 and t['excursionM']>.5 and t['topM']>50 and t['moving']>2500 and t['maxMovingWithPin']==0
 def segment(r):
  top=t['endCall'];rows=r['measurements'][:top]
  return dict(n=len(rows),stepQueries=sum(x[11]for x in rows),indexUpdates=sum(x[12]for x in rows),
   simulatedSeconds=round(top/60,6),perTickAfterSettle=rowsummary(rows[48:]))
 def span(j):
  v=[row[j] for row in a['measurements']]
  return [min(v),max(v)]
 out=dict(base='63de75b59f15aaf1cebbc80daa60313360e010ab',method='Single E and A, production simulation with native DOM adapter. No rendered frames. Elapsed from first tick through last observation. Millisecond pairs are median and nearest-rank P95 after 48 settle steps.',
   status='NATIVE_INPUT_COMPLETE' if status else 'HOLD',solvesEach=a['n'],simulatedSecondsEach=round(a['simSeconds'],6),
   details=t,order=a['actions'],course=a['course'],interlockTrace=a['interlocks'],oldKeys=8,guards=[True,True],vehicleCount=5,liftCount=2,
   totalRange=span(13),activeForgeRange=span(14),maskedRange=span(15),enabledAtMarks=[min(q['enabled']for q in a['marks']),max(q['enabled']for q in a['marks'])],
   extraCollidersAtMarks=max(q['unobserved']for q in a['marks']),marks=[dict(step=x['n'],label=x['label'],stock=x['pos'][-1][1:3],lock=x['lock'],call=x['call'],
     total=x['total'],enabled=x['enabled'],full=x['full'],queriesA=x['queries'],queriesE=y['queries'])for x,y in zip(a['marks'],e['marks'])],
   A=trim(a),E=trim(e))
 out['untilUpperArrival']={k:segment(r)for k,r in [('A',a),('E',e)]}
 mark={m['label']:m for m in a['marks']}
 arrive=mark.get('upper-arrival')
 proofs=[m[1] for m in t['phases']]
 out['upperServiceCompleted']=bool(arrive and not arrive['call'][0] and not arrive['call'][1] and arrive['pos'][-1][2]==0
    and arrive['pos'][6]=='walk' and arrive['pos'][8]=='m02.silver-ridge.a'and t['topM']>50 and t['moving']>0
    and t['maxMovingWithPin']==0 and t['westRead']>0 and 'lift/transfer' in proofs and 'upper/dock'in proofs
    and not set(t['violations'])-{'reverse and brake','returned to platform'})
 out['riderBoardedAndMoved']=bool('onboard'in mark and 'outbound'in mark and mark['onboard']['pos'][5] and mark['outbound']['pos'][5]
    and mark['outbound']['pos'][-1][2]<0)
 out['perArmTimingCaveat']='Sequential low-priority native runs, with other jobs and different GPU load. Do not infer causal gains from elapsed time.'
 out['percentSaved']=round(100*(1-out['E']['queriesInTicks']/out['A']['queriesInTicks']),4)
 return out
if __name__=='__main__':print(json.dumps(audit(Path(sys.argv[1])),indent=2))
