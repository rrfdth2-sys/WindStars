"""Render the same camera twice from private, hash-bound triangle buffers.
This is an offline geometry review, not a screenshot nor a performance test.
No image input, reference image, game data mutation or compositor.
"""
import bpy
import hashlib
import json
import math
import numpy as np
import sys
from mathutils import Vector
from pathlib import Path

root, dest = [Path(s).resolve() for s in sys.argv[sys.argv.index('--')+1:][:2]]
meta = json.loads((root/'mesh.json').read_text())
assert list(meta['counts']) == ['rock','works','brackets','bead']
assert meta['counts']['brackets']['triangles'] == 3948
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
sc.cycles.use_denoising = False
sc.cycles.use_adaptive_sampling = False
sc.cycles.samples = 10
sc.cycles.seed = 17
sc.cycles.max_bounces = 2
sc.cycles.diffuse_bounces = 1
sc.cycles.use_caustics_reflective = False
sc.cycles.use_caustics_refractive = False
sc.cycles.sample_clamp_indirect = 3
sc.render.resolution_x, sc.render.resolution_y = 800, 450
sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = 'JPEG'
sc.render.image_settings.quality = 95
sc.view_settings.view_transform = 'AgX'
sc.view_settings.exposure = .13
sc.view_settings.look = "AgX - Medium High Contrast"
world = bpy.data.worlds.new('Blue gallery')
sc.world = world
world.use_nodes = True
background = world.node_tree.nodes.get('Background')
background.inputs['Color'].default_value = (.055, .12, .22, 1)
background.inputs['Strength'].default_value = .32

def to_local(p):
    return Vector((p[0], -p[2], p[1]))

eye, target = to_local(meta['eye']), to_local(meta['target'])
camera = bpy.data.cameras.new('View')
camera.sensor_fit, camera.sensor_height = 'VERTICAL', 24.
camera.lens = 12 / math.tan(math.radians(meta['FOV'])*.5)
camera.clip_start, camera.clip_end = .07, 950.
cam = bpy.data.objects.new('View', camera)
sc.collection.objects.link(cam)
sc.camera, cam.location = cam, eye
cam.rotation_euler = (target-eye).to_track_quat('-Z', 'Y').to_euler()

# Same studio approximation for both CPU passes. Never inserted in-game.
for name,loc,energy,size,hue in [
 ('Blue reflected sky',(-96,-21.45,-159.45),180,4.8,(.55,.77,1.)),
 ('Wall lamp bounce',(-96.5,-24.10,-163.17),13.0,.76,(1.,.57,.23))]:
    light=bpy.data.lights.new(name,'AREA')
    light.shape='DISK'
    light.energy,light.size,light.color=energy,size,hue
    obj=bpy.data.objects.new(name,light)
    sc.collection.objects.link(obj)
    obj.location=to_local(loc)
    obj.rotation_euler=(to_local((-96.52,-24.94,-164))-obj.location).to_track_quat('-Z','Y').to_euler()
mat = bpy.data.materials.new('Sampled colours / matte')
mat.use_nodes = True
nodes, links = mat.node_tree.nodes, mat.node_tree.links
shader = nodes.get('Principled BSDF')
shader.inputs['Roughness'].default_value = .89
tint = nodes.new('ShaderNodeAttribute')
tint.attribute_name = 'Tint'
fire = nodes.new('ShaderNodeAttribute')
fire.attribute_name = 'Ember'
links.new(tint.outputs['Color'], shader.inputs['Base Color'])
links.new(tint.outputs['Color'], shader.inputs['Emission Color'])
links.new(fire.outputs['Fac'], shader.inputs['Emission Strength'])

# The stock rock shader is unlit. Reproduce its major vein and glow terms
# at each visible hit in Three coordinates, not a new texture or post effect.
# The game also includes regional finish, tide and wear details omitted here.
stone=bpy.data.materials.new('Mine / vein preview')
stone.use_nodes=True
ns,ls=stone.node_tree.nodes,stone.node_tree.links
def wire(k,v):
    if isinstance(v,(float,int,tuple)): k.default_value=v
    else: ls.new(v,k)
def op(kind,a,b=0.):
    u=ns.new('ShaderNodeMath')
    u.operation=kind
    wire(u.inputs[0],a)
    wire(u.inputs[1],b)
    return u.outputs[0]
def plus(a,b):return op('ADD',a,b)
def mul(a,b):return op('MULTIPLY',a,b)
def sine(a):return op('SINE',a)
def cosn(a):return op('COSINE',a)
def ramp(a,l,h):
    r=ns.new('ShaderNodeMapRange')
    r.interpolation_type='SMOOTHSTEP'
    wire(r.inputs[0],a)
    r.inputs[1].default_value=l
    r.inputs[2].default_value=h
    return r.outputs[0]
def vec(opcode,a,b):
    u=ns.new('ShaderNodeVectorMath')
    u.operation=opcode
    wire(u.inputs[0],a)
    wire(u.inputs[3 if opcode=='SCALE' else 1],b)
    return u.outputs[0]
