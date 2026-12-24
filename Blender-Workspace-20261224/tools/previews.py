"""Optional CPU-only inspection frames. No edits to blend files."""
import sys,pathlib,ctypes,struct
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from common import *

def enough():
    if os.name!='nt': return True
    m=ctypes.create_string_buffer(64);m[0]=64
    return ctypes.windll.kernel32.GlobalMemoryStatusEx(m) and struct.unpack('II7Q',m.raw)[3]>3100*1024*1024
s=bpy.context.scene
assert Path(bpy.data.filepath).resolve().parent==BLENDS
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=12;s.cycles.diffuse_bounces=0;s.cycles.glossy_bounces=0
s.cycles.use_denoising=False;s.render.threads_mode='FIXED';s.render.threads=1
s.render.image_settings.file_format='PNG'
s.render.use_persistent_data=False
s.render.resolution_percentage=100
for arg in ARGS:
    if not enough():
        print('HOLD | less than 3100 MiB available')
        break
    cam=next(o for o in s.objects if o.type=='CAMERA' and o.name.startswith(arg+' '))
    s.camera=cam
    s.render.filepath=str(ROOT/'previews'/(Path(bpy.data.filepath).stem+'-'+arg+'-review.png'))
    if 'Liora' in s.name:
        s.render.resolution_x,s.render.resolution_y=(480,480) if arg in ('04','05') else (640,384)
    bpy.ops.render.render(write_still=True)
    print('PREVIEW',arg,sha(s.render.filepath),flush=True)
