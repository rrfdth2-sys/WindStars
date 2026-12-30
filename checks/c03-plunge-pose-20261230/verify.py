"""Verify pinned measurements without a browser. Optional APK argument checks the original runtime markers."""
from pathlib import Path
import sys,math,gzip,json,zipfile,struct
from hashlib import sha256
from flight import driver
if not __debug__:raise RuntimeError("assertions required")
D=Path(__file__).resolve().parent
def sha(b):return sha256(b).hexdigest()
def read(k):return json.loads((D/k).read_bytes())
def numeric():
    p=read('pose.json')
    assert sha((D/'pose.json').read_bytes())=='5309c225c640e7c0a8c93bcbc6307e998f4b56780a39dc73cba5c368b410164d'
    img=(D/'plunge.png').read_bytes()
    assert sha(img)=='ca63f8d89d0e014ae5c62ef4fed0c9b634d32a281f8aadd4fc6b1f9d8733e762'
    assert struct.unpack('>II',img[16:24])==(1728,846)
    assert (p['clips'],p['bones'],p['faces'],p['tipVertices'])==(28,65,169202,8)
    assert len(p['frames'])==25 and len(p['tracks'])==19
    for i,r in enumerate(p['frames']):
        assert abs(r['ms']-25*i)<.001
        h=max(r['footA'][1],r['footB'][1])
        assert r['tip'][1]>h and r['head'][1]>h and r['grip'][1]>r['tip'][1]
        assert abs(r['head'][1]-h-r['headAboveHigherFoot'])<2e-6
        vec=[x-y for x,y in zip(r['tip'],r['grip'])]
        assert abs(math.degrees(math.acos(-vec[1]/math.hypot(*vec)))-r['downDegrees'])<.0002
    for k,v in p['sourceKeys'].items():
        values=[x[k] for x in p['frames']]
        assert v==[min(values),max(values)]
    if len(sys.argv)>1 and sys.argv[1]!='--save':
        f=Path(sys.argv[1])
        assert sha(f.read_bytes())==p['apk']
        with zipfile.ZipFile(f) as a:
            assert sha(a.read('assets/liora.glb'))==p['glb']
            js=a.read('assets/assets/index-hryKSARD.js')
        assert sha(js)==read('../c03-plunge-20261230/archive.json')['js']
        assert all(t in js.decode() for t in ['l>=12&&h6(l,t)>=.6','this.startWingPlunge()',
          'this.motion.spiral.begin(this.plungeGap()', 'this.actor.rotation.set(fl.lerp(!C.planted',
          'this.airPitch:0,-Math.PI,I)','I>.99?"swordSpiral":"swordFlip"'])
def summarize():
    m=read('meta.json')
    assert sha(driver().encode())==m['driver']
    assert m['entry']=='https://appassets.androidplatform.net/index.html'
    assert m['manifest']==read('../c03-plunge-20261230/archive.json')['manifest']
    assert (D/'guard.log').read_text().count('One local Web entry')==1
    trace=gzip.decompress((D/'trace.jsonl.gz').read_bytes())
    records=list(map(json.loads,trace.splitlines()))
    assert records[0]['kind']=='ready' and all(t['visible'] for t in records[0]['controls'].values())
    p=records[0]['p']
    assert math.hypot(p[0],p[2]-115)<.1
    rows=[r for r in records if r['kind']=='frame']
    ev=[r for r in records if r['kind']=='event']
    assert len(ev)==m['events'] and len(rows)==m['frames']
    assert all(e['trusted'] and e['device']=='touch' and e['primary'] for e in ev)
    for e in ev:
        q=records[0]['controls'][e['key']]
        assert [e['x'],e['y']]==[q['x'],q['y']]
    assert all(r['quality']==2 and not r['adaptive'] and r['protectedYard'] and r['pins']==[True,True] and
         r['size']==[844,390] and r['hp']==100 and not r['busy'] and r['renderer']['calls']>0 for r in rows)
    assert all(0<=b['step']-a['step']<=6 for a,b in zip(rows,rows[1:]))
    stages=[]
    for r in rows:
        key=[r['anim'],r['pose'],r['grounded']]
        if stages and stages[-1]['state']==key:stages[-1]['steps'].append(r['step'])
        else:stages.append(dict(state=key,steps=[r['step']]))
    contacts=[dict(button=e['key'],kind=e['type'],step=e['step'],queueMs=round(e['received']-e['at'],1),
       heightAboveSpawn=round(e['p'][1]-p[1],4),grounded=e['grounded'],anim=e['anim'])
       for e in ev if e['type']!='lostpointercapture']
    dist=lambda v:math.hypot(v[0]-p[0],v[2]-p[2])
    started=next(e['step']for e in ev if e['key']=='attack' and e['type']=='pointerdown')
    late=[r for r in rows if r['step']>started]
    return dict(release='HOLD',webEnd=m['reason'],trace=sha(trace),contacts=contacts,stages=stages,
      maxDrift=round(max(dist(r['p'])for r in rows),5),
      airbornePlunge=[r['step']for r in late if r['anim']=='plunge' and not r['grounded']],
      spiral=[r['step']for r in late if r['pose']=='swordSpiral'],
      firstGrounded=next((r['step']for r in late if r['grounded']),None),
      idleAfter=[r['step']for r in late if r['anim']==r['pose']=='idle' and r['grounded']],
      newSword=[r['step']for r in late if r['anim']==r['pose']=='slash1' and r['grounded']],
      feedback=list(dict.fromkeys(r['feedback'] for r in rows if r['feedback'])))
if __name__=='__main__':
    numeric()
    d=summarize()
    if sys.argv[1:]==['--save']:(D/'result.json').write_text(json.dumps(d,indent=2,ensure_ascii=False)+'\n')
    assert d==read('result.json')
    print(d['release'],d['webEnd'],d['spiral'],d['newSword'])
