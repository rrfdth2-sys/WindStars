"""Compare movement observations with the stock Four paths. No timings from instrumented runs."""
from score import *
def verify(root,stage):
 first=stage=='counter'
 assert first or stage=='paired'
 sets={'A':[4],'E':[1]} if first else {'A':[6,7],'E':[1,2]}
 arms={k:json.loads((root/('web'+k)/'proof.json').read_bytes())for k in sets}
 proof=json.loads(Path(__file__).with_name('signal-source.json').read_bytes())
 assert proof['appliesAndReverses']and proof['sourceAfter']==arms['E']['source']
 assert proof['sourceBefore']==arms['A']['source']and proof['patch']==filehash(Path(__file__).with_name('signal.patch'))
 assert arms['E']['flagsAdded']==[proof['flag']]and arms['A']['flagsAdded']==[]
 assert arms['E']['runtime']==arms['A']['runtime']
 for arm,q in arms.items():
  assert q['typecheck']and q['storage']==30 and q['rejected']==6 and q['identicalAssets']==70 and q['entries']==101
  assert q['verified'][-1]=='OK 101 '+q['manifest']
 result=dict(base='63de75b59f15aaf1cebbc80daa60313360e010ab',
    scope='A4 and E1 on different CPUs. Counts and mechanics only.' if first else 'Sequential E1 A6 A7 E2, CPU 8. Real wall clock, shared host. No rendered frames.',
    setup='1 solve per fixed step. Timing pairs are median and nearest-rank P95 in ms. RSS peak covers boot. Wall seconds include 48 settle steps, timing pairs omit them.',
    web=arms,paths={})
 for mode in modes:
  data={a:[load(root,a,mode,i,None if a=='A'else {'walk':0,'rider':48,'tide':84}[mode]) for i in ns]for a,ns in sets.items()}
  a=data['A'][0]; same=public(a)
  for k in ['queries','queriesWithControlAndChecks']:same.pop(k)
  rec=result['paths'][mode]=dict(identical=same,counts=counts(a))
  for tag,rr in data.items():
   info=public(rr[0])
   for r in rr:
    assert {k:public(r)[k]for k in same}==same and public(r)==info
    assert len(r['marks'])==len(a['marks'])
    for row,x,y in zip(r['measurements'],a['measurements'],rr[0]['measurements']):
     assert row[:2]==x[:2]and row[10]==x[10] and row[12:]==x[12:] and row[11]==y[11]<=x[11]
    for ma,mb in zip(a['marks'],r['marks']):
     assert {k:ma[k] for k in ma if k not in ['queries','resident']}=={k:mb[k] for k in mb if k not in ['queries','resident']}
   pooled=sum((r['measurements'][48:]for r in rr),[])
   rec[tag]=dict(runs=[rsum(r)for r in rr],stepQueries=info['queries'],endQueries=info['queriesWithControlAndChecks'],
     totalUpdates=info['updates'],postSettle=rowsummary(pooled))
   if not first:
    rec[tag]['phases']={k:rowsummary([x for x in pooled if x[1]==k]) for k in sorted({x[1]for x in pooled})}
  saved=rec['A']['stepQueries']-rec['E']['stepQueries']
  assert saved>0
  rec['queriesSavedPerRoute']=saved
  rec['percentRemoved']=round(100*saved/rec['A']['stepQueries'],3)
 return result
if __name__=='__main__':print(json.dumps(verify(Path(sys.argv[1]),sys.argv[2]),indent=2))
