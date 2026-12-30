"""Test old counterexamples without rerunning a world. No positions are emitted."""
from pathlib import Path
import hashlib,math,sys,csv,re,json
assert __debug__
old,raw,dest=[Path(k).resolve() for k in sys.argv[1:4]]
def load(f):return json.loads(f.read_bytes())
def csvrows(f):
 with f.open() as stream:return list(csv.DictReader(stream))
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def emit(f,x):(dest/f).write_text(json.dumps(x,indent=2,allow_nan=False)+'\n')
def sub(a,b):return [x-y for x,y in zip(a,b,strict=True)]
def logms(line):
 m=re.search(r' (\d+) ms: pause=(\S+) mutator=(\S+) gc=(\S+) ',line)
 assert m
 return dict(end=int(m[1]),pause=float(m[2]),mutator=float(m[3]),kind=m[4])
assert sha(old/'SHA256SUMS')=='a8b786a773cd3b37f283aa1a60b75962f6db83e4ab3f093e2119f53472bab901'
for line in (old/'SHA256SUMS').read_text().splitlines():
 h,p=line.split('  ')
 assert sha(old/p)==h
assert sha(raw/'unit.log')=='eaa492e1f7f46757d6452bcbd5a9002ec7a265d4d3a682f75a656e74f6e7098f'
assert sha(raw/'unit/unit.json')=='2d24f49905d28fa01eb6e9c407096fd2ed7777aece03c86a222b5cd3cc2a6cfc'
assert sha(raw/'unit/keys-private.json')=='8a15e0d79a294d4d6f4b04e0abebbe1f711599f9296dc1c9c9cd787e85d1a496'
origin=load(old/'provenance.json')
worst=load(old/'decision.json')['worstGroup']
keys=load(raw/'unit/keys-private.json')
camera=raw/'r3B/camera-private.json'
assert sha(camera)==origin['camera']
cams=load(camera)
def window(i):
 x,_,z=cams[i][0]
 return [str(math.floor(x/10)+a)+','+str(math.floor(z/10)+b) for a in range(-3,4)for b in range(-3,4)]
def fresh(i):
 before=set(window(i-1))
 return [k for k in window(i) if k not in before]
matched=[i for i in range(1,len(cams))if fresh(i)==keys[49:56]]
assert worst['ordinal']==54 and worst['group']==7 and worst['withinGroup']==5 and 114 in matched
prior=load(raw/'unit/unit.json')
runs={u['id']:u['groups']for u in prior}
log=(raw/'unit.log').read_text().splitlines()
oldRows=csvrows(old/'tiles.csv')
assert all(sum(1 for r in oldRows if r['id']==k and int(r['group'])==i and float(r['wall'])==g['elapsed'] and float(r['groupCPU'])==g['cpu'] and [float(r['tile'+str(j)]) for j in range(7)]==g['grid'] and [int(r[m])for m in ('rss','heap','external','arrays')]==g['memory'])==1 for k,groups in runs.items()for i,g in enumerate(groups))
oldWindows={}
for k in ('u1B','u2B','u3B'):
 groups=runs[k];g=groups[7]
 i=log.index('@@begin '+k);j=log.index('@@end '+k);p=log.index('@@post '+k)
 pre=logms([t for t in log[:i]if ' gc='in t][-1])
 events=[logms(t) for t in log[i:j]if ' gc='in t]
 final,=[logms(t)for t in log[j:p]if ' gc='in t]
 assert pre['kind']==final['kind']=='mc' and len(events)==3 and all(t['kind']=='s'for t in events)
 for e in events+[final]:e['end']-=pre['end']
 duration=round(final['end']-final['pause'],3)
 assert abs(sum(t['mutator'] for t in events+[final])+sum(t['pause']for t in events)-duration)<1.1
 # All measured group intervals are disjoint and inside this interval.
 # Permit 3 ms for each rounded timestamp-derived bound.
 walls=[v['elapsed']/1000 for v in groups]
 first=round(sum(walls[:7]),6)
 last=round(duration-sum(walls[8:])+3,6)
 assert first>events[1]['end']+3 and last<events[2]['end']-events[2]['pause']-3
 delta=sub(g['memory'],groups[6]['memory'])
 assert g['bytes']==4091724 and delta[2]==delta[3]==4091724+1441440
 assert round(g['grid'][5]/1000,3)==worst['observationsMs'][k[1:]]['single']
 oldWindows[k]=dict(group=7,sevenCPUus=g['cpu'],sevenWallUs=g['elapsed'],gridUs=g['grid'],memDelta=delta,
  naturalGCms=events,forcedAfterMs=final,windowMs=duration,batchedWallMs=round(sum(walls),6),
  startLowerMs=first,endUpperMs=last,gc2EndUpperMs=events[1]['end']+3,
  gc3StartLowerMs=round(events[2]['end']-events[2]['pause']-3,3),noGCOverlap=True,
  groupWallMinusCPUms=round((g['elapsed']-g['cpu'])/1000,6))
