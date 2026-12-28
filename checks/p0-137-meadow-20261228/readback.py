"""Check private raw buffers and PNG readbacks. Print only relative indices and image statistics."""
from pathlib import Path
from math import atan2,degrees,hypot
from PIL import Image
from reduce import j,digest
import sys,hashlib,json
assert __debug__
p=Path(sys.argv[1])
def usage(name):
    lines=(p/(name+'.log')).read_text().splitlines()
    assert lines[-1].split()[1:3]==['end','0'] and lines[-1].endswith(' 0')
    raw,=[line.split()[2:]for line in lines if ' usage ' in line]
    assert int(raw[3])==6 and int(raw[4])==1
    end=j(p/name/'end.json')
    assert end['errors']==[] and not end['end']['error'] and not end['end']['lost']
    assert end['init']['offline'] and end['init']['fresh'] and end['end']['state']['safe']
    assert end['init']['sample']==4 and end['init']['depth']==24 and 'SwiftShader'in end['init']['gpu']
    return {'web':end['web'],'exit':0,'profiles':0,'usage':list(map(float,raw)),'input':end['end']['state']['input']}
b=j(p/'stock/catalog.json')
summary=[]
for item in sorted(b['catalog'].values(),key=lambda r:r['id']):
    data=(p/'stock'/(str(item['id'])+'.bin')).read_bytes()
    assert item['n']==len(data) and item['hash']==hashlib.sha256(data).hexdigest()
    summary.append([item['id'],len(data),item['hash']])
assert len(summary)==56
sets={k:sorted([b['catalog'][key]['id'],length,n]for key,length,n in items)for k,items in b['poses'].items()}
assert sets['spawn']==sets['back'] and all(len(v)==49 for v in sets.values())
assert all(summary[i][1]==n*28 for v in sets.values()for i,_,n in v)
d={'stock':usage('stock'),'pictures':usage('pictures'),'cells':len(summary),'bytes':sum(row[1]for row in summary),
   'collectionSHA':digest(summary),'shader':b['shader'],'views':[]}
for r in j(p/'pictures/paired.json'):
    label=r['label'];proof=r['proof']
    assert label in ['out','back','walk'] and r['mirrorOrder']==r['mainOrder']==[0,1,2]
    a,z=r['before'],r['after'];f=z['f'];m=r['view']
    assert f['serial']==a['f']['serial']+1 and f['steps']==f['solverCalls']==6
    assert z['safe'] and f['pins'] and not f['fallback'] and z['size']==[478,237]
    pose,=set('out' if k=='out' else 'back'for k,v in sets.items()if [q[0]for q in v]==sorted(proof['keys']))
    assert len(proof['keys'])==49 and proof['words']==sum(summary[i][1]for i in proof['keys'])//4
    distance=round(hypot(a['at'][0]-z['at'][0],a['at'][2]-z['at'][2]),6)
    row=dict(label=label,serial=f['serial'],pose=pose,viewSHA=digest(r['view']),mirrorSHA=digest(r['viewMirror']),
             yawDeg=round(degrees(atan2(m[2],m[10])),5),stepDistanceM=distance,
             words=proof['words'],startObjects=proof['reusedStart'],outObjects=proof['reusedOut'],
             afterInput=z['input'],sides=[],results=r['results'],drift=r['drift'])
    for i,s in enumerate(r['sides']):
        assert s['path']=='ABA'[i]
        entry={'path':s['path'],'tri':s['tri'],'calls':s['calls']}
        for k in ['mirror','main','shadow','grade']:
            lane=s[k]
            assert 'auditError' not in lane
            kv={name:lane[name]for name in ('hash','pixels','calls','tri','water')}
            if i and k!='grade':
                audit=lane['audit']
                assert audit['draws']==len(audit['ids']) and set(audit['ids'])<=set(proof['keys'])
                kv.update(audit={item:value for item,value in audit.items()if item!='ids'},order=digest(audit['ids']))
            entry[k]=kv
        if i<2:
            with Image.open(p/'pictures'/(label+'-'+'AB'[i]+'.png'))as img:
                assert img.mode=='RGBA' and img.size==(478,237) and img.format=='PNG'
                pixels=img.tobytes();stride=img.width*4;sha=hashlib.sha256()
                for offset in range(len(pixels)-stride,-1,-stride):sha.update(pixels[offset:offset+stride])
                assert sha.hexdigest()==s['grade']['hash']
                entry['pngRGBA']=sha.hexdigest()
        row['sides'].append(entry)
    d['views'].append(row)
assert [v['label']for v in d['views']]==['out','back','walk']
print(json.dumps(d,ensure_ascii=False,separators=(',',':')))