geo=ns.new('ShaderNodeNewGeometry')
parts=ns.new('ShaderNodeSeparateXYZ')
wire(parts.inputs[0],geo.outputs['Position'])
x,y,z=parts.outputs[0],parts.outputs[2],mul(parts.outputs[1],-1)
vein=sine(plus(plus(mul(y,3),sine(mul(z,.7))),plus(cosn(mul(x,.9)),mul(sine(plus(mul(z,2.5),x)),.45))))
glow=plus(.5,mul(.5,sine(plus(mul(.7,plus(x,z)),sine(plus(mul(z,1.13),mul(x,-1.43)))))))
old=ns.new('ShaderNodeAttribute')
old.attribute_name='Tint'
band=plus(.46,plus(mul(.28,glow),mul(.27,ramp(vein,.28,.4))))
base=vec('SCALE',old.outputs['Color'],band)
wet=vec('SCALE',(.025,.18,.22),op('POWER',glow,4))
blend=plus(.75,mul(.25,ramp(op('ABSOLUTE',vein),.1,.6)))
val=vec('SCALE',vec('ADD',base,wet),blend)
fog=op('EXPONENT',mul(-.019,ns.new('ShaderNodeCameraData').outputs['View Distance']))
em=ns.new('ShaderNodeEmission')
wire(em.inputs[0],vec('ADD',vec('SCALE',val,fog),vec('SCALE',(.035,.074,.16),op('SUBTRACT',1,fog))))
wire(ns.get('Material Output').inputs[0],em.outputs[0])
def make(name, entry):
    p = root/(name+'.private.f32')
    assert hashlib.sha256(p.read_bytes()).hexdigest() == entry['sha256']
    vertices = np.fromfile(p, dtype='<f4').reshape(-1, 7)
    n = len(vertices)
    assert np.isfinite(vertices).all() and n == 3*entry['triangles']
    # Match Three.js Y-up to Blender Z-up, without rescaling or motion.
    xyz=vertices[:,:3].copy()
    vertices[:,1],vertices[:,2]=-xyz[:,2],xyz[:,1]
    mesh = bpy.data.meshes.new(name)
    mesh.vertices.add(n)
    mesh.vertices.foreach_set('co', vertices[:, :3].copy().ravel())
    mesh.loops.add(n)
    mesh.loops.foreach_set('vertex_index', np.arange(n, dtype=np.int32))
    mesh.polygons.add(n//3)
    mesh.polygons.foreach_set('loop_start', np.arange(0, n, 3, dtype=np.int32))
    mesh.update()
    assert len(mesh.loop_triangles) == n//3
    # Approximate the stock mine shader with vertex tints, local veins
    # and restrained blue haze. Same model on both visibility states.
    tint=vertices[:,3:6].copy()
    strength=.49*vertices[:,6].copy()
    if name=='works':
        strength[:]=.42
        strength[tint[:,1]>.52]=1.26
    dist=np.sqrt(np.square(vertices[:, :3]-np.asarray(eye,dtype=np.float32)).sum(1))
    vis=np.exp(-.019*dist)
    rgb=np.ones((n,4),dtype=np.float32)
    rgb[:,:3]=tint*vis[:,None]+(1-vis[:,None])*np.array([.035,.074,.16])
    if name=='rock':rgb[:,:3]=tint
    color = mesh.color_attributes.new(name='Tint', type='FLOAT_COLOR', domain='POINT')
    color.data.foreach_set('color', rgb.ravel())
    ember = mesh.attributes.new('Ember', 'FLOAT', 'POINT')
    ember.data.foreach_set('value', strength.copy())
    mesh.materials.append(stone if name=='rock' else mat)
    item = bpy.data.objects.new(name, mesh)
    sc.collection.objects.link(item)
    return item

items = {name: make(name, row) for name, row in meta['counts'].items()}
bpy.context.view_layer.update()
print('Geometry ready', [len(o.data.polygons) for o in items.values()], flush=True)
if '--check' not in sys.argv:
    dest.mkdir(mode=0o700, parents=True, exist_ok=False)
    report = dict(scope='Blender CPU paired geometry only. No game capture, hero, HUD, transparency, bloom or full game shading. Two offline studio lights.',
                  camera=meta['eye'], target=meta['target'], FOV=meta['FOV'], frame=meta['step'],
                  resolution=[800, 450], aspect=meta['aspect'], version=bpy.app.version_string,
                  samples=sc.cycles.samples, seed=sc.cycles.seed, engine=sc.render.engine, images={})
    for name, hidden in [('before', True), ('after', False)]:
        items['brackets'].hide_render = items['bead'].hide_render = hidden
        path = dest/(name+'.jpg')
        sc.render.filepath = str(path)
        bpy.ops.render.render(write_still=True)
        report['images'][path.name] = dict(sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
            triangles=sum(len(o.data.polygons) for o in items.values() if not o.hide_render))
    (dest/'renders.json').write_text(json.dumps(report, indent=1)+'\n')
