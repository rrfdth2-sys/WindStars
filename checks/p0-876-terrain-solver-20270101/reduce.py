"""Reduce private rows to counts and digests. No scene coordinates or player data exported."""
import csv,hashlib,io,json,math,sys,itertools
from pathlib import Path
from collections import Counter,defaultdict
from classify import src,part,is_rail,describe
assert __debug__
H=Path(sys.argv[1]).resolve();web=Path(sys.argv[2]).resolve();out=Path(sys.argv[3]).resolve()
D=H/'route1'
read=lambda p:json.loads(p.read_bytes())
sha=lambda b:hashlib.sha256(b).hexdigest()
digest=lambda o:sha(json.dumps(o,sort_keys=True,separators=(',',':')).encode())
def put(name,data):
 with (out/name).open('xb')as fp:fp.write(data.encode())
def js(n,v):put(n,json.dumps(v,ensure_ascii=False,indent=1)+'\n')
def table(name,header,rows):
 s=io.StringIO();w=csv.writer(s,lineterminator='\n')
 w.writerow(header.split());w.writerows(rows);put(name,s.getvalue())
raw=web/'v01f/return-closed.json';identity=sha(raw.read_bytes())
assert identity=='33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868'
ru=read(raw)
ids={p['id']:(s['id'],p['role']) for s in ru['sections'] for g in s['partGroups']for p in g}
assert len(ids)==6439 and len(set(r for _,r in ids.values()))==96 and len(ru['physicalCaps'])==22
raw=read(D/'route.json');run=raw['result']
items={o['id']:o for o in read(D/'items.json')}
roles={k:describe(o,ids) for k,o in items.items()}
snaps=[read(D/('snapshot-%d.json'%s['n'])) for s in run['snapshots']]
hitLog=read(D/'hits.json')
hits=Counter()
for kind,rows in hitLog:
 for i,h in rows:hits[i]+=sum(h.values())
from statistics import median
modes=['A1','B','A2']
primary={k:read(H/k/'route.json') for k in modes}
A,B,A2=primary.values()
count=Counter
domain=lambda i:'rail' if is_rail(items[i]) else 'other'
def group(i):
 o,p,u=roles[i]
 if o=='return':return ids[items[i]['meta']][0]
 if o=='exchange':return 'silver-exchange'
 if o=='s43-origin':return 'foothill-S43'
 if o=='loaded-field':return 'loaded-field'
 if o in ('shaft','lifts'):return 'lift-site'
 if o=='forge':return 'forge-sealed'
 if o=='three-turnouts':return 'tide-and-yard-switches'
 return o
# The membership count is evaluated while the solve mask is applied.
def measure(d):
 on=set(d['on']);f=set(d['f']);m=set(d['mask']);off=set(d['off']);active=set(d['l'])
 assert on.isdisjoint(m|off|(f-active)) and m.isdisjoint(f|off) and off.isdisjoint(f)
 assert on|m|off|f==set(d['ids']) and active==f&on
 pairs=d['pairs']
 assert all(a<b and a in on and b in on for a,b,*_ in pairs)
 assert len(set((a,b)for a,b,*_ in pairs))==len(pairs)
 assert all(items[a]['tags'][2]==15 for a in on)
 contact=count(k for a,b,man,p,s,z in pairs if s for k in (a,b))
 incidence=count(k for a,b,*_ in pairs for k in (a,b))
 actual=count(k for a,b,man,p,s,z in pairs if p for k in (a,b))
 return on,f,m,off,active,contact,incidence,actual
def display(rows):
 return {'.'.join(k)if isinstance(k,tuple)else k:v for k,v in sorted(rows.items())}
