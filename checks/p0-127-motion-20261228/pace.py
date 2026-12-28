"""Use existing clock and UTC stamps only. No new replay, interpolation,
P95-to-FPS conversion, extrapolation to a GPU or screen refresh estimate."""
from pathlib import Path
from datetime import datetime
import sys,json,hashlib,math
from verify import sha,digest,j,stats
from web_export import bench,BASE,KONLY,CAND
assert __debug__
def stamp(s):return datetime.fromisoformat(s.replace('Z','+00:00'))
def speed(start,end,steps,frames=None,seconds=None):
 elapsed=round(seconds if seconds is not None else (stamp(end)-stamp(start)).total_seconds(),3)
 assert elapsed>0 and steps>0
 simulated=steps/60
 return dict(start=start,end=end,seconds=elapsed,steps=steps,simulatedS=round(simulated,6),
             simulatedSPerWallS=round(simulated/elapsed,6),solvesPerWallS=round(steps/elapsed,4),
             renderedFrames=frames,observedFPS=None if frames is None else round(frames/elapsed,6))
def browser(d,reference):
 h=j(d/'report.json');data=(d/'frames.jsonl').read_bytes()
 assert h['status']=='CAPTURED'and h['mode']in ('full','brakeWest')and not h['errors']
 assert h['web']==reference['web']and sha(data)==reference['rawHash']
 assert h['start']==reference['start']and h['end']==reference['end']
 rows=list(map(json.loads,data.splitlines()));by={q['n']:q for q in rows}
 assert len(rows)==h['count'] and list(by)==list(range(12,rows[-1]['n']+1,6))
 for q in rows:assert q['fixed']==q['solves']==6 and q['quality']==2 and q['shadow']and not q['auto']
 log=(d/(h['mode']+'.log')).read_bytes()
 marks={}
 for line in log.decode().splitlines():
  if not line.startswith(h['mode']+' '):continue
  words=line.split();n=int(words[2]);tag=words[1]
  assert (by[n]['tag']or'progress')==tag and n not in marks
  assert stamp(h['start'])<=stamp(words[-1])<=stamp(h['end'])
  marks[n]=words[-1]
 assert list(marks)==[q['n']for i,q in enumerate(rows,1)if q['tag']or i==1 or i%24==0]
 keys=list(marks);assert keys[0]==12 and keys[-1]==rows[-1]['n']
 def segment(a,b):
  kept=[by[n]for n in range(a+6,b+1,6)]
  steps=sum(r['solves']for r in kept)
  assert steps==b-a and len(kept)==by[b]['frame']-by[a]['frame']
  out=speed(marks[a],marks[b],steps,len(kept))
  out.update(after=a,through=b,captures=sum(bool(r['tag'])for r in kept))
  return out
 # Timestamps are emitted after each marked frame. Use all and only the
 # adjacent complete intervals without a readback in the open-left span.
 chosen=[];plain=[]
 for a,b in zip(keys,keys[1:]):
  q=segment(a,b)
  if q['captures']:continue
  chosen.append(q);plain.extend(by[n]for n in range(a+6,b+1,6))
 assert len(chosen)>0 and len(plain)==len({q['n']for q in plain})and not any(q['tag']for q in plain)
 total=speed(None,None,6*len(plain),len(plain),sum(v['seconds']for v in chosen))
 total.update(boundaries=[[s['after'],s['through'],s['seconds']]for s in chosen],timing=bench(plain))
 body=segment(keys[0],keys[-1])
 own=bench([q for q in rows if q['n']>=48 and not q['tag']])
 assert own==reference['windowNoPhoto']
 return dict(web=h['web'],route=h['mode'],logged=body,noCaptureIntervals=total,windowNoPhoto=own,
             initThroughEndS=round((stamp(h['end'])-stamp(h['start'])).total_seconds(),3),
             rawHash=sha(data),logSHA=sha(log),marksHash=digest(marks))
