"""Recompute the read-only minimap attribution. Per-window clocks in microseconds."""
import csv,hashlib,json,math,statistics as st,sys
from pathlib import Path
assert __debug__
here=Path(__file__).resolve().parent
old=here.parent/'p0-mobile-present-20261230'
sha=lambda b:hashlib.sha256(b).hexdigest()
def verified(name,digest):
 data=(old/name).read_bytes()
 assert sha(data)==digest
 return data.decode().splitlines()
def dist(x):
 x=sorted(x)
 return [len(x),sum(x),st.median(x),x[math.ceil(.95*len(x))-1],x[-1]]
web=list(map(json.loads,verified('web.ndjson','69c7127d02255e0b4b69c012c7f0c85838305aeb2da216d9e6cec292ab1a095a')))
t2=[int(r['cpu']) for r in csv.DictReader(verified('detail.csv','4419be0bcd439e50bf44e1086cf9591d5990758ba4497f2a1a927df733c32119'))
 if r['name']=='miniMap' and r['run']=='T2' and r['phase']!='warm']
assert len(t2)==18 and sum(t2)==71085 and len(web)==21
prior={'T2':dist(t2),'web':dist([r['other']['miniMap'] for r in web]),
 'web48_54_60':[r['other']['miniMap'] for r in web if r['step'] in (48,54,60)]}
assert prior['web48_54_60']==[1800,6900,1800]
tags=['profile','audit','control']
runs={n:json.loads((here/(n+'.json')).read_bytes()) for n in tags}
ref=runs['profile']['results']
assert len(ref)==29 and ref[8]['steps']==54 and ref[8]['position']==web[7]['position']
assert ref[18]['yaw']==0 and ref[19]['yaw']==.585 and ref[19]['pixels']!=ref[18]['pixels']
assert ref[12]['z']-ref[18]['z']>1.6
assert ref[22]['position'][0]==34 and ref[22]['position'][2]==-10
event=runs['profile']['events'][3]
assert event[1]=='pan-center' and event[2]==event[4]==ref[20]['pixels'] and event[3]!=event[2]
for tag,d in runs.items():
 rows=d['results']
 assert d['mode']==('audit'if tag=='audit'else 'profile') and not d['errors']
 assert len(rows)==29 and d['events']==runs['profile']['events']
 for j,(r,base) in enumerate(zip(rows,ref),1):
  assert r['frame']==j and r['steps']==6*j+int(j>=23)+int(j>=27) and r['delta']==6
  surface=j not in range(23,27)
  assert r['layer']==('L0'if surface else 'L+2')
  assert r['ground'] and (r['active'],r['forge'])==(106,7784)
  assert r['view']==dict(ox=r['x'],oz=r['z'],zoom=1.75) and not r['detached']
  assert all(not r[k] for k in ('pins','selected','path'))
  assert r['counts']==[3,106*surface,1006*surface,0,0,0,0,0,11,3,0]
  for k in ('state','pixels','phase','position','view','layer','yaw','queries','indexes','registered'):
   assert r[k]==base[k],(tag,j,k)
  for i,k in enumerate(['radarCPU','radarWall']):
   assert abs(r[k]-sum(pair[i] for pair in r['segments'].values()))<=7
  if tag=='audit':
   a=r['checks']
   assert a['areaCount']==a['uiOwners']==a['repeat']==a['sameAtlas']==a['sameDynamic']==3
   assert a['off']==a['masked']==int(surface)
   assert a['liveReads']==a['offReads']==a['valid']==a['paths']==a['allPaths']==5*surface
   assert a['faces']==10*surface and a['allStructures']==a['structures']==0
   assert 0<=a['checkCPU']<=r['segments'].get('foundations',[0])[0]+1
def window(r):
 o={k:dist([x[k]for x in r])for k in ('radarCPU','radarWall','allCPU','allWall')}
 o.update({k:sum(x[k]for x in r)for k in ('delta','queries','indexes')})
 o['cpuSharePct']=round(o['radarCPU'][1]*100/o['allCPU'][1],4)
 return o
def run(d):
 r=d['results'];s=r[6:22]
 seg={k:dist([v['segments'][k][0]for v in s]) for k in s[0]['segments']}
 shares={k:round(x[1]*100/sum(v['allCPU']for v in s),4) for k,x in seg.items()}
 return dict(ground=window(s),sky=window(r[22:26]),back=window(r[26:]),all=window(r),
    step54=[r[8]['radarCPU'],r[8]['radarWall']],segmentCPU=seg,shareOfCallbackPct=shares,
    phases={p:dist([x['radarCPU']for x in r if x['phase']==p]) for p in ['warm','still','walk','release','turn','sky','back']})
out={'prior':prior,'byRun':{n:run(runs[n]) for n in tags},
     'stateSequence':sha(json.dumps([r['state'] for r in ref],separators=(',',':')).encode()),
     'pixelSequence':sha(json.dumps([r['pixels'] for r in ref],separators=(',',':')).encode()),
     'walkZ':ref[12]['z']-ref[18]['z'],'audit':{k:sum(r['checks'][k]for r in runs['audit']['results'])for k in runs['audit']['results'][0]['checks']},
     'surfaceCheckCPU':sum(r['checks']['checkCPU']for r in runs['audit']['results'][6:22])}
t=json.dumps(out,indent=1)+'\n'
if sys.argv[1:]==['--check']:
 assert (here/'summary.json').read_text()==t
 print('Verified 3 x 29 callbacks, 3 x 176 total solver steps, identical RGBA and state digests, drilldown and prior measurements.')
else:
 print(t,end='')
