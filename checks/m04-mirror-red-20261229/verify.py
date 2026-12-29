"""Read-only checks for the redacted Mirror Lake evidence. Python 3.10+."""
import hashlib, json, math, sys, subprocess
from pathlib import Path
assert __debug__
root = Path(__file__).resolve().parent
def read(name):
    return json.loads((root / (name + '.json')).read_text())
def sha(name):
    return hashlib.sha256((root / name).read_bytes()).hexdigest()
def length(points):
    return sum(math.dist(a,b) for a,b in zip(points,points[1:]))
def intersect(a,b):
    if b is None:
        return 0
    return math.prod(max(0, min(a[i]+a[i+2],b[i]+b[i+2])-max(a[i],b[i])) for i in (0,1))
def near(point,x,z):
    return math.hypot(point[0]-x,point[2]-z)<1.08

audit,ui=read('audit'),read('ui-check')
assert audit['base']=='27f8b162a3f680c775b34cb618b6b55fc5cbbb8a'
assert audit['before']=='705c445f257002fb47d632ab3b0a0ab7bd8dac81470d8a47cbe729ab0600b245'
assert audit['patchSHA256']==sha('lake-notice.patch')
assert audit['files']==[860,860] and audit['reverseExact'] and audit['reapplyExact'] and audit['tsc']==0
assert audit['changes']==['src/preview/m04-tour/lake.ts','src/style.css','tools/m04-69.mjs']
assert audit['effective']==57 and audit['fixedAssets']==70 and audit['reachable']==29
assert audit['storageTests']==30 and audit['rejectedBeforeRead']==6
assert audit['guards']==[86,87] and all(v==1 for v in audit['mounts'].values())
assert audit['verify']==['OK 101 '+audit[k] for k in ['baseWeb','candidateWeb']]
assert audit['baseWeb']=='a4ca0ad8662317219da5af69f9cfbc1b49299d58474346614fd7d92f8c83d05e'
assert ui['matchingPriorContracts']==25 and len(set(ui['cases']))==7
assert ui['geometryFileSHA256']=='6a20a764a29243db560649a94f9b2582175dcea40503cf677b9eb952834aaa55'
assert ui['trail']['offset']<.05 and ui['trail']['z']>86

# The initial approach is an independent, interrupted run with its actual
# sample precision. Never splice it into the input log of a finished session.
app=read('approach')
assert app['driverCommit']=='f3a89700dcf6e8761a2292c8678ab2dc64b2a00f'
assert app['states'][0]['region']=='风语草原' and app['states'][-1]['region']=='镜月湖泊'
assert app['states'][-1]['steps']==685 and app['states'][-1]['notice']['opacity']>.9
assert app['states'][-1]['route'].find('东灯收小记')>=0
assert app['states'][-1]['notice']['box'][1]-sum(app['states'][-1]['notice']['button'][1::2])==24
for s in app['states']:
    assert s['fallback']==s['bypass']==0 and s['restored']==s['steps']
    assert s['quality']==2 and not s['busy'] and not s['auto'] and not s['online']
    assert s['viewport']==s['canvas']==[992,600] and s['colliders']==19623 and s['bodies']==627
for key,h in app['images'].items():
    assert sha('approach-'+key+'.jpg')==h