def native(d,h,readRows=False):
 r=j(d/'complete.local.json')
 n=r['ticks']
 assert n==r['reads']['checked']==r['end']['steps']and not r['reads']['bufferFailures']and not r['pauses']
 assert r['probe']['quality']==2 and not r['contacts'] and h['source']==r['source'] and r['reads']['rawHash']==h['rawHash']
 record=speed(r['started'],r['end']['utc'],n)
 assert n==h.get('steps',n)
 if readRows:
  check=hashlib.sha256();cpu=[];wall=[];solve=[];indexes=[]
  session=r['session67'];assert session['started']==r['started']
  pauses={q['n']:q for q in session['pauses']}
  assert len(pauses)==len(session['pauses'])
  for p in sorted(d.glob('steps-*.local.jsonl')):
   with p.open('rb')as f:
    for line in f:
     check.update(line)
     row=json.loads(line)
     assert row['steps']==row['solves']==row['n']==len(cpu)+1
     if row['n'] in pauses:
      q=pauses[row['n']]
      assert q['snapshotSHA']==q['resumedSHA'] and q['rawSHA']==check.hexdigest()
      assert stamp(r['started'])<=stamp(q['at'])<stamp(q['resume'])<=stamp(r['end']['utc'])
     indexes.append(row['fullIndexes'])
     wall.append(round(1000*row['time'][0]));cpu.append(round(1000*row['time'][1]));solve.append(round(1000*row['time'][2]))
  assert len(cpu)==n and check.hexdigest()==h['rawHash']
  assert indexes[0]==1 and all(y>=x for x,y in zip(indexes,indexes[1:]))
  assert all(1<=i<=n for i in pauses)
  held=round(sum((stamp(q['resume'])-stamp(q['at'])).total_seconds()for q in pauses.values()),3)
  record.update(heldS=held,pauses=[{k:q[k]for k in ['n','at','resume','rawSHA','snapshotSHA','resumedSHA']}for q in pauses.values()],
                excludingHold=speed(None,None,n,seconds=record['seconds']-held),
                firstAndLastIndexCounter=[indexes[0],indexes[-1]],indexDeltaAfterFirst=indexes[-1]-indexes[0])
  timing=dict(sim=stats(cpu),simWall=stats(wall),worldStepWall=stats(solve))
  # One counter snapshot before draw per actual step, including host probes.
  # Step one has no earlier snapshot. Do not assume an initial counter value.
  periods=[('toCoach',1,666),('coach',667,4138),('transfer',4139,7134),
           ('summon',7135,17405),('board',17406,17455),('TideBack',17456,27983),('exit',27935,27983)]
  assert n==periods[-1][-1] and all(x[2]+1==y[1]for x,y in zip(periods[:-2],periods[1:-1]))
  record['phases']={k:dict(first=i,last=z,sim=stats(cpu[i-1:z]),simWall=stats(wall[i-1:z]),
      deltaAfter=max(1,i-1),indexDelta=indexes[z-1]-indexes[max(0,i-2)])for k,i,z in periods}
  assert sum(record['phases'][k]['indexDelta']for k,i,z in periods[:-1])==record['indexDeltaAfterFirst']
 else:
  assert h['all']['n']==n
  timing={k:h['all'][k] for k in ['sim','simWall','simPlusUI','worldStep']}
 record.update(source=h['source'],trace=h['rawHash'],timing=timing,
               hostTotalS=h.get('durationS'),builds=h.get('builds'),queries=h.get('queries'),direct=h.get('direct'))
 return record
