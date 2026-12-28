"""Filter the two private runs, prior controls and independent geometry query into public telemetry."""
from pathlib import Path
from math import dist
import sys,csv,io,json,gzip,hashlib
from probe import sha,here
assert __debug__
w,old,prev,out=map(lambda x:Path(x).resolve(),sys.argv[1:])
j=lambda p:json.loads(p.read_text())
lines=lambda p:[json.loads(l) for l in p.read_text().splitlines()]
def digest(x):return hashlib.sha256(json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False).encode()).hexdigest()
a=w/'retest'; b=w/'push2'; c=w/'survey'
rep=j(a/'complete.local.json');r=rep['trip'];push=j(b/'complete.local.json')['push']
stage=j(here/'stage.json')
assert rep['source']==stage['candidate']==j(b/'complete.local.json')['source']
assert j(c/'complete.local.json')['source']==stage['parent']
assert rep['state']=='ROUND_TRIP' and j(b/'complete.local.json')['state']=='PUSH'
sample=j(prev/'report.json'); keys=j(prev/'hold-input.json')
stock,actual,alternate=[j(t/'spawn.local.json') for t in (c,a,b)]
def meshes(d):return [{k:v for k,v in r.items() if k!='xyz'} for r in d['initial']]
assert meshes(stock)==meshes(actual)==meshes(alternate)
assert all(len(p['conflicts'])==len(p['landing'])==1 and p['conflicts']==p['landing'] for p in stock['positions'])
assert all(p['conflicts']==stock['positions'][0]['conflicts'] for p in stock['positions'])
assert all(not p['conflicts'] and not p['landing'] and p['surface'][1]>.999 for d in (actual,alternate) for p in d['positions'])
def web(f):
 d=f/'runner/web'
 return {str(k.relative_to(d)):sha(k) for k in d.rglob('*') if k.is_file()}
u,v=web(old/'webVerified'),web(w/'verified')
static=lambda d:{k:i for k,i in d.items() if not k.endswith('.js') and k!='index.html'}
assert static(u)==static(v) and len(u)==len(v)==101
equalKeys=['quayArt','tour','probe','flags','bootstrap','main']
before=j(old/'guided3/complete.local.json')
assert all(before[k]==rep[k] for k in equalKeys)
art=dict(teaSame={k:digest(rep[k]) for k in equalKeys},nonJSExcludingIndex=len(static(u)),exactStaticHash=digest(static(u)),sameByPath=sum(v.get(k)==h for k,h in u.items()),
  models=meshes(stock),unchangedByKind=True,spawn=[d['positions'] for d in (stock,actual,alternate)])
pre=lines(old/'guided2/path.local.jsonl');ref=lines(old/'replayK/path.local.jsonl')
walk=lines(a/'path.local.jsonl'); press=lines(b/'path.local.jsonl')
assert len(ref)==len(pre)==1089 and len(walk)==1852 and pre==walk[:1089]
assert [k for k in ref[0] if any(p[k]!=q[k] for p,q in zip(pre,ref))]==['leg','nav','i','hint']
assert sample['earlierHold']['s']['bypass']==1 and sample['earlierHold']['n']==1090
sticks=[z[:4] for z in lines(a/'stick.local.jsonl') if z[0]<1090]
assert {'keys':[k for k in r['inputs'] if k[0]<1090],'stick':sticks}==keys
assert [k[:4] for k in lines(old/'guided2/stick.local.jsonl')]==sticks
def xyz(rows):return [[x[k] for k in ('n','x','y','z')] for x in rows]
assert xyz(ref)==xyz(pre)
original=dict(report=sha(prev/'report.json'),control=sha(prev/'hold-input.json'),keys=len(keys['keys']),sticks=len(sticks),sameRecords=len(pre),
 first1089=digest(pre),xyz=digest(xyz(pre)),referenceRock=sample['inputControl']['referenceProp'],halt=sample['earlierHold'])
def dump_csv(dest,header,rows):
 stream=io.StringIO()
 writer=csv.writer(stream,lineterminator='\n')
 writer.writerow(header);writer.writerows(rows)
 payload=stream.getvalue().encode()
 if dest.endswith('.gz'):payload=gzip.compress(payload,mtime=0)
 (out/dest).write_bytes(payload)
def trace(source,rows,file):
 props=lines(source/'prop.local.jsonl')
 assert len(props)==len(rows)
 fields='n x y z ground wall water overlap cap hp stars star4 quay ds steps restored bypass'.split()
 head=fields+[str(n)+k for n in (9,10,11) for k in ('x','y','z','speed','gap','sleep','ds')]
 data=[]
 for i,(row,p) in enumerate(zip(rows,props),1):
  assert i==row['n']==row['steps']==row['restored']==p[0]
  assert not (row['wall'] or row['water'] or row['overlap'] or row['bypass']) and row['hp']==row['health']==100 and row['cap'] and row['layer']=='L0'
  assert i<=3 or row['ground']==1
  data.append([row[k] for k in fields]+sum(p[1:],[]))
 dump_csv(file+'.csv.gz',head,data)
 return head,data
head,data=trace(a,walk,'walk');trace(b,press,'push')
dump_csv('steps.csv',head,[data[n-1] for n in (24,685,758,869,960,1020,1036,1050,1080,1089,1090,1091,1150,1800,1852)])
guards=lines(a/'guard.local.jsonl')
assert all(not (x['guard'] or x['reason'] or x['bypass']) and x['restored']==x['n'] for x in guards)
tr=lines(b/'tilt.local.jsonl')
assert len(press)==len(tr)==140
push['barrel110']=tr[109];push['xzTravel']=dist(push['before']['xyz'][::2],push['after90']['xyz'][::2])
route={k:r[k] for k in 'ledger snap quay launchStars finishedStars solver sealed fleet total messages strictEvents maxStep'.split()}
route.update(guards=guards,tour=rep['tour'],quality=rep['probe']['quality'],returnGap=walk[-1]['gap'])
report=dict(stage=stage['candidate'],original=original,art=art,walk=route,push=push,
 notRun=['hardware','browser rendering of this candidate','Android','real profile','third-party modifications','long unattended world','pure K patched gameplay'])
(out/'evidence.json').write_text(json.dumps(report,ensure_ascii=False,indent=1)+'\n')
print('OK',art['nonJSExcludingIndex'],art['sameByPath'],original['keys'],original['sticks'],push['xzTravel'],route['total'])