first=app['samples'][:app['approachPoints']]
pts=[row['xyz'] for row in first]
tr=ui['trail']
assert math.dist(pts[0],[tr['x'],tr['floor'],tr['z']])<.4 and near(pts[-1],-15.5,75.5)
assert all(a['step']<=b['step'] for a,b in zip(first,first[1:]))
assert abs(length(pts)-app['approachMetres'])<1e-6
assert set(s['control'] for s in first)=={'sample','w','a'}
print('meadow connection',round(length(pts),3),'m')
# Stationary control. Same 992 x 600, east save, yaw and step as the
# original branch's initial sample. These are render counts, not timings.
f=read('focus')
assert f['mode']=='focus' and f['manifest']==audit['candidateWeb'] and f['entries']==101
assert f['position']==read('desk')['position'] and f['fixture']==read('desk')['fixture']
assert f['ordinary']=='蕨林东口' and f['syntheticUnchanged'] and not f['fresh'] and not f['errors']
assert f['input']==['m','步行导航','/沿花岸看双鲤/','m','步行导航','步行目标 蕨林东口']
assert sha('focus.jpg')==f['frames']['heading'][1]
start=f['states'][0]
assert start['steps']==12 and start['renderer']=={'calls':4055,'triangles':5427548}
assert start['p']==[-15.49991512298584,2.047454490661621,75.49958038330078]
ref=root.parent/'m04-mirror-four-20261229'/'walk.json'
if ref.exists():
    assert hashlib.sha256(ref.read_bytes()).hexdigest()=='3ee8619fb32e4e6936e647cedd8c800fee2e8ce0074c55075b34c69ea91e21ea'
    old=json.loads(ref.read_bytes())
    assert old['manifest']==audit['baseWeb'] and old['position']==f['position']
    for field in ['p','steps','renderer','bodies','colliders','canvas','viewport','quality','auto']:
        assert start[field]==old['states'][0][field]
for state in f['states']:
    assert not state['busy'] and state['steps']==state['restored'] and state['fallback']==state['bypass']==0
    assert state['quality']==2 and state['viewport']==state['canvas'] and not state['auto'] and not state['online']
    assert state['colliders']==19623 and state['bodies']==627 and math.dist(state['p'],start['p'])<.02
for tag,w,h,gap in [('depart',992,600,24),('width667',667,375,14.5),('width568',568,320,9),('width992',992,600,24)]:
    state=f['notices'][tag]
    assert state in f['states'] and state['viewport']==[w,h]
    m=state['notice']
    x,y,width,height=m['box']
    assert '沿花岸向西' in m['text'] and m['marker'] and m['pointer']=='none' and max(m['overflow'])<=1
    assert x>=0 and y>=0 and x+width<=w and y+height<=h
    assert not m['coarse'] and bool(m['stick'])==(w<940)
    assert all(intersect(m['box'],m[id])==0 for id in ['button','map','route','stick'])
    assert abs(y-sum(m['button'][1::2])-gap)<.01
    if tag=='depart':assert m['opacity']==m['target']==1
ordinary=f['states'][-1]['notice']
assert ordinary['text']=='已设置导航 · 蕨林东口' and not ordinary['marker']
assert ordinary['box'][0]+ordinary['box'][2]/2==496 and ordinary['box'][1]==114
print('Focus frame, width checks and return to ordinary placement passed')

chosen=read('frames')

