"""Export only synthetic foot tracks, input choices and summary counters. No host or profile data."""
import csv,gzip,hashlib,io,json,math,sys
from pathlib import Path
assert __debug__
out=Path(__file__).resolve().parent
read=lambda p:json.loads(p.read_bytes())
def save(name,obj):
 (out/name).write_text(json.dumps(obj,ensure_ascii=False,allow_nan=False,indent=1)+'\n')
def tab(name,fields,rows):
 s=io.StringIO()
 w=csv.writer(s,lineterminator='\n')
 w.writerow(fields.split())
 w.writerows(rows)
 data=s.getvalue().encode()
 (out/name).write_bytes(gzip.compress(data,mtime=0) if name.endswith('.gz') else data)
def xyz(r):return [r[k] for k in 'xyz']
def rows(path):return [json.loads(l) for l in path.read_text().splitlines()]
def export(stock,guided):
 stage=read(out/'stage.json')
 result={}
 marks=[]
 for tag,folder in [('stock',stock),('hud',guided)]:
  d=read(folder/'complete.local.json')
  t=d['trip']
  assert d['state']=='AT_STATION' and d['guided']==(tag=='hud')
  assert d['source']==stage['candidate' if tag=='hud' else 'base']
  assert (folder/'commands.jsonl').read_bytes()==(out/('arrows.jsonl' if tag=='hud' else 'commands.jsonl')).read_bytes()
  a=rows(folder/'path.local.jsonl')
  assert [r['n'] for r in a]==list(range(1,d['ticks']+1))
  assert a[-1]==t['final'] and xyz(a[23])==t['start'] and t['start']==[-86.00006866455078,9.29403938293457,-87.43472290039062]
  assert t['fleet']==[5,2] and t['keys']==8 and t['saves']==0 and t['receiver']==[True]*3
  assert t['flags']==57 and t['snap']==dict(index=0,visited=[])
  assert t['strictEvents'][0]==[1,3,'air',3,4] and not t['airOpen']
  air=[r['n'] for r in a[23:] if not r['ground']]
  assert not air or (tag=='hud' and len(air)==1 and -86<a[air[0]-1]['x']<-85 and -185<a[air[0]-1]['z']<-183)
  assert all(a[n]['ground'] for n in air)
  assert t['solves']==t['solver']['steps']==t['solver']['restored']==t['sealed']['controllers']==len(a)
  assert not t['solver']['bypass'] and t['sealed']['buffers']==[True]*2 and t['sealed']['total']==7784
  assert all(not(r['wall'] or r['water'] or r['overlap']) and r['hp']==100 and r['cap'] and r['ray'] is not None for r in a[23:])
  assert all(r['steps']==r['restored']==r['n'] and not r['bypass'] and r['active']==t['startActive']+r['wake']-r['retire'] for r in a)
  assert a[-1]['gap']<.35 and a[-1]['call'] and a[-1]['button']=='召唤潮汐矿车'
  flash=t['sealed']
  trace='n x y z layer ground wall water overlap cap ray ny hp active wake retire steps restored bypass call i'
  tab(tag+'.csv.gz',trace,([r[k] for k in trace.split()] for r in a))
  result[tag]=dict(source=d['source'],state=d['state'],mounted=d['events'][0],steps=len(a),start=t['start'],arrival=xyz(a[-1]),stationGap=a[-1]['gap'],firstCall=next(r['n'] for r in a if r['call']),button=a[-1]['button'],sampleCount=len(a)-23,xyz=t['total'],xz=sum(math.dist(xyz(r)[::2],xyz(s)[::2]) for r,s in zip(a[23:],a[24:])),maxXYZ=max(r['ds'] for r in a[24:]),maxXZ=max(math.dist(xyz(r)[::2],xyz(s)[::2]) for r,s in zip(a[23:],a[24:])),extraVs75=t['total']-141.674,ungroundedStartup=t['strictEvents'][0],ungroundedRoute=air,startActive=t['startActive'],endActive=flash['active'],peakActive=max(r['active'] for r in a),wake=flash['wokenHandles'],retire=flash['retiredHandles'],solverBypass=t['solver']['bypass'],solves=t['solves'],restored=t['solver']['restored'],sealed=flash['total'],buffers=flash['buffers'],receiver=t['receiver'],keys=t['keys'],saves=t['saves'],fleet=t['fleet'],stationary=t['cars'],visited=t['snap']['visited'],menu=t['menu'],messages=t['messages'],choices=len(t.get('decisions',[])))
  def mark(n,label):
   r=a[n-1];marks.append([tag,n,label,*[round(v,6) for v in xyz(r)],r['layer'],round(r['total'],6),r['call']])
  if tag=='stock':
   for z in t['segments']:mark(z['n'],z['label'])
  else:
   mark(24,'银松林站')
   decisions=t['decisions']
   assert [n for n,*_ in decisions]==list(range(25,t['cues'][-1][0],6))
   assert all(a[n-1]['hint']==cue for n,cue,_,_ in decisions)
   tab('controls.csv','n i cue shift amplitude',([n,a[n-1]['i'],cue,int(fast),amp] for n,cue,fast,amp in decisions))
   assert {r['i'] for r in a}==set(range(23))
   for i in range(1,23):
    end=next(r for r in reversed(a) if r['i']==i)
    mark(end['n']+1,end['hint'].split(' · ')[0][2:])
   mark(len(a),'松岭南站 · 松杆站稳')
 tab('waypoints.csv','run n landmark x y z layer cumulativeXYZ call',marks)
 save('report.json',result)
if __name__=='__main__':export(*(Path(x) for x in sys.argv[1:]))
