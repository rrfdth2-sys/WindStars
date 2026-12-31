"""Same-camera CPU view of the recorded higher-quality terrain and stag, without browser rendering.
python3 -B render.py BROOK_WALK CLOUD_WALK EMPTY_OUTPUT
"""
from pathlib import Path
import hashlib,json,subprocess,sys,struct,math
if not __debug__:raise RuntimeError('assertions required')
src,stock,dest=map(lambda k:Path(k).resolve(),sys.argv[1:4])
dest.mkdir(mode=0o700,parents=True,exist_ok=False)
here=Path(__file__).resolve().parent
trial=json.loads((src/'passage.json').read_bytes())
base=json.loads((stock/'passage.json').read_bytes())
assert trial['collected']and trial['walkDone']and base['final']
assert base['watch']==trial['watch'] and base['setting']==trial['setting']
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def water(path,out,entry):
 scene=entry['setting']
 assert sha(path/'setting.private.f32')==scene['sha256'] and not scene['skipped']
 assert sha(path/'stream.private.json')==scene['stream']
 points=json.loads((path/'stream.private.json').read_bytes())
 assert len(points)==scene['waterSamples']
 grid={}
 for ix,iz,x,y,z,d in points:
  t=min(max(float(d)/1.2,0),1)
  grid[ix,iz]=(x,y,z,.055-.038*t,.485-.211*t,.47-.085*t,-1.)
 with out.open('xb')as buf:
  for x,z in sorted(grid):
   face=[(x,z),(x+1,z),(x+1,z+1),(x,z+1)]
   valid=[k for k in face if k in grid]
   if len(valid)<3:continue
   for i in range(1,len(valid)-1):
    for k in [valid[0],valid[i],valid[i+1]]:buf.write(struct.pack('<7f',*grid[k]))
 return out.stat().st_size//84
wet=water(stock,dest/'control-water.f32',base)
assert wet==water(src,dest/'trial-water.f32',trial)
q=trial['watch'];m=q['matrix'];proj=q['projection']
assert q['eye']==m[12:15] and q['matrix']==trial['poses']['drink']['matrix']
camera=dest/'camera.txt'
camera.write_text(' '.join(map(str,q['eye']+m[:3]+m[4:7]+m[8:11]+[proj[0],proj[5]])))
for tag in ('drink','lift','raised'):
 assert sha(src/(tag+'.private.f32'))==trial['poses'][tag]['sha256']
subprocess.run(['g++','-std=c++17','-Wall','-Wextra','-O2',here/'view.cpp','-o',dest/'view'],check=True)
subprocess.run([dest/'view',src,dest,camera,stock],check=True)
report=dict(scope='Offline CPU depth and shadow grids. Actual scene vertices and water samples, approximate water surface, day light and materials. No hero, HUD, sky shader, moving wind, real browser or phone. No image inputs.',
 resolution=[992,600],nativeStep=next(v['steps']for v in trial['events']if v['id']=='watch'),samples=trial['setting'],
 faces=sum(trial['setting']['counts'].values()),waterFaces=wet,waterDigest=sha(dest/'control-water.f32'),camera=q,renderer=sha(here/'view.cpp'),frames={})
for tag in ['before','drink','lift','raised']:
 p=dest/(tag+'.rgb')
 assert p.stat().st_size==992*600*3
 target=dest/(tag+'.jpg')
 subprocess.run(['ffmpeg','-v','error','-nostdin','-n','-f','rawvideo','-video_size','992x600','-pix_fmt','rgb24','-threads','1','-i',p,
  '-filter_threads','1','-frames:v','1','-c:v','mjpeg','-q:v','2','-pix_fmt','yuvj444p','-threads','1',target],check=True)
 v=trial['poses'].get(tag)
 report['frames'][target.name]=dict(step=v['step']if v else next(x['steps']for x in base['events']if x['id']=='watch'),
  triangles=report['faces']+wet+(v['triangles']if v else 0),raw=sha(p),sha256=sha(target))
(dest/'renders.json').write_text(json.dumps(report,indent=1)+'\n')
print('4 CPU poses',report['faces'],wet)
