"""Verify the saved WebGL session. Never boots the browser."""
from pathlib import Path
from collections import Counter
from statistics import mean,median
import hashlib,json,sys,math,csv,io,re
assert __debug__
D=Path(__file__).resolve().parent
PREV=D.parent/'p0-near-tree-870-20261231'
def sha(b):return hashlib.sha256(b).hexdigest()
def load(p):return json.loads(p.read_bytes())
def canon(v):return json.dumps(v,sort_keys=True,ensure_ascii=False,separators=(',',':'))
def same(v,w):return canon(v)==canon(w)
def verdicts(v):
 return [v['quality']==2,not v['adaptive'],v['screen']==[800,400],v['display']==[2,1536,1536,768,480],
   v['hp']==100,not v['menu'],v['ground'],v['buffers']==[True,True],v['guards']==[5,2],not v['unsafe'],
   v['solver']==[v['n'],v['n'],0],not v['busy']]
def p95(v):return sorted(v)[math.ceil(.95*len(v))-1]
def rnd(v):return round(v,3)
def save(p,b):
 if not isinstance(b,bytes):b=(json.dumps(b,indent=1,ensure_ascii=False)+'\n').encode()
 if sys.argv[1:]==['--publish']:
  with (D/p).open('xb')as f:f.write(b)
 else:assert not sys.argv[1:] and (D/p).read_bytes()==b,p
def table(rows):
 t=io.StringIO()
 csv.writer(t,lineterminator='\n').writerows(rows)
 return t.getvalue().encode()
def hashes():
 lease=load(D/'lease.json')
 for k,h in lease['drivers'].items():
  assert k in ['gate.mjs','probe.mjs','raster.mjs']
  assert sha(((PREV if k=='gate.mjs'else D)/k).read_bytes())==h
 for k in ['launcher','chromium','source','web']:assert lease[k]==load(PREV/'lease.json')[k]
 assert lease['attempts']==1 and lease['exclusive']and lease['started']and lease['exit']==0
 return lease
def parts(d):
 assert len(d['shadowDraw'])==1
 z=d['shadowDraw'][0]
 if d['phase']=='main':
  assert z[0]>0 and z[1]>0
  return {'main':[a-b for a,b in zip(d['draw'],z)],'shadow':z}
 assert z==[0,0,0,0]
 return {d['phase']:d['draw']}

