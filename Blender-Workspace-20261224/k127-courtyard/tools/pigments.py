"""Node-based still preview of the pinned host's canopy. Keep glTF originals."""
from hashlib import sha256
import json
import bpy


def packed(image):
    assert image.packed_file and min(image.size) > 0, image.name
    return sha256(image.packed_file.data).hexdigest()


def canopy():
    name = 'G04 • 叶色分层 | Canopy'
    if name in bpy.data.node_groups:
        return bpy.data.node_groups[name]
    group = bpy.data.node_groups.new(name, 'ShaderNodeTree')
    for key, mode in [('Albedo', 'INPUT'), ('Leaf tint', 'INPUT'), ('Color', 'OUTPUT')]:
        group.interface.new_socket(name=key, in_out=mode, socket_type='NodeSocketColor')
    def feed(port, source):
        if isinstance(source, bpy.types.NodeSocket):
            group.links.new(source, port)
        else:
            port.default_value = source
    def node(ty, x, y, label, op=None):
        unit = group.nodes.new(ty)
        unit.location = (x * 217, y * 220)
        unit.label = label
        if op:
            unit.operation = op
        return unit
    def op(code, x, y, title, *args, vector=False, clamp=False):
        unit = node('ShaderNodeVectorMath' if vector else 'ShaderNodeMath', x, y, title, code)
        if clamp:
            unit.use_clamp = True
        for i, arg in enumerate(args):
            feed(unit.inputs[3 if i == 1 and code == 'SCALE' else i], arg)
        return unit.outputs[1 if code == 'DOT_PRODUCT' else 0]
    def smooth(t, a, b, x, y, label):
        unit = node('ShaderNodeMapRange', x, y, label)
        unit.interpolation_type = 'SMOOTHSTEP'
        unit.clamp = True
        feed(unit.inputs[0], t)
        unit.inputs[1].default_value = a
        unit.inputs[2].default_value = b
        return unit.outputs[0]
    data = node('NodeGroupInput', 0, 4, 'Surface and instance')
    geom = node('ShaderNodeNewGeometry', 0, 1.6, 'World')
    uv = node('ShaderNodeTexCoord', 0, -1.5, 'Local')
    world = node('ShaderNodeSeparateXYZ', 1, 1.4, 'World X / −Y')
    local = node('ShaderNodeSeparateXYZ', 1, -1.5, 'Leaf height')
    feed(world.inputs[0], geom.outputs['Position'])
    feed(local.inputs[0], uv.outputs['Object'])
    luma = op('DOT_PRODUCT', 1, 4, 'Luminance', data.outputs[0], (.26, .65, .09), vector=True)
    stripe = op('MULTIPLY', 2, 1.6, 'Spacing', world.outputs['X'], 2.1)
    phase = op('SUBTRACT', 3, 1.6, 'Y-up ↦ Z-up', stripe, world.outputs['Y'])
    wave = op('SINE', 4, 1.6, 'Variation', phase)
    shift = op('MULTIPLY_ADD', 5, 1.6, 'Bias', wave, .085, -.15)
    height = op('MULTIPLY', 3, -.4, 'Crown', local.outputs['Z'], .126)
    light = op('MULTIPLY_ADD', 4, 3, 'Light', luma, .95, height)
    t = op('ADD', 6, 2.4, 'Tone', shift, light, clamp=True)
    mid = smooth(t, .35, .46, 7, 3.6, 'Mid')
    high = smooth(t, .64, .79, 7, 2, 'High')
    rim = smooth(t, .83, 1, 7, -1.4, 'Sun')
    shade = op('SUBTRACT', 7, .35, 'Shade', 1, t)
    low = op('MULTIPLY_ADD', 8, 3.5, 'Diffuse', mid, .34, .41)
    bands = op('MULTIPLY_ADD', 9, 3.4, 'Bands', high, .45, low)
    base = op('SCALE', 10, 3.8, 'Pigment', data.outputs[1], bands, vector=True)
    dark = op('SCALE', 9, .4, 'Sky fill', (.012,.03,.052), shade, vector=True)
    gold = op('SCALE', 9, -1.3, 'Sunlit edge', (.12,.09,.02), rim, vector=True)
    accents = op('ADD', 10, .4, 'Reflected light', dark, gold, vector=True)
    color = op('ADD', 11, 3.5, 'Color', base, accents, vector=True)
    scaled = op('MULTIPLY', 8, 5.4, 'Map gain', luma, 1.4)
    cap = op('MINIMUM', 9, 5.4, 'Cap', scaled, .7)
    amount = op('ADD', 10, 5.4, 'Detail', cap, .57)
    result = op('SCALE', 12, 3.5, 'Textured canopy', color, amount, vector=True)
    feed(node('NodeGroupOutput', 13, 3.4, 'Linear RGB').inputs[0], result)
    return group


