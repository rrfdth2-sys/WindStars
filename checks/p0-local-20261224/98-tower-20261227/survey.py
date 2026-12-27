"""Join the archived original census to the component tags in 96, with no new GPU queries."""
from records import *
from collections import Counter
from itertools import groupby
root=Path(sys.argv[1]).resolve()
import records
records.here=root
c=unpack('census')
ctl=unpack('control')
pins=['e3dae6baa8e8db32e8b4e2310d8d614402f26ad146d131851631c11d14db7a19','cf5f6ae6832c446f882f93d614873dd8531b8d6a21f600b0643947196daa2c53']
assert [read(name+'.raw.json')['sha256'] for name in ('census','control')]==pins
groups=ctl[0]['value']['groups']
tag={idx:i for i,g in enumerate(groups) if g['family']=='shaft-steel' for idx in g['ids']}
frames=[item['value'] for item in ctl if item['key']=='frame']
assert len(tag)==274 and len(set(tag.values()))==9 and all(groups[i]['valid'] and not(groups[i]['cast'] or groups[i]['receive']) for i in tag.values())
assert c['nodes']==ctl[0]['value']['nodes']==14663 and c['entry']['expected']==ctl[0]['value']['expected']
records.here=here
d=dict(previous='6718e587fc8151fc0d2213e876f1d6ae92705921',pins=pins,web=c['entry']['expected'],shaft=ctl[0]['value']['shaft'],
       mask=c['flagNames'],groupCounts=dict(Counter(tag.values())),lanes={})
for k in ['main','mirror','shadow']:
 seq=c[k]
 chosen=[(i+1,*a[:10],tag[a[0]]) for i,a in enumerate(seq) if a[0] in tag]
 assert [(x[0],x[1],x[-1]) for x in chosen]==[(a[7],a[0],a[2])for a in frames[0][k]['rows'] if a[1]=='shaft-steel']
 if k=='shadow':
  assert not chosen
 else:
  assert len(chosen)==len(set(a[1] for a in chosen))==274
  assert all(c['labels'][a[3]]=='m02.ridge-tide' and a[4]=='Mesh' and tuple(a[6:11])==(743,12,1,14848,1) for a in chosen)
 mats=Counter(x[5] for x in chosen)
 runs=[len(list(xs)) for key,xs in groupby(seq,lambda x:(x[4],tag[x[0]]) if x[0] in tag else None) if key]
 d['lanes'][k]=dict(allDraw=sum(x[7] for x in seq),allTri=sum(x[6] for x in seq),draw=len(chosen),tri=sum(x[7] for x in chosen),
    geometry=sorted(set(x[6] for x in chosen)),materials=dict(mats),hist=dict(Counter(runs)),maxSavingBeforeGuards=len(chosen)-len(runs),
    sharedButExcluded=[x[0] for x in seq if x[4] in mats and x[0] not in tag],
    fixed=[[x[0],x[1],x[5],x[-1]] for x in chosen])
d['fields']='pass draw ordinal (1-based), traversal ordinal (0-based), census material, original 8 m group'
d['flags']=[x for i,x in enumerate(c['flagNames']) if 14848>>i&1]
assert d['lanes']['main']['materials']==d['lanes']['mirror']['materials']=={281:8,282:60,283:34,284:28,285:144}
assert all(len(d['lanes'][k]['sharedButExcluded'])==14 for k in ['main','mirror'])
print([(k,v['draw'],v['hist'],v['maxSavingBeforeGuards']) for k,v in d['lanes'].items()])
file=here/'survey.json'
raw=json.dumps(d,separators=(',',':'))+'\n'
if file.exists():assert file.read_text()==raw
else:file.write_text(raw)
