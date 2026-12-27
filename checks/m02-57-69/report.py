"""Produce a shareable, compact survey. No save data, paths, profiles or asset bytes."""
from pathlib import Path
from hashlib import sha256
import sys, json, math
if not __debug__:raise SystemExit('assertions required')
p=Path(sys.argv[1])
data=json.loads(p.read_bytes())
stats=data['stats']
assert data['status']=='SURVEY_ONLY' and stats['ticks']==stats['solves'] and stats['legacy']==6
assert len(data['details'])==21 and len(data['others'])==2
def pack(x):
    g=x['goal']
    a=dict(lateral=x['lat'],ahead=x['along'],chunk=g['id'],reason=g['reason'])
    if 'ground' not in g:return a
    e=g['exact']
    a.update(xyz=g['ground'],region=g['region'].split('.')[-1],layer=g['layer'],rays=g['rays'],wet=g['wet'],
             clear=g['clear'],disk=[e['min'],e['max'],e['normalY'],e['tiles'],g['rise']],reach=x['nominalReach'],
             restore=x.get('saveCheck',{}).get('deviation'))
    for key in ('exit','board'):
        q=x[key]
        a[key]=[q['minimum'],q['motion'],q['scene'],q['body'],q['rim'],q['far']]
    a['paths']=[[z['n'],z['casts'],z['failed'],z['rise'],*z['end']] for z in x.get('corridors',[])]
    return a
observations=[]
for d in data['details']:
    c=d['c'][0];v=d['state']
    assert all(k['s']==v['s'] and k['carFree'] and k['cart'] and k['side']==-1 for k in d['c'])
    assert v['pose']==c['seat'] and v['v']==0 and v['phase']=='ride' and v['rev']==1 and v['command']=='PARK'
    assert not v['block'] and not v['station'] and not v['collider'] and v['arm']=='brake' and v['reason']=='BRAKE'
    assert d['guard']['bufferCount']==2 and not d['guard']['fallbacks']
    assert len(c['stream'])==len(set(c['stream']))==9 and c['center'] in c['stream']
    observations.append(dict(n=v['n'],s=v['s'],v=v['v'],arm=v['arm'],edge=d['edge'],rail=c['rail'],seat=c['seat'],
         up=c['trackNormal'],rim=c['rim'],seam=c['seam'],center=c['center'],chunks=len(c['stream']),
         shell=c['carFree'],probes=[pack(k) for k in d['c']]))
out=dict(status='SURVEY_ONLY',stats=stats,trace=data['trace'],maxSpeed=data['peak'],rawSHA256=sha256(p.read_bytes()).hexdigest(),
         source='55 unchanged, same 3.15 m left / 0.02 m ahead target, no station added',stops=observations)
def compact(x):
    if isinstance(x,float):return round(x,9)
    if isinstance(x,list):return list(map(compact,x))
    if isinstance(x,dict):return {k:compact(v) for k,v in x.items()}
    return x
out=compact(out)
head=out.pop('stops')
print(json.dumps(out,indent=2)[:-2]+',\n  "stops": [')
print(',\n'.join('    '+json.dumps(x,separators=(',',':')) for x in head))
print('  ]\n}')