def previous(dest,evidence,root):
 w=j(evidence/'west.json');full=j(evidence/'full-baseline.json')
 a=browser(root/'westA',w['base']);b=browser(root/'westKF',w['candidate']);c=browser(root/'fullA',full['run'])
 assert [a['web'],b['web'],c['web']]==[BASE,CAND,BASE]
 assert [s[:2]for s in a['noCaptureIntervals']['boundaries']]==[s[:2]for s in b['noCaptureIntervals']['boundaries']]==[[210,294],[420,438]]
 assert a['logged']['steps']==b['logged']['steps']==558
 source=j(evidence/'course.json')['runs']
 assert len({v['inputs']for v in source})==1 and len({v['post']for v in source})==1
 coarse={m['lane']:native(root/m['lane'],m)for m in source}
 assert all(r['steps']==20897 for r in coarse.values())
 runs=j(evidence/'short-final.json')['runs']
 whole={}
 for r in runs:
  p=root/'matrix1'/r['lane']
  meta=j(p/'meta.json')
  assert not meta['code'] and r['start']==meta['start']and r['end']==meta['end']and meta['source']==r['source']
  assert r['all']['n']==433 and r['quality']==2 and r['states']==runs[0]['states']
  elapsed=meta['end']-meta['start']
  assert round(elapsed,3)==r['durationS']
  whole[r['lane']]=speed(meta['start'],meta['end'],433,seconds=elapsed)
 print('WEST',a['logged'],b['logged'],'noncapture',a['noCaptureIntervals']['observedFPS'],b['noCaptureIntervals']['observedFPS'])
 print('FULL',c['logged'])
 print('M02-65',[(k,r['seconds'],r['simulatedSPerWallS'])for k,r in coarse.items()])
 payload=dict(notes=['Each simulation step is 1/60 s. Native records have no rendered frames. Null FPS means not measured.',
  'Web uses controlled 100 ms callbacks and real UTC wall intervals. These are completed callbacks, not presentation timestamps or device FPS. Marked intervals are open on the left and closed on the right.',
  'logged includes screenshot overhead and input. noCaptureIntervals pools complete adjacent logged intervals with no readback. windowNoPhoto uses all frames from n=48 without readback, not a contiguous stopwatch.',
  'Timing arrays are P50, P95, mean in milliseconds. Browser frame measures game callback wall time. Renderer thread = CDP ThreadTime including probe. No per-presentation P95 was recorded.',
  'M02-65 uses route UTC start/end and includes native probes and logging. Host total includes boot. Matrix times are process start/end in Unix seconds including boot.'],
  westA=a,westKF=b,fullA=c,native65=coarse,shortProcess=whole)
 dest.write_text(json.dumps(payload,indent=1)+'\n')
def journey(dest,summary,a,b):
 s=j(summary)
 before=j(a/'complete.local.json');after=j(b/'complete.local.json')
 assert before['source']=='c904e5237d2bdf7475369a4d2f63e4f299c8aaa3604ed359727206854fd96513'
 assert after['source']=='3a8ccc194980a9706a8b7b443d3d3ccf09ccb30b82b38595d233e1b09fc1e7c9'
 differences={'VITE_WS_PRIVATE_P0_RAIL_127':'1','VITE_WS_PRIVATE_P0_TIDE_127K':'1'}
 assert not set(differences).intersection(before['flags']) and after['flags']==before['flags']|differences
 common=['inputs','seedPosition','legacyInput','probe','trips','walk','goals','downSHA','bootstrap','candidateKeys']
 assert all(before[k]==after[k]for k in common)
 left=native(a,dict(source=s['base'],rawHash=s['referenceSteps']),True)
 right=native(b,s,True)
 assert left['steps']==right['steps']==27983 and right['timing']['sim']==s['all']['sim']
 assert right['timing']['simWall']==s['all']['simWall']
 assert left['heldS']==166.049 and right['heldS']==0
 for lane,t in [('A',left),('K',right)]:
  print(lane,t['seconds'],t['simulatedSPerWallS'],t['excludingHold']['seconds'],t['excludingHold']['simulatedSPerWallS'],t['firstAndLastIndexCounter'],t['timing']['sim'])
  print([(k,p['indexDelta'],p['sim'][:2])for k,p in t['phases'].items()])
 out=dict(scope='M02-67 UTC route start to end. Native with no renderer, no presentation timestamps. Different sessions and diagnostic overhead. Elapsed includes pauses. excludingHold deducts verified pause spans only. Index delta counts snapshots after first through last, including probes. exit overlaps TideBack. A lacks scene/direct totals. P50 P95 mean milliseconds. Not a speed certification.',original=left,K=right,addedFlags=differences,matchingFields=common)
 dest.write_text(json.dumps(out,indent=1)+'\n')
if __name__=='__main__':
 args=sys.argv[1:]
 if args[0]=='journey':journey(*map(Path,args[1:]))
 else:previous(*map(Path,args))