# P95 and maximum are two different original incidents. Preserve both.
peaks=sorted([(g['cpu'],k,i,g['grid'])for k,groups in runs.items() if k.startswith('u') and k.endswith('B') for i,g in enumerate(groups)])
a,b=peaks[-2:]
assert (a[1],a[2],b[1],b[2])==('u2B',6,'u3B',7)
peakRows=[dict(window=k,group=i,sevenCPUus=total,slowestIndex=i*7+grid.index(max(grid)),cpuUs=max(grid))for total,k,i,grid in (a,b)]
memory={}
digest=['6d37717e2f36f33e0f709ea9cd9344badac52bd6afea4fe693866bd4f839c008','477c8b35aa08956ac533423a50619252da76c39f85cd949579e766debca8bebb','a4b19f7cb19821046c22aeb6ed76d3a7450dca93839e5840f4374af0378cfea8']
for k,pin in zip(('r3A','r3B','r3C'),digest,strict=True):
 path=raw/k/'raw.json';assert sha(path)==pin
 d=load(path);frames=d['frames']
 table=[r for r in csvrows(old/'route-3.csv')if r['id']==k]
 assert len(table)==len(frames)==182
 for r,f in zip(table,frames,strict=True):
  assert [int(r[m])for m in ('rss','heap','external','arrays')]==f['mem']
  assert [int(r[m])for m in ('alloc','gNew','uNew')]==[f['alloc'],f['times']['g']['make'],f['times']['u']['make']]
 assert frames[114]['times']['g']['bytes']==4091724
 def span(i,j):
  subset=frames[i+1:j+1]
  return dict(after=i,through=j,n=j-i,newGrass=sum(t['times']['g']['make'] for t in subset),
   newOther=sum(t['times']['u']['make'] for t in subset),workspaces=sum(t['alloc'] for t in subset),
   change=sub(frames[j]['mem'],frames[i]['mem']))
 def maximum(index):
  f=max(frames,key=lambda t:t['mem'][index])
  return dict(row=f['i'],memory=f['mem'],newGrass=f['times']['g']['make'],alloc=f['alloc'])
 alloc=sum(t['alloc'] for t in frames)
 assert alloc==(12 if k=='r3B'else 0)
 memory[k]=dict(start=d['startMemory'],end=d['endMemory'],rssHighBytes=d['highWaterKiB']*1024,
  sampledRSSPeak=maximum(0),sampledHeapPeak=maximum(1),allocations=alloc,allScratchPayload=alloc*1441440,
  intervals=[span(*pair) for pair in [(14,57),(58,113),(123,162),(123,166),(166,167),(0,181)]])
assert memory['r3B']['sampledHeapPeak']['row']==162 and memory['r3B']['sampledRSSPeak']['row']==176
assert all(not s['newGrass']and not s['workspaces'] for s in memory['r3B']['intervals'][:4])
emit('history.json',dict(parent='e7999c886a87a3f28a755b05dec79f1fb83e5a70',original=origin['original'],approved=origin['approved'],patch=origin['patch'],
  camera=origin['camera'],sameOrderRows=matched,originalGCLog=sha(raw/'unit.log'),memoryFields=['rss','heapUsed','external','arrayBuffers'],
  isolated=oldWindows,p95AndMaximum=peakRows,route=memory))
print('Verified historical clocks and original rows',matched,peakRows)
