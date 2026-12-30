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
assert list(meta['counts']) == ['soil', 'clumps', 'evergreen', 'terrace', 'windward']
assert meta['counts']['windward']['triangles'] == 3544
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
sc.cycles.use_denoising = False
sc.cycles.use_adaptive_sampling = False
sc.cycles.samples = 32
sc.cycles.seed = 17
sc.cycles.max_bounces = 1
sc.cycles.diffuse_bounces = 1
sc.cycles.use_caustics_reflective = False
sc.cycles.use_caustics_refractive = False
sc.cycles.sample_clamp_indirect = 3
sc.render.resolution_x, sc.render.resolution_y = 800, 450
sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = 'JPEG'
sc.render.image_settings.quality = 95
sc.view_settings.view_transform = 'AgX'
sc.view_settings.exposure = .36
sc.view_settings.look = "AgX - Medium High Contrast"
world = bpy.data.worlds.new('Local daylight')
sc.world = world
world.use_nodes = True
background = world.node_tree.nodes.get('Background')
background.inputs['Color'].default_value = (.62, .79, 1, 1)
background.inputs['Strength'].default_value = .92
a = (meta['hour']-6)*math.pi/12
sun = bpy.data.lights.new('Sun', 'SUN')
sun.energy, sun.color, sun.angle = 3.1, (1., .88, .66), .15
key = bpy.data.objects.new('Sun', sun)
sc.collection.objects.link(key)
key.rotation_euler = (-Vector((math.cos(a), .47, math.sin(a)))).to_track_quat('-Z', 'Y').to_euler()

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

def make(name, entry):
    p = root/(name+'.private.f32')
    assert hashlib.sha256(p.read_bytes()).hexdigest() == entry['sha256']
    vertices = np.fromfile(p, dtype='<f4').reshape(-1, 7)
    n = len(vertices)
    assert np.isfinite(vertices).all() and n == 3*entry['triangles']
    mesh = bpy.data.meshes.new(name)
    mesh.vertices.add(n)
    mesh.vertices.foreach_set('co', vertices[:, :3].copy().ravel())
    mesh.loops.add(n)
    mesh.loops.foreach_set('vertex_index', np.arange(n, dtype=np.int32))
    mesh.polygons.add(n//3)
    mesh.polygons.foreach_set('loop_start', np.arange(0, n, 3, dtype=np.int32))
    mesh.update()
    assert len(mesh.loop_triangles) == n//3
    # Uniform distance haze in both renders. No path or plant is hidden.
    dist2 = np.square(vertices[:, :3]-np.asarray(eye, dtype=np.float32)).sum(1)
    vis = np.exp(-dist2/3700)
    rgb = np.ones((n, 4), dtype=np.float32)
    rgb[:, :3] = vertices[:, 3:6]*vis[:, None] + (1-vis[:, None])*np.array([.48, .68, .85])
    color = mesh.color_attributes.new(name='Tint', type='FLOAT_COLOR', domain='POINT')
    color.data.foreach_set('color', rgb.ravel())
    ember = mesh.attributes.new('Ember', 'FLOAT', 'POINT')
    ember.data.foreach_set('value', (.48*vertices[:, 6]).copy())
    mesh.materials.append(mat)
    item = bpy.data.objects.new(name, mesh)
    sc.collection.objects.link(item)
    return item

items = {name: make(name, row) for name, row in meta['counts'].items()}
bpy.context.view_layer.update()
print('Geometry ready', [len(o.data.polygons) for o in items.values()], flush=True)
if '--check' not in sys.argv:
    dest.mkdir(mode=0o700, parents=True, exist_ok=False)
    report = dict(scope='Blender offline geometry comparison, no hero, HUD or full game shaders',
                  camera=meta['eye'], target=meta['target'], FOV=meta['FOV'], hour=meta['hour'],
                  resolution=[800, 450], wind=meta['wind'], version=bpy.app.version_string,
                  samples=sc.cycles.samples, seed=sc.cycles.seed, engine=sc.render.engine, images={})
    for name, hidden in [('before', True), ('after', False)]:
        items['windward'].hide_render = hidden
        path = dest/(name+'.jpg')
        sc.render.filepath = str(path)
        bpy.ops.render.render(write_still=True)
        report['images'][path.name] = dict(sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
            triangles=sum(len(o.data.polygons) for o in items.values() if not o.hide_render))
    (dest/'renders.json').write_text(json.dumps(report, indent=1)+'\n')