scan=[]
for d,snap in zip(snaps,run['snapshots']):
 on,f,m,off,active,contact,incidence,actual=measure(d)
 assert len(on)==snap['solverEnabled'] and len(on)+len(m)==snap['between']
 assert len(off)==5 and len(f)==7784 and len(d['rb'])==627
 motions=count(items[i]['motion'] for i in on)
 rows=d['pairs']
 fixedPairs=sum(items[a]['motion']==items[b]['motion']=='fixed' for a,b,*_ in rows)
 hold=contact.keys()
 total=dict(snap,shapes=count(items[i]['shape']for i in on),motion=motions,
   fixedFixed=fixedPairs,pinned=len(d['protectedPins']),byDomain=display(count((domain(i),items[i]['motion']) for i in on)),
   uniqueInNarrow=len(actual),uniqueWithSolverRows=len(hold),roleWithRows=display(count(roles[i] for i in hold)),
   pairsDigest=digest(sorted(rows)),onDigest=digest(sorted(on)),maskDigest=digest(sorted(m)),
   bodiesByClass=display(count((v['motion'],'sleep' if v['asleep'] else 'awake')for v in d['rb'])))
 assert all(roles[i][0] in ('stream','props')for i in hold)
 scan.append(total)
select=[snaps[k]for k in [0,5,-1]]
header='registered sleepingForge masked otherOff solverOn pairIncidence solverIncidence'
def compact(fn):
 store=defaultdict(lambda:[0]*21)
 for k,d in enumerate(select):
  on,f,m,off,active,contact,pairs,actual=measure(d)
  for i in d['ids']:
   v=store[fn(i)]
   for j,z in enumerate([1,i in f and i not in active,i in m,i in off,i in on,pairs[i],contact[i]]):v[k*7+j]+=z
 for row in store.values():
  for k in [0,7,14]:assert row[k]==sum(row[k+1:k+5])
 return [[*key,*r]for key,r in sorted(store.items())]
for name,labels,fn in [
 ('roles','domain owner use role mobility shape',lambda i:(domain(i),roles[i][0],roles[i][2],roles[i][1],items[i]['motion'],items[i]['shape'])),
 ('regions','domain area',lambda i:(domain(i),group(i))),
 ('owners','domain owner mobility',lambda i:(domain(i),roles[i][0],items[i]['motion']))]:
 data=compact(fn)
 table(name+'.csv',labels+' '+' '.join(v+'_'+k for v in ['meadow','cave','return'] for k in header.split()),data)
pairs=[]
for d in select:
 c=count(tuple(sorted((roles[i][0],roles[j][0])))for i,j,*_ in d['pairs'])
 for (a,b),value in sorted(c.items(),key=lambda t:-t[1]):pairs.append([d['snap']['stage'],a,b,value])
table('pair-groups.csv','stage ownerA ownerB potentialPairs',pairs)
query_out=[]
for loc,rows in hitLog:
 for phase,cnt in sorted(count({p:sum(v.get(p,0)for i,v in rows)for p in set(p for i,v in rows for p in v)}).items()):
  seen=count(roles[i][0] if i in roles else 'outside-sample'for i,v in rows if v.get(phase))
  query_out.append([loc.split('/')[-1],phase,cnt,sum(seen.values()),'+'.join('%s=%d'%x for x in sorted(seen.items()))])
table('observed-hits.csv','AST_site phase successes distinct by_owner',query_out)
js('census.json',dict(stamp=raw['pin'],rapier=run['rapier'],issued=len(run['maskSeries']),maskMembers=dict(count(k for j,n,k in run['maskSeries'])),
 maskWrites=sum(2*k for j,n,k in run['maskSeries']),queryIndexCalls=run['indexCalls'],indexSnapshots=run['index'],
 maskedDomains=count(roles[i][0]for i in snaps[0]['mask']),rawHashes={n:sha((D/n).read_bytes())for n in ['items.json','hits.json','route.json']},
 snapshots=scan))
# Matched sequences. The travel clicks add two outer solver calls outside simulate.
def stats(points):
 a=sorted(points);n=len(a)
 return dict(n=n,total=round(sum(a),4),mean=round(sum(a)/n,4),p50=a[math.ceil(n*.5)-1],p95=a[math.ceil(n*.95)-1],peak=a[-1])
def percent(v,a,c):
 return round(100*(v/((a+c)/2)-1),3)
