"""Recheck public evidence without a private game. Read-only. No external libraries."""
import hashlib,json,math,subprocess,sys
from pathlib import Path
p=Path(__file__).resolve().parent
assert __debug__
def sha(f):return hashlib.sha256((p/f).read_bytes()).hexdigest()
def log(label):return json.loads((p/(label+'.json')).read_text())
a=log('audit');g=log('geometry');t=log('contracts');b=log('blender')
old=log('before');new=log('walk')
assert sha('mirror.patch')==a['patchSHA256']
assert a['base']=='63de75b59f15aaf1cebbc80daa60313360e010ab'
assert a['before']=='701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae'
assert a['files']==[857,860] and a['reverseExact'] and a['reapplyExact'] and a['tsc']==0
assert a['effective']==57 and a['fixedAssets']==70 and a['storageTests']==30 and a['rejectedBeforeRead']==6
assert a['guards']==[83,86] and all(n==1 for n in a['mounts'].values())
assert a['verify']==['OK 101 '+s for s in [a['baseWeb'],a['candidateWeb']]]
assert a['baseWeb']==old['manifest'] and a['candidateWeb']==new['manifest']
assert old['position']==new['position']==dict(region='windstars.base.site.mirror',layer='L0',xyz=[-.5,1.55,3.5],yaw=0)
assert old['fixture']==new['fixture']==g['fixtureSHA256']=='0edee4906e9cc78689d691489b3a9a4e0a92e04051d8b9afb4c74ab5fb5d1809'
assert g['triangles']==b['triangles']==sum(x['triangles'] for x in g['parts'])
assert g['geometrySHA256']==b['geometrySHA256'] and g['fishBoundsChecks']==b['checkedMatrices']==316
assert b['maxBoundsErrorMetres']<.0001 and b['maxMatrixError']<.0001 and b['readBack']
assert g['fishDirectionChecks']>=265 and g['minNoseTangentDot']>.78
assert g['meshesVisibleNear']==4 and g['meshesVisibleBeyondRange']==g['meshesVisibleUnderground']==0
assert g['newLights']==g['newMaterials']==g['newColliders']==g['newTextures']==b['lights']==0
assert len(g['watersites'])==7 and all(w['body']=='moon-lake' and w['water']==0 for w in g['watersites'])
assert t['count']==len(set(t['cases']))>=25 and g['westWindmillMargin']>0
for run in [old,new]:
 assert run['viewport']==dict(width=992,height=600) and not run['fresh'] and run['syntheticUnchanged']
 assert run['entries']==101 and run['errors']==[]
 for state in run['states']:
  assert state['quality']==2 and not state['auto'] and not state['online'] and state['ready']=='1'
  assert state['viewport']==state['canvas']==[run['viewport']['width'],run['viewport']['height']]
  assert state['bodies']==627 and state['colliders']==19623
  assert state['bypass']==state['fallback']==0 and state['restored']==state['steps']>0 and not state['busy']
for label,frame,run in [('before','shore',old),('after','shore',new)]+[(i,i,new) for i in ['watch','choice','orbit','crown','journal']]:
 f=label+'.jpg'
 assert sha(f)==run[frame]
 assert (p/f).read_bytes()[:2]==b'\xff\xd8'
for i in (0,1):assert math.dist(old['states'][i]['p'],new['states'][i]['p'])<.012
assert old['states'][1]['hidden'] and new['states'][1]['hidden']
assert len(new['path'])==4 and len(new['menus'])==3 and new['input'].count('步行导航')==3
assert '沿花岸看双鲤' in new['menus'][0]
assert all(s in new['menus'][1] for s in ['朱鲤追霞','青鲤逐浪'])
assert '已收录' in new['menus'][2] and new['completed'] in new['menus'][2]
assert all(any(k in s['route'] for s in new['states']) for k in ['已看清双鲤','月顶','东灯收小记'])
segments=[]
for leg,key in zip(new['path'],['a','w','s','d']):
 assert any(v.endswith(key+' down') for v in new['input']) and key+' up' in new['input']
 assert len(leg)>=3 and all(row['fallback']==0 and not row['busy'] for row in leg)
 assert leg[0]['grounded'] and leg[-1]['grounded']
 assert all(u['step']<=v['step'] for u,v in zip(leg,leg[1:]))
 segments.append([x['xyz'] for x in leg])
start,end=segments[0][0],segments[-1][-1]
west=new['west']
assert math.hypot(west[0]+21.35,west[2]-73.08)<1.08 and math.dist(start,end)<1.35
assert math.hypot(west[0]+24,west[2]-85)>11
assert any('已看清双鲤' in r['route'] and '风车' not in r['context'] and math.dist(west,r['p'])<.005 for r in new['states'])
assert math.hypot(end[0]+15.5,end[2]-75.5)<1.08
length=sum(math.dist(a,b) for seg in [segments[0]+segments[1],segments[2]+segments[3]] for a,b in zip(seg,seg[1:]))
assert 12<length<22
priorCheck=log('west-check')
assert priorCheck['manifest']==new['manifest'] and priorCheck['position']==new['position']
assert priorCheck['initial']['steps']==old['states'][0]['steps']==24
assert priorCheck['initial']['p']==old['states'][0]['p']
assert priorCheck['initial']['quality']==old['states'][0]['quality']==2
assert priorCheck['atTurn']<11<priorCheck['atWatch']
assert '风车' in priorCheck['afterA']['context'] and not priorCheck['afterW']['context']
assert priorCheck['afterW']['steps']==priorCheck['afterW']['restored']==276
assert priorCheck['afterW']['fallback']==priorCheck['afterW']['bypass']==0
first=log('siting')
assert first['manifest']!=new['manifest'] and first['input']!=new['input']
assert first['watch']==sha('siting.jpg') and first['syntheticUnchanged']
x,y,z=first['foot']
assert math.hypot(x+24,z-85)<11
subprocess.run([sys.executable,p/'plot.py','--check'],check=True)
print('Web',new['manifest'])
print('Start, west, back',[[round(n,3) for n in pt] for pt in (start,west,end)])
print('Sampled path (m)',round(length,3),'end gap (m)',round(math.dist(start,end),3))
print('Final solver',new['states'][-1]['steps'],'fallback',new['states'][-1]['fallback'])
print('Step 24',[r['renderer'] for r in [old['states'][0],priorCheck['initial']]])
print('Browser first reading',[(r['states'][0]['steps'],r['states'][0]['renderer']) for r in [old,new]])
print('Evidence check passed')
