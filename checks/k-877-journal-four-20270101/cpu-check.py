"""Read-only, deterministic audit of the recorded CPU evidence. No save material is required."""
from pathlib import Path
import json,lzma,hashlib,math,sys,collections
if not __debug__:raise SystemExit('assertions required')
here=Path(__file__).resolve().parent
parent=here.parent/'k-877-eco-journal-20270101'
if not parent.is_dir():parent=Path(sys.argv[1]).resolve()
def sha(x):return hashlib.sha256(x).hexdigest()
def digest(p):return sha(p.read_bytes())
def rows(a,t):return [e for e in a if e['event']==t]
def files(x):return json.loads((here/x).read_bytes())
def span(s,key):
 v=[f[key]for f in s]
 return [min(v),max(v)]
def gap(p,q):return math.hypot(p[0]-q[0],p[2]-q[2])
def path(s):return sum(gap(a['p'],b['p'])for a,b in zip(s,s[1:]))
def byname(a):return {x['name']:x for x in rows(a,'slot')}
def notes(s):return [i.rsplit('.',1)[1]for i in s['visits']if i.startswith(journal)]
def one(q):assert len(q)==1,q[:1];return q[0]
def where(s,n):return [round(t,4)for t in one([x for x in s if x['n']==n])['p']]
journal='windstars.base.journal.'
network='windstars.base.network.'
info=files('launcher.json')
build=files('build.json')
assert info['source']==build['source']=='2c70af1782e3f8b29d75767b9ff8cb3a83ae0d2c189b2fd5dc6d90936ab0e38e'
assert info['web']==build['manifest']=='94f373cf6d12dc75ce3d63a56b2d94620ac70d517abde264e088aee502eb632b'
assert build['sourceFiles']==877 and info['art']==70 and build['entries']==101
for f in ('build.json','launcher.json'):assert digest(here/f)==digest(parent/f)
b2=parent/'B2.jsonl'
assert digest(b2)=='a1f7b84ce4b59386968f36bd15b0aa6b89e5860bd582fee6f79f66bc5dd4d722'
old=list(map(json.loads,b2.read_bytes().splitlines()))
origin=old[-1]['storage']
assert old[-1]['event']=='exit'and origin['visits']==['windstars.base.trail.summit',journal+'windward']
assert origin['stars']==origin['quests']==origin['items']==[] and origin['quality']==2
assert len(origin['keys'])==3 and origin['mirror'] and origin['navigation']
report=dict(baseline=info['source'],manifest=info['web'],host='CPU, original game callbacks, no WebGL or trusted peripherals',previousB2=digest(b2),inherited=origin['sha'])
def load(mode):
 data=lzma.decompress((here/(mode+'.jsonl.xz')).read_bytes())
 a=list(map(json.loads,data.splitlines()))
 assert a[0]['event']=='startup' and a[-1]['event']=='exit'and a[0]['mode']==a[-1]['mode']==mode
 assert not set(r['event']for r in a)-set('startup exit command slot sample leg observed keydown keyup pointer map button panel card'.split())
 assert all(x['n']<=y['n']for x,y in zip(a,a[1:]))
 assert all(x['seen']for x in rows(a,'observed'))
 assert a[0]['pin']==dict(old[0]['pin'],driver=digest(here/'four.mjs'))
 inputs=[r['input']for r in rows(a,'command')]
 assert inputs==(here/(mode+'.inputs')).read_text().splitlines() and inputs[-1]=='finish'
 keys=set()
 for r in a:
  if 'storage'in r:
   v=r['storage']
   assert len(v['visits'])==len(set(v['visits']))
   for k in ('keys','navigation','mirror','stars','quests','items','unlocked','quality'):assert v[k]==origin[k],(k,r['n'])
  if r['event']in ('pointer','keydown','keyup'):assert not r['trusted']
  if r['event']=='keydown':
   assert r['code']not in keys
   keys.add(r['code'])
  if r['event']=='keyup':keys.remove(r['code'])
  if r['event']=='card':assert '循星之旅　1 / 7　流灯茶棚'in r['text'] and r['count']=='0'
  if r['event']=='leg':assert r['reached'] and r['kind']=='walk' and r['sum']>0
 assert not keys and len(rows(a,'card'))==2
 assert len(byname(a))==len(rows(a,'slot'))
 samples=rows(a,'sample')
 assert len(samples)==a[-1]['frameCount']and samples[-1]['n']==a[-1]['n']
 assert all(0<e['n']-f['n']<=7 for f,e in zip(samples,samples[1:]))
 for s in samples:
  assert s['steps']==s['n']==s['restored']and not s['bypass'] and not s['fallback']
  assert s['hp']=='100%'and s['q']==2 and not s['adaptive'] and not s['busy']
  assert s['capsule']=='true'and s['bones']==65 and s['clips']==28 and s['count']=='0'
  assert (s['owned'],s['vehicles'],s['lifts'])==(7784,5,2)and s['locked'] and s['buffers']==[True,True]
 assert samples[0]['ground']and samples[-1]['ground']and samples[-1]['run']=='奔跑'
 report[mode]=dict(logSHA256=sha(data),logBytes=len(data),inputs=len(inputs),points=len(a),frames=len(samples),steps=a[-1]['n'],keysDown=len(rows(a,'keydown')),buttons=len(rows(a,'button')),active=span(samples,'active'),colliders=span(samples,'colliders'),slotCount=len(rows(a,'slot')),strictAllSamplesGround=all(s['ground']for s in samples))
 return a,samples,byname(a)