for mode in ['desk','touch']:
    t=read(mode)
    mobile=mode=='touch'
    vp=[844,390] if mobile else [992,600]
    assert t['mode']==mode and t['manifest']==audit['candidateWeb'] and t['completed']=='朱鲤'
    assert t['position']['layer']=='L0' and t['position']['yaw']==0
    assert t['position']['region']=='windstars.base.site.mirror'
    assert t['position']['xyz']==[-.5,1.55,3.5]
    assert t['fixture']=='0edee4906e9cc78689d691489b3a9a4e0a92e04051d8b9afb4c74ab5fb5d1809'
    assert not t['fresh'] and t['syntheticUnchanged'] and t['entries']==101 and t['errors']==[]
    assert (t['viewport']['width'],t['viewport']['height'])==tuple(vp)
    assert t['input'].count('步行导航')==3 and t['input'].count('/朱鲤追霞/')==1
    assert all('传送' not in k and '青鲤' not in k for k in t['input'])
    if mobile:
        assert t['input'].count('地图')==3 and t['input'].count('松开摇杆')>=4
        assert all('摇杆'+k in t['input'] for k in '西北南东')
    else:
        assert t['input'].count('m')==3
        assert all(k+' down' in t['input'] and k+' up' in t['input'] for k in 'wasd')
    assert len(t['menus'])==3 and '沿花岸看双鲤' in t['menus'][0]
    assert all(k in t['menus'][1] for k in ('朱鲤追霞','青鲤逐浪'))
    assert all(k in t['menus'][2] for k in ('已收录','朱鲤衔来'))
    states=t['states']
    for state in states:
        assert state['quality']==2 and not state['auto'] and not state['online'] and state['ready']=='1'
        assert state['viewport']==state['canvas']==vp and state['notice']['coarse']==mobile
        assert state['colliders']==19623 and state['bodies']==627 and not state['busy']
        assert state['steps']==state['restored']>0 and state['bypass']==state['fallback']==0
    assert all(a['steps']<=b['steps'] for a,b in zip(states,states[1:]))
    assert near(states[0]['p'],-15.5,75.5)
    assert any('已看清双鲤' in s['route'] and '风车' not in s['context'] and
               math.dist(s['p'],t['west'])<.01 for s in states)
    assert near(t['west'],-21.35,73.08) and near(t['east'],-15.5,75.5)
    wind=math.hypot(t['west'][0]+24,t['west'][2]-85)
    assert wind>11 and abs(t['west'][1]-1.72)<.69
    n=t['approachLegs']
    assert n==0 and len(t['path'])==n+4
    legs=[]
    for leg in t['path']:
        assert len(leg)>=3 and leg[0]['grounded'] and leg[-1]['grounded']
        assert all(p['fallback']==0 and not p['busy'] for p in leg)
        assert all(a['step']<=b['step'] for a,b in zip(leg,leg[1:]))
        legs.append([p['xyz'] for p in leg])
    assert all(math.dist(a[-1],b[0])<.20 for a,b in zip(legs,legs[1:]))
    outward=length(sum(legs[n:n+2],[]))
    back=length(sum(legs[n+2:],[]))
    assert near(legs[-1][-1],-15.5,75.5) and abs(legs[-1][-1][1]-2)<.69
    assert math.dist(t['east'],legs[n][0])<.20
    assert math.dist(t['west'],legs[n+1][-1])<.20
    assert math.dist(t['notices']['return']['p'],legs[-1][-1])<.20
    gaps=[]
    for key,word,hint in [('depart','沿花岸向西','西灯'),('orbit','听湖风','月顶'),
                          ('crown','循花岸','东灯收小记'),('return','朱鲤衔来','')]:
        s=t['notices'][key]
        m=s['notice']
        assert s in states and word in m['text'] and hint in s['route']
        assert m['marker'] and m['pointer']=='none' and max(m['overflow'])<=1
        assert m['button'] and m['route'] and m['map'] and (not mobile or m['stick'])
        x,y,w,h=m['box']
        assert x>=0 and y>=0 and x+w<=vp[0] and y+h<=vp[1]
        assert all(intersect(m['box'],m[id])==0 for id in ['button','map','route','stick'])
        gaps.append(y-m['button'][1]-m['button'][3])
    assert min(gaps)>0 and all(abs(g-(11.812 if mobile else 24))<.01 for g in gaps)
    assert '流灯茶棚' in states[-1]['route']
    assert sha(mode+'-journal.jpg')==t['journal']
    assert 'depart' in chosen[mode] and 'crown' in chosen[mode]
    for label,(source,index) in chosen[mode].items():
        assert source in ('heading','release','homebound','stamp')
        photo=mode+'-'+label+'.jpg'
        assert (root/photo).read_bytes()[:2]==b'\xff\xd8'
        assert type(index) is int and index>=0 and sha(photo)==t['frames'][source][index]
    print(mode,'metres outward / back / loop / gap / windmill',
          [round(v,3) for v in (outward,back,outward+back,math.dist(legs[n][0],legs[-1][-1]),wind)])
    print('steps',states[-1]['steps'],'minimum vertical clearance',round(min(gaps),3),'CSS px')
    print('xyz',[[round(n,3) for n in p] for p in [legs[0][0]]+[leg[-1] for leg in legs]])
subprocess.run([sys.executable,root/'plot.py','--check'],check=True)
print('Verified evidence for',audit['candidateWeb'])
