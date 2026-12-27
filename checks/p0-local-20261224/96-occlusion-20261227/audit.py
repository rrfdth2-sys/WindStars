"""Compare original runs, check the explicit failure witnesses and emit a reader-friendly pass table."""
from records import here,read,unpack
from verify import LANES,STATIC,split,verify,entries
from drift import comparison
from collections import Counter
import csv,io,json,sys
def table():
 assert read('inputs.json')==read('original-after.json')
 assert comparison(read('original-first.json'))==read('drift.json')
 assert verify()==read('result.json')
 m,a=split(unpack('instrumented'));other=unpack('control');n,b=split(other)
 assert m['groups']==n['groups'] and m['shaft']==n['shaft'] and m['west']==n['west']
 assert m['depth'] and not n['depth']
 assert m['launcherHash']==n['launcherHash'] and m['expected']==n['expected']
 assert m['browser']==n['browser'] and m['gpu']==n['gpu']
 assert m['view']==n['view']
 assert entries(unpack('instrumented'),'end')[0]['end']<=n['start']
 assert all(d['queryCount']==d['syncReady']==0 for d in b)
 assert all(d['trace']['render']>0 for d in a+b)
 assert all(d['trace']['draw']==sum(d[k]['draw'] for k in (*LANES,'post')) for d in a+b)
 assert Counter(g['family'] for g in m['groups'])=={'adit':1,'bore-direct':2,'lantern':28,'lower-earthwork':6,'lower-sleepers':1,'lower-track':3,'mine-shell':3,'shaft-steel':9,'west-decoration':10}
 for g in m['groups']:
  if g['family'] in STATIC:assert g['valid'] and g['kind']=='static' and g['cast']==g['receive']==0
  elif g['family']=='shaft-steel':assert g['valid'] and g['kind']=='aperture' and g['cast']==g['receive']==0
  else:assert g['kind']!='static'
 for f in a:
  for k in ('main','mirror'):
   p=f[k]
   for r in p['rows']:
    if r[2]<0:continue
    z=m['groups'][r[2]]
    if z['kind'] in ('static','aperture'):
     assert r[1] in (*STATIC,'shaft-steel') and r[6] in (0,1)
  assert not any(t[1] in (*STATIC,'shaft-steel') for t in f['shadow']['rows'])
 assert all(sum(d['trace']['steps'] for d in arm)==132 for arm in (a,b))
 assert all(d['trace']['solverCalls']==6 and not d['trace']['fallback'] and d['trace']['active']==106 for d in a+b)
 assert [d['tag'] for d in a if d['pose'] is None]==['meadow','still','right','left','back','walk','night','high','follow']
 assert a[2]['input']==[['pointerdown',640,435,2],['pointermove',1040,420,2]]
 assert a[3]['input']==[['pointermove',210,455,2]] and a[4]['input']==[['pointermove',640,435,2]]
 assert a[5]['input']==[['pointerup',640,435,0],['keydown','ControlLeft'],['keydown','KeyW']]
 assert a[6]['input']==[['keyup','KeyW'],['keyup','ControlLeft']]
 # Verify the cross-camera counterexample and the immediate zero-to-positive switches.
 def lookup(frame,k,idx):return next(row for row in frame[k]['boxes'] if row[0]==idx)
 def hit(frame,k,obj):return next(r[6] for r in frame[k]['rows'] if r[0]==obj)
 assert 13138 in m['groups'][57]['ids'] and m['groups'][57]['family']=='lower-earthwork'
 assert a[19]['tag']=='edge-in' and lookup(a[19],'main',57)[2]==0 and lookup(a[19],'mirror',57)[2]==1
 assert hit(a[19],'main',13138)==0 and hit(a[19],'mirror',13138)==1
 assert not a[20]['mirror']['draw'] and a[20]['tag']=='edge-out'
 assert a[4]['tag']=='back' and hit(a[4],'mirror',13100)==1 and lookup(a[4],'mirror',51)[2]==1
 for idx in (32,33):
  assert lookup(a[7],'main',idx)[2]==0
  assert all(not r[6] for r in a[7]['main']['rows'] if r[2]==idx)
  assert any(r[6] for r in a[8]['main']['rows'] if r[2]==idx)
 assert a[12]['tag']=='ridge-cut' and a[13]['tag']=='ridge-down'
 steps=lambda f:{r[0]:r[6] for r in f['main']['rows'] if r[1]=='shaft-steel'}
 before,after=map(steps,a[12:14])
 assert sum(hit==1 and before.get(k)==0 for k,hit in after.items())==28
 for i in (12,13,14,15):
  assert not any(box[2]==0 for box in a[i]['main']['boxes'] if m['groups'][box[0]]['family'] in (*STATIC,'shaft-steel'))
 result=read('result.json')
 assert result['decision']['status']=='HOLD' and result['decision']['skipped']==result['decision']['runtimeChanges']==0
 assert result['sameBuild']['differentMonitoredOrder']==[]
 assert all(m['groups'][idx]['family']=='lantern' for _,_,idx in result['positiveInCoveredBox'])
 assert result['guard']=={'immediate':0,'actual':12408,'rect':1180,'rectOccluded':597,'controls':72,'guardBypass':217,'terrainCopies':1370,'total':13660}
 assert result['screen']['first']=={'total':4519,'tower':256,'lower':42,'upperPercent':.9294,'allDiagnostic':465}
 assert result['screen']['all']=={'total':56799,'tower':2854,'lower':506,'upperPercent':.8909,'allDiagnostic':5274}
 assert sum(t['pixels'] for t in result['sameBuild']['images'].values())==47153152
 assert [result['sameBuild']['images'][k]['different'] for k in LANES]==[5,32,0]
 for file,rc in [('census.guard.jsonl',1),('probe.guard.jsonl',0)]:
  v=[json.loads(r) for r in (here/file).read_text().splitlines()]
  assert v[-1]['phase']=='finish' and v[-1]['code']==rc and not v[-1]['stopped']
  assert len([x for x in v if x['phase']=='launch'])==1
  i=next(i for i,x in enumerate(v) if x['phase']=='launch')
  assert i>=3 and all(x['markers']==0 and x['hotPeers']==0 and x['cpu']<26 and x['memMiB']>=5400 for x in v[i-3:i])
  assert all(x.get('markers',0)<=1 for x in v[i:])
 out=io.StringIO();w=csv.writer(out,lineterminator='\n')
 w.writerow(['id','view','camera','pass','draw','triangles','shaft_draw','shaft_hit','shaft_covered','lower_draw','lower_hit','lower_covered','actual_terrain_draw','query_rect','original_pixels','diff_pixels','max_channel_delta','control_frame_render_ms','probe_frame_render_ms'])
 px={d['k']:d for d in entries(other,'pixels')}
 for j,(probe,ctl,info) in enumerate(zip(a,b,result['views']),1):
  for lane in LANES:
   s=info['lanes'][lane];key=probe['tag']+'/'+lane
   if key not in px:assert lane=='mirror' and not s['draw'];continue
   im=px[key]
   assert s['draw']==probe[lane]['draw']==ctl[lane]['draw'] and s['tri']==probe[lane]['tri']==ctl[lane]['tri']
   assert probe[lane]['terrainCalls']==ctl[lane]['terrainCalls']
   w.writerow([j,probe['tag'],'diagnostic' if probe['pose'] else 'game',lane,s['draw'],s['tri'],s['tower'][0],s['tower'][2],s['towerCovered'],s['lower'][0],s['lower'][2],s['lowerCovered'],probe[lane]['terrainCalls'],s['passQueries'],im['n'],im['count'],im['max'],round(ctl['trace']['render'],3),round(probe['trace']['render'],3)])
 assert len(out.getvalue().splitlines())==59
 return out.getvalue()
if __name__=='__main__':
 f=here/'passes.csv';out=table().encode()
 if '--write' in sys.argv:f.write_bytes(out)
 assert f.read_bytes()==out
 print('HOLD / 22 pairs / 58 pass records / original 69 intact')