a,s,m=load('collect')
b,t,v=load('restart')
assert a[0]['storage']==origin and a[0]['entryObserved']==b[0]['entryObserved']
assert a[-1]['storage']==b[0]['storage']
assert a[-1]['storage']==m['final']['storage']
assert b[-1]['storage']==v['final']['storage']
assert a[0]['pin']==b[0]['pin']and a[0]['pin']['manifest']==info['web']
assert rows(a,'panel')[0]['heading']=='已收录 · 风写在松梢'
assert [p['request']for p in rows(a,'panel')if p['key']=='hill']==['read']

tour=[
 ('aerie','L+2','constellation-1','云环逐隼','看金隼穿环','结束观隼指引','重访云环','WS'),
 ('cascade','L-2','cascade','一滴过双檐','沿北壁寻露','结束寻露指引','再访双檐','DDA'),
 ('roost','L0','fern-mouth','月耳菌上的夜哨','沿林径看双鸮','结束观鸮指引','再看林鸮','WS'),
 ('brook','L0','jade-entrance','芦汀见鹿','去溪边观鹿','结束观鹿指引','重访芦汀','WS')]
def slot(d,name):return d[name]['storage']
def at(d,name):return d[name]['n']
def offered(p,name):return any(name in x for x in p['buttons'])
def award(f):return f['hint'] if f['hint'].startswith(('已收录 · ','再访 · '))else f['toast']
def found(records,key):return [r for r in records if r['key']==key]
def sample_legs(legs):
 assert legs and all(not x['air']for x in legs)
 return round(sum(x['sum']for x in legs),4)
def commands(aa):return [q['control']for q in rows(aa,'button')]
def inspect_walk(aa,fr):
 for r in rows(aa,'leg'):
  i=aa.index(r)
  start=max(k for k in range(i)if aa[k]['event']=='keydown')
  assert aa[start]['code']=='Key'+r['keyName']
  chunk=aa[start:i]
  assert [z['code']for z in rows(chunk,'keyup')]==[aa[start]['code']]
  steps=rows(chunk,'sample')
  assert len(steps)>=6 and steps[-1]['n']==r['n']
  assert all(j['label']=='walk'+r['keyName']for j in steps[:-5])
  assert all(j['label']=='settle'for j in steps[-5:])
  assert steps[-1]['p']==r['end']and steps[-1]['ground']
  assert sum(not z['ground']for z in steps)==r['air']
  assert abs(path([dict(p=r['start'])]+steps)-r['sum'])<1e-6
