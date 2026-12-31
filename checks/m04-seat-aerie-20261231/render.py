"""Render private triangle buffers to same-camera JPEGs. Uses no input images."""
from pathlib import Path
import hashlib,json,subprocess,sys
src,stock,dest=map(lambda k:Path(k).resolve(),sys.argv[1:4])
dest.mkdir(parents=True,exist_ok=False)
here=Path(__file__).resolve().parent
d=json.loads((src/'passage.json').read_bytes())
assert d['collected']and d['final']
base=json.loads((stock/'passage.json').read_bytes())
assert base['final'] and base['watch']['p']==d['watch']['p']
assert max(abs(x-y)for k in ('matrix','projection')for x,y in zip(base['watch'][k],d['watch'][k]))<1e-7
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(stock/'island.private.f32')==base['setting']['sha256']
assets={'island':d['setting'],'crag':d['crag'],**d['frames']}
for name,seal in assets.items():
 p=src/(name+'.private.f32')
 assert sha(p)==seal['sha256'] and p.stat().st_size==seal['triangles']*84
q=d['watch'];m=q['matrix'];proj=q['projection']
assert q['eye']==m[12:15]
camera=dest/'camera.txt'
camera.write_text(' '.join(map(str,q['eye']+m[:3]+m[4:7]+m[8:11]+[proj[0],proj[5]])))
subprocess.run(['g++','-std=c++17','-Wall','-Wextra','-O2',here/'view.cpp','-o',dest/'view'],check=True)
subprocess.run([dest/'view',src,dest,camera,stock],check=True)
report=dict(scope='Offline world-space mesh rendering, C++ single-thread depth buffer, 2x2 subsamples. No input pictures. Local surfaces and the two native flight samples only. Day sky, lighting, shadow and materials approximated. No hero, menus, distant map, camera effects, animated shader wind or GPU.',
 resolution=[992,600],before=base['setting'],stockCamera=base['watch'],step=next(r['steps']for r in d['events']if r['id']=='watch'),
 eye=q['eye'],matrix=m,projection=proj,renderer=sha(here/'view.cpp'),assets={k:v['sha256']for k,v in assets.items()},frames={})
for k in ['before','cross','bank']:
 p=dest/(k+'.rgb')
 assert p.stat().st_size==992*600*3
 image=dest/(k+'.jpg')
 subprocess.run(['ffmpeg','-v','error','-nostdin','-n','-f','rawvideo','-video_size','992x600','-pix_fmt','rgb24','-threads','1','-i',p,
  '-filter_threads','1','-frames:v','1','-c:v','mjpeg','-q:v','2','-pix_fmt','yuvj444p','-threads','1',image],check=True)
 report['frames'][image.name]=dict(poseStep=d['frames'][k]['step']if k!='before'else None,
   triangles=(base['setting']if k=='before'else assets['island'])['triangles']+(assets['crag']['triangles']+assets[k]['triangles']if k!='before'else 0),
   raw=sha(p),sha256=sha(image))
(dest/'renders.json').write_text(json.dumps(report,indent=1)+'\n')
print('3 offline frames',[(k,v['triangles'])for k,v in report['frames'].items()])
