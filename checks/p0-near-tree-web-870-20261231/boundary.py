"""Join recorded native and Web witnesses by pass, grid key and source part, without a replay."""
from verify import PREV,D,load,sha,assemble,save
import math,csv
def check():
 p=PREV/'decisions.csv';q=D.parent/'p0-render-870-20261231/capture.json'
 assert sha(p.read_bytes())=='a05db0e6f1246e97ffbb7160852a8447f949b2d33c588d0f6b8458d4a0e537a1'
 assert sha(q.read_bytes())=='4384cfaea77444ce39f81ed4112562ff5ab1a41b6da48891f1a8635216e3023e'
 old={x['label']:x for x in load(q)['frames']}
 flags=list(csv.DictReader(p.read_text().splitlines()))
 result={}
 for item in assemble()['captures']:
  z=item['zone'];view='meadow60'if z=='meadow'else z
  t=old[view];w=item['pixels'];frames=[x for x in w['records']if x['label']=='B']
  ox={(abs(int(x['decision'])),x['key'],x['part']):x for x in flags if x['view']==view}
  nx={(abs(d),k,{'Bark_NormalTree':'bark','Leaves_NormalTree':'leaf'}[part]):[d,n,tri]for f in frames for d,k,part,n,tri in f['near']}
  assert set(ox)==set(nx) and len(nx)==sum(len(f['near'])for f in frames)
  changes=[]
  for key,(d,n,tri)in nx.items():
   a=ox[key]
   assert int(a['n'])==n and int(a['triangles'])==tri
   if int(a['decision'])!=d:
    changes.append(dict(key=key,native=int(a['decision']),web=d,instances=n,triangles=tri,nativeMarginMm=int(a['minimumSeparationMm'])))
  # Orthographic non-reversed directional light. Right plane points along -view row 0.
  m=next(x['sun']for x in frames if x['phase']=='main')
  assert m[16]==1/24 and m[21]==1/24 and m[-1]==1 and m[19]==m[23]==m[27]==0
  normal=[-m[i]for i in (0,4,8)]
  original=t['planes']['shadow'][0][:3]
  assert abs(math.hypot(*normal)-1)<1e-8 and abs(math.hypot(*original)-1)<1e-8
  angle=math.degrees(math.acos(max(-1,min(1,sum(x*y for x,y in zip(normal,original))))))
  v=w['after']
  result[z]=dict(view=view,native=t['n'],web=v['n'],candidateCount=len(nx),changed=changes,
    normalDeltaDegrees=round(angle,6),nativeRightNormal=original,webRightNormal=normal,playerDistanceM=math.dist(v['p'],t['p']),
    colliders=v['colliders'],bodies=v['bodies'])
 assert sum(len(z['changed'])for z in result.values())==1
 assert result['shore']['changed'][0]['key']==(3,'-3/-5/0','bark')
 assert result['shore']['changed'][0]['web']==-3
 save('boundary.json',result)
 print('Recorded B cases',sum(q['candidateCount']for q in result.values()),'one live shadow retained')
if __name__=='__main__':check()
