"""Export only coordinates, controls and counters from local runs. Never export a save or a profile."""
from pathlib import Path
import sys,io,csv,json,gzip,hashlib,math
assert __debug__
here=Path(__file__).resolve().parent
read=lambda p:json.loads(p.read_bytes())
def save(name,obj):
 (here/name).write_text(json.dumps(obj,ensure_ascii=False,indent=1)+'\n')
def lines(p):
 return [json.loads(x) for x in p.read_text().splitlines()]
def table(name,header,rows):
 buf=io.StringIO()
 w=csv.writer(buf,lineterminator='\n')
 w.writerow(header)
 w.writerows(rows)
 data=buf.getvalue().encode()
 (here/name).write_bytes(gzip.compress(data,mtime=0) if name.endswith('.gz') else data)
def xyz(r):
 return [r[f] for f in 'xyz']
def event(r,label):
 return [r['n'],label,*[round(x,6) for x in xyz(r)],round(r['total'],6),r['ground'],r['star4'],r['quay']]
def run(loc,name):
 source=read(loc/'complete.local.json');t=source['trip']
 rows=lines(loc/'path.local.jsonl')
 assert len(rows)==source['ticks'] and source['state']=='ROUND_TRIP'
 assert all(q['n']==i for i,q in enumerate(rows,1))
 keys='n x y z ground wall water overlap cap hp ray ny active wake retire steps restored bypass layer i stars star4 quay'.split()
 table(name+'-xyz.csv.gz',keys,[[r[k] for k in keys] for r in rows])
 start=rows[23];route=rows[23:]
 first=lambda field:next(r for r in rows if r[field])
 times=[event(first('quay'),'visit'),event(first('star4'),'star.004')]
 if source['guided']:
  times.append(event(start,'meadow'))
  times.extend(event(q,'enter '+str(q['i'])+' '+q['hint']) for p,q in zip(route,route[1:]) if q['i']!=p['i'])
  times.extend(event(rows[n-1],'inspect') for n,_,_,_ in t['stops'])
  times.append(event(route[-1],'finish'))
  table('controls.csv',['after','cue','sprint','amplitude'],t['decisions'])
 else:
  times.extend(event(rows[q['n']-1],q['label']) for q in t['segments'])
 table(name+'-waypoints.csv',['step','event','x','y','z','walk_m','ground','star004','quay'],sorted(times))
 stick=lines(loc/'stick.local.jsonl')
 assert all(max(math.hypot(x,z),math.hypot(u,v))<1.001 and abs(x*v-z*u)<.001 for n,x,z,e,u,v in stick)
 table(name+'-stick.csv.gz',['after','x','y','event','readX','readY'],stick)
 keep=['total','first','maxStep','strictEvents','solver','inventory','startActive','fleet','messages','launchStars','ledger','finishedStars','quay','snap','keys','saves','receiver','inputs','menus','stops']
 data={k:t[k] for k in keep if k in t}
 data.update(state=source['state'],source=source['source'],guided=source['guided'],ticks=len(rows),end=xyz(route[-1]),endGap=math.dist(xyz(route[-1]),xyz(start)),visit=first('quay')['n'],pick=first('star4')['n'],art=source.get('quayArt',[]),fromStep=24,
  ranges={k:[min(r[k] for r in route),max(r[k] for r in route)] for k in 'ground wall water overlap cap hp ray ny active wake retire bypass'.split()})
 return data
def main(walk,guided,rock,hold,replay):
 d=dict(reference=run(walk,'k'),candidate=run(guided,'tea'))
 q=next(a for a in read(rock/'complete.local.json')['trip']['segments'] if a['evt']=='wall')
 d['straightStop']={k:q[k] for k in ['n','label','evt','p','ground','wall']}
 err=next(row for row in (hold/'run.log').read_text().splitlines() if row.startswith('AssertionError [ERR_ASSERTION]: {'))
 d['earlierHold']=json.loads(err[err.index('{'):])
 a,b=[lines(p/'path.local.jsonl') for p in (hold,replay)]
 assert len(a)==len(b)==1089 and set(a[0])==set(b[0])
 diff=[k for k in a[0] if any(x[k]!=y[k] for x,y in zip(a,b))]
 assert sorted(diff)==['hint','i','leg','nav']
 assert read(replay/'complete.local.json')['source']==d['reference']['source']
 assert err in (replay/'run.log').read_text().splitlines()
 assert (here/'hold-input.json').read_bytes()==(replay/'hold-input.json').read_bytes()
 trace=[]
 for n,items in lines(replay/'moving.local.jsonl'):
  for i,s,x,y,z in items:
   if n<960 or i!=11:continue
   # Lower bound from the current sphere only. No extra lookahead translation.
   radius=.42+12+s*(3+1/60)+1
   counts=[math.floor((u+radius)/6)-math.floor((u-radius)/6)+1 for u in (x,y,z)]
   trace.append(dict(n=n,index=i,speed=s,xyz=[x,y,z],estimateRadius=radius,grid=counts,cells=math.prod(counts)))
 assert trace[-1]['cells']>8192
 d['inputControl']={'sameBeforeFailure':len(a),'differentFields':diff,'sameAssertionData':True,'referenceProp':trace,
  'scope':'Earlier cadence only. Pre-step estimate. No physical change, no full-solver waiver.'}
 save('report.json',d)
if __name__=='__main__':main(*(Path(x) for x in sys.argv[1:]))