LABELS=('A1','B','A2')
DIMS={'mirror':(768,480),'main':(800,400),'shadow':(1536,1536),'grade':(800,400)}
def pixels(x,rows):
 z=x['zone'];capture=x['pixels']
 assert all(verdicts(capture['before'])) and all(verdicts(capture['after']))
 assert 0<=capture['after']['n']-capture['before']['n']<=6
 # Check camera and pass data against the same natural simulation step.
 stage={};img={};mats={};probe={};cmd=Counter();visible=Counter()
 for v in capture['records']:
  p=v['phase'];k=v['label']
  assert k in LABELS and p in ('main','mirror','grade')
  assert (k,p)not in stage
  stage[k,p]=v
  for l,ct in parts(v).items():
   s=v[l];assert (s['w'],s['h'])==DIMS[l]
   assert re.fullmatch('[0-9a-f]{64}',s['sha256'])
   assert 0<=s['diff']<=s['w']*s['h'] and 0<=s['max']<=255
   img[k,l]=s;mats[k,l]=v['sun']if l=='shadow'else v['view']
   probe[k,l]=ct
  if k!='B':assert not v['near'];continue
  for num,key,part,n,t in v['near']:
   if num==0:cmd['fallback']+=1;continue
   phase=['','main','mirror','shadow'][abs(num)]
   assert p==('main'if phase=='shadow'else phase)
   assert part in ('Bark_NormalTree','Leaves_NormalTree')and t==n*(4345 if part=='Bark_NormalTree'else 1920)
   cmd[(phase,'total')]+=1
   visible[phase,key,part]=num
   if num>0:cmd[(phase,'cuts')]+=1;cmd[(phase,'tri')]+=t
 phases=['main','shadow','grade']+(['mirror']if z=='meadow'else [])
 assert len(img)==3*len(phases)
 summary={'n':capture['after']['n'],'site':capture['after']['p'],'allEqual':True,'unknown':cmd['fallback'],
          'keptShadow':sum(num>0 and ph=='main' and visible.get(('shadow',key,part),0)<0 for (ph,key,part),num in visible.items())}
 for k in LABELS:
  summary[k]=[sum(probe[k,p][i]for p in phases)for i in range(2)]
 for p in phases:
  a=probe['A1',p];b=probe['B',p];c=probe['A2',p]
  assert all(len(mats[k,p])==32 for k in LABELS)
  assert a==c and mats['A1',p]==mats['B',p]==mats['A2',p]
  assert a[0]-b[0]==cmd[(p,'cuts')] and a[1]-b[1]==cmd[(p,'tri')] and a[2:]==b[2:]
  if p=='grade':assert a==[1,2,0,0]
  ref,test,tail=[img[k,p] for k in LABELS]
  for s in [ref,test,tail]:
   assert (s['diff']==0)==(s['max']==0)==(s['sha256']==ref['sha256'])
  ok=test['diff']==tail['diff']==0 and ref['varied']>0
  summary['allEqual'] &= ok
  rows.append([z,summary['n'],p,*DIMS[p],a[0],b[0],c[0],a[1],b[1],c[1],cmd[(p,'total')],cmd[(p,'cuts')],ref['varied'],test['diff'],test['max'],tail['diff'],tail['max'],ref['sha256'],test['sha256'],tail['sha256']])
 assert summary['allEqual']==x['identical']
 return summary

def timing(x,series,arms):
 z=x['zone'];t=x['timing']
 assert all(verdicts(t['before']))and all(verdicts(t['after']))
 a=t['rows'];assert len(a)==12 and [q['label']for q in a]==[label for label in LABELS for _ in range(4)]
 prev=t['before']['n'];baseline=a[0]['view'];sun0=a[0]['sun'];change=[]
 for i,q in enumerate(a):
  assert all(verdicts(q['after']))and q['n']==prev
  moves=q['after']['n']-q['n']
  assert 0<=moves<=6 and 0<q['submit']<=q['wall']
  assert abs(q['end']-q['start']-q['submit'])<.0002
  assert i==0 or abs(a[i-1]['start']+a[i-1]['wall']-q['start'])<.0002
  prev=q['after']['n']
  segments=q['segments']
  phases=(['mirror']if z=='meadow'else [])+['main','grade']
  assert [s[0]for s in segments]==phases and len(q['view'])==len(q['sun'])==32
  cpu=sum(u[1]for u in segments)
  assert cpu<=q['submit']+.01
  diff=max(abs(v-w)for v,w in zip(q['view'],baseline))
  dSun=max(abs(v-w)for v,w in zip(q['sun'],sun0))
  change.append(diff)
  series.append([z,q['label'],i,q['n'],prev,moves,rnd(q['wall']),rnd(q['submit']),rnd(cpu),*q['draw'],round(diff,7),round(dSun,7)])
 assert prev==t['after']['n']
 groups={}
 for label in LABELS:
  y=[q for q in a if q['label']==label]
  steps=sum(u['after']['n']-u['n']for u in y)
  walls=[u['wall']for u in y]
  spans=[u['submit']for u in y]
  render=[sum(v[1]for v in u['segments'])for u in y]
  sums=sum(walls)
  counts=[u['draw'][0]for u in y];tri=[u['draw'][1]for u in y]
  groups[label]={'ms':rnd(sums),'steps':steps,'simSeconds':round(steps/60,5),'progress':round(1000*steps/(60*sums),6),
    'wallP50':rnd(median(walls)),'wallP95':rnd(p95(walls)),'submitP50':rnd(median(spans)),'submitP95':rnd(p95(spans)),
    'renderP50':rnd(median(render)),'renderP95':rnd(p95(render))}
  arms.append([z,label,len(y),min(counts),max(counts),min(tri),max(tri),*groups[label].values()])
 wall=groups['B']['ms'];bracket=[groups[k]['ms']for k in ('A1','A2')]
 return {'windows':groups,'deltaPctVsA1A2Avg':rnd((wall/mean(bracket)-1)*100),
   'fasterThanBoth':wall<min(bracket),'sameProgressSteps':len(set(k['steps']for k in groups.values()))==1,
   'maxViewElementChange':max(change)}

