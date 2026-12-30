"""Check archived evidence only. Does not start the game, a browser or a benchmark."""
from pathlib import Path
from collections import defaultdict
import csv,hashlib,json,sys
assert __debug__ and len(sys.argv) in (1,3)
here=Path(__file__).resolve().parent
prior=here.parent/'p0-mobile-visible-rail-20261230'
report=json.loads((here/'evidence.json').read_text())
def read(name,digest):
 path=prior/(name+'.csv')
 assert hashlib.sha256(path.read_bytes()).hexdigest()==digest
 with path.open() as f:return list(csv.DictReader(f))
categories=read('categories','b304c022ed338fc815f62501920e6a4e25a9483cea68515a0a7e73946dd235bd')
objects=read('objects','79da04deb1ac201a62b5e4486d7c74634df4afcd18ad9b553fd368d29787982b')
views=read('views','caca2fff10f2a2b1cdaa73285c80fb1c6e8fcad0580ec72519ae9e95a2c0170d')
slots=set()
for role in ('bracket','tab'):
 c,=[x for x in categories if x['root']=='m02.ridge-tide' and x['role']==role]
 assert c['site']=='rail-lift-view.ts:31' and c['batch']=='single'
 members=[x for x in objects if x['category']==c['category']]
 assert len(members)==int(c['calls'])==72 and int(c['triangles'])==864
 assert all([x[k]for k in ('shape','color','units','triangles','transparent')]==['Box','789092','1','12','0']for x in members)
 slots.update(x['slot']for x in members)
assert len(slots)==144
assert {x['slot']for x in objects if x['color']=='789092'}==slots
assert len([x for x in views if x['railDraws']=='978' and x['view'] in ('main','mirror')])==12
p=report['previous']
assert p['pair']==len(slots)==(2*p['bays']+2)*4*2
assert p['unchanged']==(p['pair']+p['jackets'])*p['states']==860
assert p['states']==5 and p['movingAtMid']==8
for x in report['p132']['towerPerView']:
 assert x['main']==x['mirror']==([145,108,1740,1740]if x['pose']=='east'else[364,182,4368,4368])
assert report['p132']['wholeExperiment']['changed']=={'mirror':[5,1],'main':[1,1],'shadow':[0,0],'grade':[1,1]}
rx=report['rx']
for x in rx['perPose'].values():
 zeros=[[0,0,0]]*3
 expect=[[172,0,2064],[0,2,2064],[172,0,2064]]if x['x'] in (0,-75)else zeros
 assert x['main']==x['mirror']==expect and x['shadow']==zeros
assert sum(x['unchangedComparisons']for x in rx['perPose'].values())==36
a,b,c=[rx['summary'][k] for k in rx['order']]
assert a['n']+b['n']+c['n']==871
for m in (a,b,c):
 assert abs(m['steps']/60-m['simulationSeconds'])<1e-6
 assert abs(m['steps']/60*1000/m['wallMs']-m['advancePerWall'])<1e-6
 assert abs(m['n']*1000/m['rafMs']-m['rafFPS'])<1e-6
assert all(a[key]>b[key]>c[key] for key in ('rafFPS','visibleFps'))
assert b['revisitRenderP95']>max(a['revisitRenderP95'],c['revisitRenderP95'])
print('144 fixed parts, prior 172-part fixture, 36 historical pixel comparisons and 871 timing frames checked. HOLD.')

def original(source,raw):
 assert hashlib.sha256(source.read_bytes()).hexdigest()==report['factory']
 sites=json.loads((raw/'sites.json').read_bytes())
 def values(q):return sites[str(q['id'])]
 ref={}
 for n in [42,118,148,160,178,184]:
  rows=json.loads((raw/f'rows-{n}.json').read_bytes())
  for view in ['main','mirror']:
   parts=[q for q in rows if q['owner']=='rail' and q['pass']==view and values(q)['col']=='789092']
   assert len(parts)==len(set(q['id'] for q in parts))==144
   byHeight=defaultdict(list)
   for q in parts:
    m=values(q)
    assert q['branch'][-1]=='m02.ridge-tide' and m['dims'][:3]==[1,1,1]
    assert q['geometry']=='BoxGeometry' and q['material']=='MeshLambertMaterial'
    assert not q['transparent'] and not q['casts'] and q['frustum'] and q['triangles']==12
    assert q['railTest']['inside']==12 and q['instances']==1
    assert m['site'][0].startswith('rail-lift-view.ts:31:')
    line=int(m['site'][1].split(':')[1])
    assert m['site'][1].startswith('rail-lift-view.ts:')
    assert m['scale']=={82:[.175,.13,.166],83:[.05,.11,.07]}[line]
    byHeight[round((q['bbox'][1]+q['bbox'][4])/2,6)].append(line)
   assert len(byHeight)==18 and all(sorted(x)==[82]*4+[83]*4 for x in byHeight.values())
   assert len({tuple(values(q)['path'][1:]) for q in parts})==1
   snapshots={q['id']:q['bbox'] for q in parts}
   if not ref:ref=snapshots
   assert ref==snapshots
 print('Verified 1,728 submitted boxes across 12 original views and the factory source hash.')

if len(sys.argv)==3:original(Path(sys.argv[1]),Path(sys.argv[2]))