inspect_walk(a,s)
inspect_walk(b,t)
expected=origin['visits'].copy()
assert len(rows(a,'map'))==4 and not rows(b,'map')
report['newNotes']=[]
for (k,layer,token,title,start,cancel,repeat,sequence),jump in zip(tour,rows(a,'map')):
 id=network+token
 assert jump['id']==id and jump['layer']==layer and id in jump['options']
 assert commands(a).count(id)==1 and commands(a).count(start)==2 and commands(a).count(cancel)==1
 pre=m['arrive-'+k]
 assert pre['storage']['layer']==layer
 assert pre['storage']['visits']==expected+[id]
 expected.append(id)
 panels=found(rows(a,'panel'),k)
 assert [p['request']for p in panels]==['read','start','cancel','start']+(['wrong','correct']if k=='aerie'else[])+['read']
 assert offered(panels[0],start) and offered(panels[2],cancel)
 assert panels[-1]['heading']=='已收录 · '+title and offered(panels[-1],repeat)
 mid=m[k+'-pending'];can=m[k+'-cancel'];end=m[k+'-done']
 assert pre['n']<=panels[0]['n']<=panels[1]['n']<panels[2]['n']<can['n']<=panels[3]['n']<mid['n']<end['n']<=panels[-1]['n']
 assert all(x['storage']['visits']==expected for x in rows(a,'slot')if pre['n']<=x['n']<=mid['n'])
 assert slot(m,k+'-cancel')['visits']==mid['storage']['visits']==expected
 legs=[e for e in rows(a,'leg')if panels[3]['n']<e['n']<=end['n']]
 assert ''.join(x['keyName']for x in legs)==sequence
 assert legs[-2]['n']<=mid['n']<legs[-1]['n'] and gap(legs[-1]['end'],legs[0]['start'])<1.35
 ss=[x for x in s if panels[3]['n']<x['n']<=end['n']]
 assert all(x['ground']and x['level']==layer and x['run']=='奔跑'for x in ss)
 assert not any('已收录 · '+title in award(x)for x in ss if x['n']<=mid['n'])
 earned=next(x for x in ss if award(x)=='已收录 · '+title)
 assert earned['n']>mid['n'] and gap(earned['p'],legs[0]['start'])<1.35
 assert end['storage']['visits']==expected+[journal+k]
 expected.append(journal+k)
 report['newNotes'].append(dict(id=journal+k,title=title,via=id,layer=layer,checkpointSteps=dict(arrival=pre['n'],cancel=can['n'],observed=mid['n'],firstBadge=earned['n'],confirmed=end['n']),observedBeforeReturn=where(s,mid['n']),back=where(s,end['n']),xzMetres=sample_legs(legs),legs=[round(z['sum'],5) for z in legs],allGuidedSamplesGrounded=True,visitsBeforeAfter=[len(mid['storage']['visits']),len(expected)],notes=notes(end['storage']),revisitOffer=repeat))