def controls(data):
 out=[]
 for z in data['captures'][1:]:
  t=z['transit'];r=t['touches'];clicks=[s for s in r if s['typ']=='click']
  assert t['near']>t['skip']>0 and all(verdicts(t['before']))and all(verdicts(t['after']))
  assert all(s['trusted']and s['gate'] for s in r)
  assert not any(s['typ']=='pointercancel' for s in r)
  assert [s['which']for s in clicks]==['map',('L-1'if z['zone']=='crystal'else'L-2'),'windstars.base.strata.'+z['zone']]
  assert len(r)==9 and [s['menu']for s in clicks]==[True,True,False]
  for s in clicks:
   vals=[v for v in r if v['which']==s['which']]
   assert [x['typ']for x in vals]==['pointerdown','pointerup','click']
   assert vals[0]['kind']==vals[1]['kind']=='touch'
   out.append([z['zone'],s['which'],s['n'],s['step'],s['menu'],rnd(vals[0]['at']-vals[0]['stamp']),rnd(s['at']-s['stamp']),rnd(s['raf']-s['at'])])
 return out
def run(data):
 px=[['zone','step','pass','width','height','a1Draw','bDraw','a2Draw','a1Tri','bTri','a2Tri','treeCandidates','savedDraws','a1DifferentFromFirstPixel','diffB','maxB','diffA2','maxA2','shaA1','shaB','shaA2']]
 frames=[['zone','label','index','nBefore','nAfter','steps','wallMs','startToSubmitMs','renderCallsMs','draw','triangles','lines','points','cameraMaxDelta','sunMaxDelta']]
 arms=[['zone','label','N','minDraw','maxDraw','minTri','maxTri','ms','steps','simS','simSPerWallS','wallP50','wallP95','startToSubmitP50','startToSubmitP95','renderCallsP50','renderCallsP95']]
 out=[]
 for x in data['captures']:
  rec={'zone':x['zone']}
  if 'pixels'in x:rec['pixel']=pixels(x,px)
  if 'timing'in x:rec['time']=timing(x,frames,arms)
  out.append(rec)
 return out,px,frames,arms

def stamps(data):
 lines=(D/'stamps.txt').read_text().splitlines()
 events=[row for cap in data['captures']for row in cap['pixels']['records']]
 assert len(lines)==2*len(events)
 clocks=[]
 prev=0
 for i,d in enumerate(events):
  a,b=lines[2*i:2*i+2]
  pre=d['label']+' '+d['phase']+' '
  diffs=[d[k]['diff']for k in ('mirror','shadow','main','grade')if k in d]
  assert a.rsplit(' ',1)[0]=='NEARframe '+pre+','.join(str(v) for v in d['draw'])
  assert b.rsplit(' ',1)[0]=='NEARpixels '+pre+','.join(str(v) for v in diffs)
  lo=int(a.split()[-1]);hi=int(b.split()[-1])
  assert prev<=lo<=hi
  clocks.append([d['label'],d['phase'],lo,hi,hi-lo])
  prev=hi
 return clocks
def assemble():
 raw=(D/'session.json').read_bytes()
 rec=load(D/'receipt.json')
 assert raw.count(b'"captures":[]')==1
 assert rec['zones']==['meadow','crystal','shore']
 captures=[(D/(z+'.json')).read_bytes().rstrip(b'\n')for z in rec['zones']]
 joined=raw.replace(b'"captures":[]',b'"captures":['+b','.join(captures)+b']')
 assert sha(joined)==rec['sha256'] and len(joined)==rec['bytes']
 d=json.loads(joined);assert list(d)==rec['keys']
 return d