def material(mesh, slot, spec):
    original = mesh.materials[slot]
    assert original.name.split('.')[0] == spec['name']
    original.use_fake_user = True
    original['ws_stock'] = True
    original.name = 'GLTF • ' + original.name
    live = original.copy()
    live.use_fake_user = False
    del live['ws_stock']
    live.name = 'G04 • ' + spec['name']
    live['ws_source'] = original.name
    live['ws_slot'] = spec['name']
    live['ws_spec'] = json.dumps(spec, sort_keys=True)
    mesh.materials[slot] = live
    tree = live.node_tree
    bsdf, = [n for n in tree.nodes if n.type == 'BSDF_PRINCIPLED']
    for key in ['Metallic', 'Roughness']:
        port = bsdf.inputs[key]
        if key == 'Metallic' and spec['metalness'] == 0:
            for link in list(port.links):
                tree.links.remove(link)
        if not port.is_linked:
            port.default_value = spec['metalness' if key == 'Metallic' else 'roughness']
        elif key == 'Roughness':
            # The original glTF channel has its own multiplier. Keep the map.
            upstream = port.links[0].from_node
            if upstream.type == 'MATH' and upstream.operation == 'MULTIPLY':
                free, = [p for p in upstream.inputs[:2] if not p.is_linked]
                free.default_value = spec['roughness']
            elif upstream.type == 'SEPARATE_COLOR':
                channel = port.links[0].from_socket
                gain = tree.nodes.new('ShaderNodeMath')
                gain.operation = 'MULTIPLY'
                gain.label = 'G04 roughness'
                gain.location = bsdf.location.x - 195, bsdf.location.y - 480
                gain.inputs[1].default_value = spec['roughness']
                tree.links.new(channel, gain.inputs[0])
                tree.links.new(gain.outputs[0], port)
            else:
                raise ValueError('Unexpected roughness link ' + upstream.type)
    for n in tree.nodes:
        if n.type == 'NORMAL_MAP':
            n.inputs['Strength'].default_value = spec['normalScale'][0]
    if spec['leaf']:
        base = bsdf.inputs['Base Color']
        src = base.links[0].from_socket
        pigment = tree.nodes.new('ShaderNodeGroup')
        pigment.node_tree = canopy()
        pigment.label = 'G04 • 叶色分层'
        pigment.width = 230
        pigment.location = bsdf.location.copy()
        info = tree.nodes.new('ShaderNodeObjectInfo')
        info.location = pigment.location.x - 230, pigment.location.y + 300
        for n in tree.nodes:
            if n.type in {'BSDF_PRINCIPLED', 'OUTPUT_MATERIAL'}:
                n.location.x += 330
        tree.links.new(src, pigment.inputs['Albedo'])
        tree.links.new(info.outputs['Color'], pigment.inputs['Leaf tint'])
        tree.links.new(pigment.outputs['Color'], base)
    if spec['leaf'] or spec['name']=='Flowers':
        # Review-only ambient term, separate from the source glTF.
        fill = tree.nodes.new('ShaderNodeValue')
        fill.label = '静帧补光 | 0 = Off'
        fill.location = bsdf.location.x - 210, bsdf.location.y - 620
        fill.name = 'WS Review Fill'
        fill.outputs[0].default_value = .34
        paint = bsdf.inputs['Base Color'].links[0].from_socket
        tree.links.new(paint, bsdf.inputs['Emission Color'])
        tree.links.new(fill.outputs[0], bsdf.inputs['Emission Strength'])
    verify(live, spec)


def verify(mat, spec):
    assert mat['ws_slot'] == spec['name'] and json.loads(mat['ws_spec']) == spec
    assert bpy.data.materials[mat['ws_source']]['ws_stock']
    nodes = mat.node_tree.nodes
    hashes = {packed(n.image) for n in nodes if n.type == 'TEX_IMAGE'}
    assert spec['map'] in hashes
    if spec['normal']:
        assert spec['normal'] in hashes
        normal, = [n for n in nodes if n.type == 'NORMAL_MAP']
        assert abs(normal.inputs['Strength'].default_value - spec['normalScale'][0]) < 1e-6
    bsdf, = [n for n in nodes if n.type == 'BSDF_PRINCIPLED']
    assert bsdf.inputs['Base Color'].is_linked
    rough = bsdf.inputs['Roughness']
    if rough.is_linked:
        gain = rough.links[0].from_node
        assert gain.type == 'MATH' and gain.operation == 'MULTIPLY'
        rough, = [p for p in gain.inputs[:2] if not p.is_linked]
    assert abs(rough.default_value - spec['roughness']) < 1e-6
    assert not bsdf.inputs['Metallic'].is_linked and bsdf.inputs['Metallic'].default_value == spec['metalness']
    assert any(n.type == 'OBJECT_INFO' for n in nodes) == spec['leaf']
    if spec['leaf']:
        pigment = bsdf.inputs['Base Color'].links[0].from_node
        assert pigment.type == 'GROUP' and pigment.inputs['Leaf tint'].is_linked
        assert sum(n.type == 'MAP_RANGE' for n in pigment.node_tree.nodes) == 3
