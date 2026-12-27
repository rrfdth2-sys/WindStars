"""Keep only numerical records of the original screen and mirror."""
import json,sys,hashlib
from pathlib import Path
assert __debug__
raw=Path(sys.argv[1]).read_bytes()
r=json.loads(raw)
assert r['digest']=='c16f9b67457dad59685f276dfc8d808086eacafcf01af9d2230f3d2b188ce83a'
assert r['alive'] and not r['errors'] and not r['error'] and r['init']['quality']==2 and not r['init']['adaptive']
i=r['info']
assert i['baseTriangles']==10 and i['channelTriangles']==3040 and i['mirrors']==i['consumers']==1
out=[]
for f in r['frames']:
 assert f['safe'] and f['old']==8
 t=f['reflection']
 assert t['size']==[768,480] and t['sampler']==[1001,1001,1006,1006,False,1,0]
 assert f['frame']['draw']==sum(f[k]['calls'] for k in ['main','reflection','shadow','grade'])
 assert f['frame']['tri']==sum(f[k]['tri'] for k in ['main','reflection','shadow','grade'])
 v=t['V'];p=t['P']
 corners=[(p[5]*(v[1]*x+v[9]*z+v[13]),-(v[2]*x+v[10]*z+v[14])) for x in (-260,260) for z in (-260,260)]
 c=min((y-.5)/w for y,w in corners if w>0)
 assert min(y-c*w for y,w in corners)>.49
 out.append(dict(view=f['label'],pitch=f['main']['euler'][0],yaw=f['main']['euler'][1],passSamples=f.get('any'),mirror=[t['calls'],t['tri']],total=[f['frame']['draw'],f['frame']['tri']],baseGap=min(y-w for y,w in corners),baseLowerUV=(1+c)*.5,cuts=f['cuts'],guard=f['safe'],legacy=f['old'],steps=f['frame']['steps'],solve=f['frame']['solverCalls']))
assert [f['view'] for f in out]==['grass','water','lift','edge','away','sky','east','south','back']
assert out[0]['passSamples']==out[1]['passSamples']==1 and out[4]['passSamples']==0 and out[4]['baseGap']>.5
print(json.dumps(dict(hash=hashlib.sha256(raw).hexdigest(),browser=r['browser'],gpu=r['init']['gpu'],quality=2,adaptive=False,offline=r['init']['offline'],resolution=r['init']['size'],mirror=t['size'],sampler=t['sampler'],mesh=i,frames=out,errors=r['errors'],gl=r['error']),ensure_ascii=False,indent=2))