def view(f):
 return {k:v for k,v in f.items()if k not in ('between','colliders','solver')}
def first(s):
 if s in ('birth','cave-travel','return-travel','cave-arrival','return-arrival','return-idle'):return s
 return s.split('-')[0]
sums={};rawsamples=[];work=[]
for mode,b in primary.items():
 assert b['actions']==A['actions'] and len(b['frames'])==len(A['frames'])==18
 assert len(b['solves'])==110 and len(b['steps'])==108
 assert all({k:v for k,v in view(g).items()if k in r}==view(r)for g,r in zip(b['frames'],raw['frames']))
 assert list(map(view,b['frames']))==list(map(view,A['frames']))
 assert all(f['grounded']and f['size']==[1280,720]and f['quality']==2 and f['resolution']==1 and f['bones']==65 and f['clips']==28 and f['authority']==False for f in b['frames'])
 for u,v in zip(A['frames'],b['frames']):
  assert all(u[k]-v[k]==(262 if mode=='B'else 0)for k in ('colliders','between','solver'))
  work.append([mode,v['stage'],v['layer'],v['steps'],v['colliders'],v['active'],v['masked'],v['between'],v['solver'],v['queries'],v['fullIndexes'],
    int(v['grounded']),v.get('anim'),v['renderer']['calls'],v['renderer']['triangles'],*[x for k in ['main','mirror','shadow','grade']for x in v['passes'].get(k,[0,0])[:2]]])
 assert b['evidence']['otherHash']==A['evidence']['otherHash'] and b['evidence']['fixedHash']==A['evidence']['fixedHash']
 assert b['evidence']['renderHash']==A['evidence']['renderHash']
 assert b['evidence']['noWrites']and not b['evidence']['disabled']and b['evidence']['semantics']
 assert not any(b['evidence']['ray'][x] for x in ('missing','missCapsule','falseBlock','spill','badNormal'))
 win={}
 for k in ['steps','solves','callbacks']:
  samples=[x[1:] if k=='solves'else x for x in b[k]]
  for i,x in enumerate(samples):
   rawsamples.append([mode,k,i+1,x[0],*x[-2:]])
  sub={}
  for region in ['all','regular','meadow','cave','land']:
   valid=lambda tag:region=='all'or first(tag)==region or (region=='regular'and first(tag)in ('meadow','cave'))or(region=='land'and tag.endswith('-arrival'))
   matches=[x for x in samples if valid(x[0])]
   sub[region]=dict(wall=stats([x[-2]for x in matches]),cpu=stats([x[-1]for x in matches]))
  win[k]=sub
 sums[mode]=dict(load=[b['loadBefore'],b['loadAfter']],peakKiB=b['peakKiB'],endRSS=b['routeMemory']['rss'],start=b['startup'],stats=win,
      files=b['pin'],hooked=b['hooked'],owner=b['owner'],observation=digest(list(map(view,b['frames']))),proof=b['evidence'],routeSHA=sha((H/mode/'route.json').read_bytes()))
table('frames.csv','mode frame layer step registered forgeOn masked between solverOn queries fullIndexes grounded animation calls triangles main mTri mirror rTri shadow sTri grade gTri',work)
table('clock.csv','mode window seq frame wallMs cpuMs',rawsamples)
changes={}
for k in ['steps','solves','callbacks']:
 changes[k]={}
 for area in ['all','regular','meadow','cave','land']:
  def calculate(aspect):
   a,b,c=(sums[t]['stats'][k][area][aspect]for t in modes)
   return {m:percent(b[m],a[m],c[m])for m in ('total','p50','p95','peak')}
  changes[k][area]=dict(cpu=calculate('cpu'),wall=calculate('wall'))
