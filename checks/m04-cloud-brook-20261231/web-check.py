"""Summarize a single real UI run. Unsuccessful paths remain HOLD."""
from pathlib import Path
import json,hashlib,math
assert __debug__
root=Path(__file__).resolve().parent
def read(n):return json.loads((root/n).read_bytes())
def h(n):return hashlib.sha256((root/n).read_bytes()).hexdigest()
def span(items):return [min(items),max(items)]
a=read('production.json');w=read('web.json');lease=read('lease.json')
assert lease['attempts']==1 and lease['exclusive'] and lease['started']
assert lease['driver']==w['driver']==h('visit.mjs')
assert lease['web']==w['manifest']==a['manifest'] and lease['source']==a['source']
assert w['fresh'] and w['entry']=='https://appassets.androidplatform.net/index.html'
assert w['viewport']==dict(width=800,height=450)
labels={v['label']:v for v in w['states']}
events=w['events'];keys=[(v['type'],v['key'],v['steps'])for v in events if v['type']in ('keydown','keyup')]
assert all(v['trusted']for v in events)
assert all(any(v.get('id')==k and v['type']=='click'for v in events)for k in ('atlas','ws-land','wayNavigate'))
assert any(v.get('brook')=='creekwind-brook'and v['type']=='click'for v in events)
assert '去溪边观鹿'in w['offer']
t0=labels['approach']['steps']
last=labels.get('returned',w['path'][-1])['steps']
path=[p for p in w['path']if t0<=p['steps']<=last and not p['paper']]
assert path and path[0]['steps']==t0 and path[-1]['steps']==last
def xz(p):return p['p'][::2]
def gap(p,q):return math.dist(xz(p),q)
safety=all(p['locked']and p['buffers']==[1,1]and not any(p.get(k)for k in ('busy','lost','fallback','bypass','reject'))and p['restored']==p['steps'] for p in path)
quality=all(p['quality']==2 and not p['auto']and p['canvas']==[800,450]for p in path)
interval=[q['steps']-p['steps']for p,q in zip(path,path[1:])]
assert min(interval)>0
walk=sum(gap(p,xz(q))for p,q in zip(path,path[1:]))
budget={k:span([v['renderer'][k]for v in path]) for k in ['calls','triangles']}
byState={k:dict(step=p['steps'],p=p['p'],renderer=p['renderer'],hud=p['route'],toast=p['toast'])for k,p in labels.items()}
times={v['name']:v['ms']for v in w['stages']}
complete=w['status']=='COMPLETE' and lease['exit']==0 and w.get('closed')and not w['errors']
if complete:
 assert safety and quality and all(p['ground']for p in path)
 assert [k[1]for k in keys]==['KeyM','KeyM','KeyM','KeyM','KeyW','KeyW','KeyS','KeyS']and [k[0]for k in keys]==['keydown','keyup']*4
 assert labels['bank']['steps']<=labels['raised']['steps']<=keys[-2][2]<last
 assert gap(labels['bank'],[341.469,76.961])<1.22 and gap(labels['raised'],[341.469,76.961])<1.22
 assert '鹿角映水'in labels['raised']['toast']
 assert '已收录 · 芦汀见鹿'in labels['returned']['toast']and gap(path[-1],[341.464,84.848])<1.32
 assert all(any(text in p['route']for p in path)for text in ['下坡到苇湾','水鹿抬头','回上溪渡口'])
if 'return'in w['images']:
 pic=w['images']['return']
 assert h('return.jpg')==pic['sha256']and pic['steps'][0]>=last
print(json.dumps(dict(scope='One Linux offline Chromium/SwiftShader high-quality 800 x 450 run. XZ sums use sampled telemetry only, excluding the chart hop. All renderer counts are whole-frame values, not incremental cost or device performance.',
 verdict='PASS brook trusted input and stamp'if complete else'HOLD',driver=w['driver'],atlas=w['preview'],stepSpan=[t0,last],samples=len(path),maxStepGap=max(interval),allGrounded=all(p['ground']for p in path),
 guards=safety,high=quality,events=len(events),trusted=sum(v['trusted']for v in events),keys=keys,measuredXZ=walk,
 closestDryBankXZ=min(gap(p,[341.469,76.961])for p in path),lastGapToMarkerXZ=gap(path[-1],[341.464,84.848]),
 lastGapToLandingXYZ=math.dist(path[-1]['p'],labels['cw-east']['p']),budget=budget,bodies=span([p['bodies']for p in path]),colliders=span([p['colliders']for p in path]),stages=byState,
 stageMs=times,runSeconds=lease['elapsedS'],returnedScreenshot=w.get('images',{}),error=w.get('failure'),optionalCaptureError=w.get('frameError'),otherTours='NOT RUN on this browser build',android='NOT RUN'),indent=1,ensure_ascii=False))