def sensitivity(data):
 rows=[['zone','offset','sameStepCount','A1steps','Bsteps','A2steps','A1wall','Bwall','A2wall','A1render','Brender','A2render']]
 summary={}
 for cap in data['captures']:
  z=cap['zone'];q=cap['timing']['rows']
  sets={k:[r for r in q if r['label']==k]for k in LABELS}
  exact=[]
  def elapsed(r):return sum(w[1] for w in r['segments'])
  for j in range(4):
   triple=[sets[k][j]for k in LABELS]
   steps=[r['after']['n']-r['n']for r in triple]
   equal=len(set(steps))==1
   if equal:exact.append(j)
   rows.append([z,j+1,int(equal),*steps,*[rnd(r['wall'])for r in triple],*[rnd(elapsed(r))for r in triple]])
  def aggregate(indices):
   wall=[];graphics=[];other=[];steps=[]
   for k in LABELS:
    group=[sets[k][j] for j in indices]
    wall.append(rnd(sum(w['wall']for w in group)))
    graphics.append(rnd(sum(elapsed(w)for w in group)))
    other.append(rnd(wall[-1]-graphics[-1]))
    steps.append(sum(w['after']['n']-w['n'] for w in group))
   delta=lambda v:rnd(v[1]-(v[0]+v[2])/2)
   return dict(offsets=[j+1 for j in indices],steps=steps,wall=wall,render=graphics,outsideRender=other,deltaWall=delta(wall),deltaRender=delta(graphics),deltaOutside=delta(other))
  summary[z]=dict(allFour=aggregate(range(4)),equalStepsOnly=aggregate(exact))
 save('paired.csv',table(rows))
 return summary
def verify():
 lease=hashes();d=assemble()
 assert d['web']==lease['web']and d['documents']==1 and d['fresh']and d['errors']==[]and d['complete']
 assert d['init']['known']==198 and 'SwiftShader'in d['init']['renderer']and d['init']['touch']==[1,True]
 assert d['close']['restored']and d['close']['tests']==6
 assert all(verdicts(d['init']['state']))and all(verdicts(d['close']['state']))
 assert len(d['close']['inputs'])==6 and all(x[1]for x in d['close']['inputs'])
 touches=controls(d);api=[x for x in d['events']if x['k']=='tap']
 assert len(api)==len(touches)==6
 for note,command in zip(touches,api):
  assert command['enabled'] and command['ms']>=command['began']
  assert note[1]in command['selector']
  note.append(command['ms']-command['began'])
 result,pixelsTable,frames,arms=run(d)
 checks=stamps(d)
 save('pixels.csv',table(pixelsTable));save('natural.csv',table(frames));save('arms.csv',table(arms))
 save('touch.csv',table([['zone','button','onClickStep','atNextRaf','menuAtRaf','pointerDownQueueMs','clickQueueMs','clickToRafMs','tapAPIMs']]+touches))
 diag={'verdict':'HOLD / OFF','runtime':'offline Chromium, SwiftShader, coarse touch, high, no hardware data',
  'seconds':lease['elapsedS'],'initMs':d['init']['preparation'],'zones':result,'sensitivity':sensitivity(d),'strictPixels':all(x['pixel']['allEqual']for x in result),
  'sameSteps':all(x['time']['sameProgressSteps']for x in result),'fastestAll':all(x['time']['fasterThanBoth']for x in result),
  'tapCount':len(touches),'tapMaxMs':max(x[-1]for x in touches),'maxReadSpanMs':max(x[-1]for x in checks)}
 save('summary.json',diag)
 print(diag['verdict'],diag['strictPixels'],diag['sameSteps'],diag['fastestAll'],diag['tapCount'])
if __name__=='__main__':verify()