assert commands(a).count('转向岛上的亭子')==commands(a).count('转向外侧云海')==1
assert [r['expected']for r in rows(a,'observed')]==['金隼飞向','金隼飞向','已收录','顺着菌群','沿干路回岔口','一滴过双檐','两只林鸮','月耳菌上的夜哨','回上溪渡口','芦汀见鹿']
assert one([z for z in s if z['label']=='guide-wrong'])['toast']=='再看一次 · 留意穿环后的转弯'
assert one([z for z in s if z['label']=='guide-correct'])['toast']=='它借上升气流飞向云海 · 回港收录'
assert at(m,'aerie-quiz')<at(m,'aerie-error')<at(m,'aerie-pending') and all(slot(m,k)['visits']==expected[:3]for k in ('aerie-quiz','aerie-error','aerie-pending'))
assert one([e for e in s if e['n']==at(m,'brook-pending')])['toast']=='鹿角映水 · 沿原路退回小道'
assert one([e for e in t if e['n']==at(v,'revisit-pending')])['toast']=='鹿角映水 · 沿原路退回小道'
assert len(expected)==10 and notes(a[-1]['storage'])==['windward','aerie','cascade','roost','brook']
assert all(e['storage']['visits']==expected for e in b if 'storage'in e)
assert all(p['heading']=='已收录 · 芦汀见鹿'and offered(p,'重访芦汀')for p in rows(b,'panel'))
assert commands(b).count('重访芦汀')==1
assert [r['expected']for r in rows(b,'observed')]==['回上溪渡口','再访']
assert all(x['ground']and x['level']=='L0'and x['run']=='奔跑'for x in t)
assert [l['keyName']for l in rows(b,'leg')]==['W','S']
assert slot(v,'revisit-end')==slot(v,'revisit-pending')
assert any(x['toast']=='再访 · 芦汀见鹿'for x in t if x['n']>at(v,'revisit-pending'))
assert math.dist(s[-1]['p'],t[0]['p'])<.02 and gap(t[-1]['p'],t[0]['p'])<1.32
report['sameSlot']=dict(exitAndReopenSHA256=a[-1]['storage']['sha'],bytes=a[-1]['storage']['bytes'],coldFeet=where(t,t[0]['n']),priorFeet=where(s,s[-1]['n']),journal=notes(slot(v,'cold')),visits=expected,revisitXZ=sample_legs(rows(b,'leg')),atDeerAndRevisitSHA256=slot(v,'revisit-end')['sha'],afterClosingMapSHA256=slot(v,'final')['sha'],mirrorSHA=origin['mirror'],navigationSHA=origin['navigation'],pilgrimage='1/7',stars=0,quests=[],items=[],unlocks=origin['unlocked'])

# Keep the approach transition separate from both the guided walks and deliberate flight.
air=[r for r in s if not r['ground'] and r['label']=='walkS']
assert len(air)==11 and [e['n']for e in air]==list(range(1845,1911,6))
lo,hi=s.index(air[0])-1,s.index(air[-1])+1
assert s[lo]['ground'] and s[hi]['ground']and s[hi]['anim']=='land'
assert all(x['n']<at(m,'forest-approach')and x['n']>at(m,'arrive-roost')for x in air)
assert not any(x['code']in ('Space','KeyR') and x['n']<at(m,'forest-approach')for x in rows(a,'keydown'))
assert not any(x['event']=='keyup'and s[lo]['n']<=x['n']<=s[hi]['n']for x in a)
flight=[x for x in s if at(m,'brook-depart')<=x['n']<=at(m,'brook-land')]
assert flight[0]['ground']and flight[-1]['ground']and flight[-1]['level']=='L0'
assert [x['code']for x in rows(a,'keydown')if flight[0]['n']<=x['n']<flight[-1]['n']]==['KeyR','Space','KeyW','ShiftLeft','KeyR']
assert {'flight','glide','land','idle'}<=set(f['anim']for f in flight)
assert max(gap(x['p'],y['p'])for x,y in zip(flight,flight[1:]))<2.12
assert not any(not f['ground']for f in s if f not in flight and f not in air)
approach=one([x for x in rows(a,'leg')if x['n']==at(m,'forest-approach')])
assert approach['air']==11 and approach['sum']>34
report['approaches']=dict(forestXZ=round(approach['sum'],5),forestStrictContinuousGround='FAIL',forestNonGroundSamples=len(air),lastSupported=s[lo]['n'],firstAir=air[0]['n'],lastAir=air[-1]['n'],land=s[hi]['n'],heights=[round(s[lo]['p'][1],5),round(max(x['p'][1]for x in air),5),round(s[hi]['p'][1],5)],wingTravelXZ=round(path(flight),5),wingStart=where(s,flight[0]['n']),wingEnd=where(s,flight[-1]['n']),minWing=min(x['wing']for x in flight),resumeFoot=True)
report['guidedMetres']=round(sum(d['xzMetres']for d in report['newNotes']),3)
report['allSampledGuards']=dict(locked=True,buffers=[True,True],bypass=False,fallback=False,vehicles=5,lifts=2,agentBones=65,clips=28,quality=2,adaptive=False)
print(json.dumps(report,ensure_ascii=False,indent=1))