js('comparison.json',dict(units='ms',rank='ceil(p*n)',pin=read(H/'candidate/straight/trace-build.json'),actions=A['actions'],modes=sums,changePct=changes))
st={m:read(H/('station-'+m)/'station.json')for m in ('A1','B')}
a,b=st.values()
same=['events','steps','waits','recovery','end','start','inputs','frameSha','inputSha','slotHash','guards','saveUnchanged','high','final','vehicle','probes','missing']
assert all(a[k]==b[k]for k in same)
assert a['end']==1221 and a['frames']==260 and a['inputs']==118 and a['saveUnchanged']
assert a['initialSnap']['registered']-b['initialSnap']['registered']==262
assert a['guards']==[5,2,[True,True]]and a['probes']==1 and not a['missing']
assert len(a['recovery'])==15 and all(r[2]=='deck'and r[3]>=.96 for r in a['recovery'])
assert a['frameSha']=='2e3bfe4cc4229cf614dfc723e0536dce6234527b30642417e31ae79603778040'
def station(m,g):
 return dict(id=m,initial=g['initialSnap'],frames=g['frames'],wall=stats([u[1]/1000 for u in g['calls']]),cpu=stats([u[0]/1000 for u in g['calls']]),durationUs=g['duration'],
        simulated=g['end']/60,advanceRatio=round(g['end']/60/(g['duration'][1]/1e6),4),peakKiB=g['peakKiB'],bootUs=g['boot'],
        loads=[g['startLoad'],g['endLoad']],handleDigest=g['sameHandles'],raw=sha((H/('station-'+m)/'station.json').read_bytes()))
mark={k:a[k]for k in same if k not in ('events','steps')}
mark['events']=[row[:2]+row[3:]for row in a['events']]
mark['lastCounters']=a['steps'][-1][-3:]
mark['order']=['B','A1']
mark['runs']=[station(m,g)for m,g in st.items()]
js('station.json',mark)
table('station-clock.csv','callback step aCpuUs aWallUs bCpuUs bWallUs',[[i+1,s[0],*a['calls'][i],*b['calls'][i]]for i,s in enumerate(a['steps'])])
table('station-states.csv','step capsule grounded busy phase seat speed brake door onDeck coachFloor active queries fullIndexes',[[r[0],*r[4:]] for r in a['steps']])
g=read(H/'safe.json')
audit=g.pop('audit')
columns=g.pop('header')
table('approach.csv',columns,audit)
classify=lambda row: 'initial-overlap' if row[3] or row[4] else 'clear'
g['summary']=[]
for kind in ['low','raised','along','sweep']:
 for status in ('initial-overlap','clear'):
  rows=[r for r in audit if r[1]==kind and classify(r)==status]
  if not rows:continue
  g['summary'].append(dict(kind=kind,start=status,paths=len(rows),moves=sum(r[2]for r in rows),
   standingA=sum(r[15] for r in rows),standingB=sum(r[16]for r in rows),startGroundedA=sum(r[5]for r in rows),startGroundedB=sum(r[6]for r in rows),
   hitA=sum(r[7]for r in rows),hitB=sum(r[8] for r in rows),groundChanged=sum(r[9]for r in rows),wallChanged=sum(r[10]for r in rows),
   maxDelta=max(r[11]for r in rows),endDelta=max(r[12]for r in rows),minTravelA=min(r[13] for r in rows),minTravelB=min(r[14] for r in rows)))
assert g['preserved'] and not g['diagnostics']and not any(g['planGuard'].values())
assert all(not a['lost']and not a['gained'] for a in g['report'].values())
js('guarded.json',g)
iso=read(H/'isolated.json')
for entry in iso:
 assert entry['matching'] and all(a['firstHash']==entry['rows'][0]['firstHash']for a in entry['rows'])
 for row in entry['rows']:row.update(cpuPerStep=round(row['elapsed'][1]/row['n'],5),solverCpuPerStep=round(sum(x[1] for x in row['inner'])/row['n'],5))
js('isolated.json',iso)
print('active',[(s['stage'],s['solverEnabled'])for s in scan])
print('fixed and solver',changes['steps']['regular'],changes['solves']['regular'])
print('callbacks',changes['callbacks']['regular'])
print('side',g['ctrl'])
