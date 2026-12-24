"""Optional inspection only. Unsaved review light, CPU x1. Do not run for the full world."""
import sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from common import *
from world import free_mb
s=bpy.context.scene
file=Path(bpy.data.filepath).resolve()
assert file.parent==BLENDS and file.name[:2] in ('02','03','04','06','07','08','09')
assert free_mb()>=3100,'HOLD below 3100 MiB available after loading'
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=5;s.cycles.max_bounces=2
s.cycles.diffuse_bounces=0;s.cycles.glossy_bounces=0;s.cycles.transparent_max_bounces=5
s.cycles.use_denoising=False
s.render.threads_mode='FIXED';s.render.threads=1;s.render.image_settings.file_format='PNG'
s.render.resolution_x=720;s.render.resolution_y=450;s.render.resolution_percentage=100
s.render.use_persistent_data=False
s.world=bpy.data.worlds.new('Review')
s.world.color=(.46,.53,.64)
lamp=bpy.data.lights.new('Review daylight','SUN')
lamp.energy=2.27;lamp.color=(1,.875,.67);lamp.angle=math.radians(4)
o=bpy.data.objects.new('Review daylight',lamp);s.collection.objects.link(o)
o.rotation_euler=Vector((.48,.32,-.8)).to_track_quat('-Z','Y').to_euler()
for n in ARGS:
    if free_mb()<3100:print('HOLD | memory');break
    s.camera=next(o for o in s.objects if o.type=='CAMERA' and o.name.startswith(n+' '))
    out=ROOT/'previews'/(file.stem+'-'+n+'-review.png')
    assert not out.exists(),'preserve existing review'
    s.render.filepath=str(out)
    bpy.ops.render.render(write_still=True)
    print('STATIC REVIEW',out.name,sha(out),flush=True)
