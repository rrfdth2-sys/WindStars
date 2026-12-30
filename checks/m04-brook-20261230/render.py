"""One offline, same camera sight check. No image input and no game screenshots.
Use the original host's privately exported positions, colours and selected stream samples.
blender -b --factory-startup -t 2 -P render.py -- /private/candidate /empty/output
"""
import bpy,json,hashlib,math,sys
import numpy as np
from pathlib import Path
from mathutils import Vector
src,dest=[Path(s).resolve()for s in sys.argv[sys.argv.index('--')+1:][:2]]
dest.mkdir(mode=0o700,parents=True,exist_ok=False)
data=json.loads((src/'passage.json').read_bytes())
assert data['final'] and data['collected']
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
view=data['poses']['drink']
settings=data['setting']
def geometry(tag,record):
 path=src/(tag+'.private.f32')
 assert sha(path)==record['sha256']
 a=np.fromfile(path,dtype='<f4').reshape((-1,7))
 assert np.isfinite(a).all()
 return a
def pos(xyz):
 return Vector((xyz[0],-xyz[2],xyz[1]))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'
sc.cycles.device='CPU'
sc.cycles.samples=8
sc.cycles.use_denoising=False
sc.cycles.use_adaptive_sampling=False
sc.cycles.max_bounces=2
sc.cycles.diffuse_bounces=1
sc.cycles.seed=244
sc.cycles.sample_clamp_indirect=3
sc.cycles.use_caustics_reflective=False
sc.cycles.use_caustics_refractive=False
sc.render.resolution_x,sc.render.resolution_y=992,600
sc.render.resolution_percentage=100
sc.render.image_settings.file_format='JPEG'
sc.render.image_settings.quality=94
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.view_settings.exposure=.15
eye,focus=pos(view['eye']),pos(view['aim'])
lens=bpy.data.cameras.new('Follow')
lens.sensor_fit='VERTICAL';lens.sensor_height=24.
lens.lens=12*view['projection'][5]
lens.clip_start=.07;lens.clip_end=950.
cam=bpy.data.objects.new('Follow',lens)
sc.collection.objects.link(cam)
cam.location=eye;cam.rotation_euler=(focus-eye).to_track_quat('-Z','Y').to_euler();sc.camera=cam
# These daylight settings are for the offline comparison only.
sky=bpy.data.worlds.new('Daylight');sc.world=sky;sky.use_nodes=True
nodes=sky.node_tree.nodes;links=sky.node_tree.links
bg=nodes.get('Background')
tex=nodes.new('ShaderNodeTexCoord');sep=nodes.new('ShaderNodeSeparateXYZ')
ramp=nodes.new('ShaderNodeValToRGB')
links.new(tex.outputs['Normal'],sep.inputs[0])
mul=nodes.new('ShaderNodeMath');mul.operation='MULTIPLY';mul.inputs[1].default_value=-2.7
links.new(sep.outputs['Z'],mul.inputs[0]);links.new(mul.outputs[0],ramp.inputs[0])
ramp.color_ramp.elements[0].color=(1.0,1.24,1.34,1.)
ramp.color_ramp.elements[1].color=(.21,.52,.97,1.)
links.new(ramp.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=.92
sun=bpy.data.lights.new('Afternoon','SUN')
sun.energy=3.2;sun.color=(1.,.84,.65);sun.angle=.17
lamp=bpy.data.objects.new('Afternoon',sun);sc.collection.objects.link(lamp)
lamp.rotation_euler=Vector((.61,.27,-.77)).to_track_quat('-Z','Y').to_euler()
mat=bpy.data.materials.new('Vertex pigments')
mat.use_nodes=True
nodes,links=mat.node_tree.nodes,mat.node_tree.links
shader=nodes.get('Principled BSDF');shader.inputs['Roughness'].default_value=.9
rgb=nodes.new('ShaderNodeAttribute');rgb.attribute_name='Tint'
ember=nodes.new('ShaderNodeAttribute');ember.attribute_name='Ember'
links.new(rgb.outputs['Color'],shader.inputs['Base Color'])
links.new(rgb.outputs['Color'],shader.inputs['Emission Color'])
links.new(ember.outputs['Fac'],shader.inputs['Emission Strength'])
def add(tag,a):
 n=len(a)
 xyz=a[:,[0,2,1]].copy();xyz[:,1]*=-1
 mesh=bpy.data.meshes.new(tag)
 mesh.vertices.add(n);mesh.vertices.foreach_set('co',xyz.copy().ravel())
 mesh.loops.add(n);mesh.loops.foreach_set('vertex_index',np.arange(n,dtype=np.int32))
 mesh.polygons.add(n//3);mesh.polygons.foreach_set('loop_start',np.arange(0,n,3,dtype=np.int32))
 mesh.update()
 assert len(mesh.loop_triangles)==n//3
 tint=a[:,3:6].copy()
 # Brush shaders carry display-space tints. Reconstruct a static, unbent day sample.
 if tag in ('grass','eco'):tint=np.power(tint,2.15)
 strength=.49*a[:,6].copy()+.056
 if tag=='water':strength[:]=.15
 haze=np.clip(np.linalg.norm(xyz-np.asarray(eye),axis=1)-14,0,None)
 keep=np.exp(-.016*haze)
 color=np.ones((n,4),dtype=np.float32)
 color[:,:3]=tint*keep[:,None]+(1-keep[:,None])*np.array([.40,.65,.84])
 attr=mesh.color_attributes.new(name='Tint',type='FLOAT_COLOR',domain='POINT')
 attr.data.foreach_set('color',color.ravel())
 attr=mesh.attributes.new('Ember','FLOAT','POINT')
 attr.data.foreach_set('value',strength.copy())
 item=bpy.data.objects.new(tag,mesh)
 sc.collection.objects.link(item)
 if tag=='water':
  wet=mat.copy()
  wet.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.24
  mesh.materials.append(wet)
 else:mesh.materials.append(mat)
 if tag in ('drink','raised'):item.visible_shadow=False
 return item
buf=geometry('setting',settings)
at=0
for tag,n in settings['counts'].items():
 add(tag,buf[at:at+3*n]);at+=3*n
assert at==len(buf)
path=src/'stream.private.json'
assert sha(path)==settings['stream']
grid={(i,j):(x,y,z,d)for i,j,x,y,z,d in json.loads(path.read_bytes())}
# The original surface query reports a varying level. Small triangles connect
# adjacent wet samples only. No substitute bed and no guessed land fill.
water=[]
for i,j in grid:
 for tri in [[(i,j),(i,j+1),(i+1,j)],[(i+1,j),(i,j+1),(i+1,j+1)]]:
  if not all(p in grid for p in tri):continue
  for p in tri:
   x,y,z,d=grid[p];k=min(1.,d*1.42)
   water.append([x,y,z,.13*(1-k)+.028,.50-.215*k,.43-.108*k,0])
add('water',np.asarray(water,dtype=np.float32))
layers={tag:add(tag,geometry(tag,data['poses'][tag]))for tag in ('drink','raised')}
meta=dict(scope='Blender CPU offline. Fixed camera from first stop. Real local terrain, bridge and static brush buffers, stream sampled on a 0.25 m grid, original poses. Omitted hero, UI, remaining scenery, wind, screen effects, weather and game shaders. Approximate daylight and colours. No game screenshot or frame-time claim.',
 version=bpy.app.version_string,samples=sc.cycles.samples,seed=sc.cycles.seed,engine=sc.render.engine,step=view['step'],
 eye=view['eye'],aim=view['aim'],FOV=math.degrees(2*math.atan(1/view['projection'][5])),resolution=[992,600],
 backdrop=settings,water=len(water)//3,images={})
for name,state in [('before',None),('drink','drink'),('raised','raised')]:
 for tag,obj in layers.items():obj.hide_render=tag!=state
 target=dest/(name+'.jpg')
 sc.render.filepath=str(target)
 bpy.ops.render.render(write_still=True)
 meta['images'][target.name]=dict(sha256=sha(target),visibleTriangles=(len(buf)+len(water))//3+(0 if not state else data['poses'][state]['triangles']),
   additionalPose=None if not state else data['poses'][state]['sha256'])
 (dest/'renders.json').write_text(json.dumps(meta,indent=1)+'\n')
