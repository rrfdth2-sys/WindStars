"""Editable art-only mirror of the two mounted G04 dry-wall reliefs.
Run with blender -b --factory-startup -t 1 --python tools/m04b-blender.py --
        build PRIVATE_MESH_JSON NEW_BLEND
or     verify PRIVATE_MESH_JSON SAVED_BLEND NEW_RECEIPT_JSON.
"""
from pathlib import Path
import sys, json, hashlib
import bpy
from mathutils import Matrix, Vector, Quaternion

args = sys.argv[sys.argv.index("--") + 1:]
op, source, destination, *optional = args
source, destination = Path(source).resolve(), Path(destination).resolve()
payload = json.loads(source.read_text())
assert payload["schema"] == "windstars.m04b.editable.1"
assert [site["id"] for site in payload["tiles"]] == ["mica-brow", "copper-slit"]
digest = lambda file: hashlib.sha256(file.read_bytes()).hexdigest()
basis = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
inverse = basis.inverted()


def three_matrix(data):
    return basis @ Matrix([data[i::4] for i in range(4)]) @ inverse


def collection(name, parent):
    bucket = bpy.data.collections.new(name)
    parent.children.link(bucket)
    return bucket


def pigment():
    mat = bpy.data.materials.new("M04-B • Dry mica, iron and celadon")
    mat.use_nodes = True
    mat.use_backface_culling = False
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    nodes.clear()

    def new(kind, name, x, y):
        n = nodes.new(kind)
        n.location = (x, y)
        n.label = name
        return n

    packed = new('ShaderNodeVertexColor', 'Warm bounce + strata', -740, 230)
    packed.layer_name = 'Lamina'
    info = new('ShaderNodeObjectInfo', 'Per-piece mineral tint', -740, -40)
    multiply = new('ShaderNodeMixRGB', 'Facet pigment × instance', -450, 180)
    multiply.blend_type = 'MULTIPLY'
    multiply.inputs[0].default_value = 1
    links.new(packed.outputs['Color'], multiply.inputs[1])
    links.new(info.outputs['Color'], multiply.inputs[2])
    lift = new('ShaderNodeAttribute', 'Fixed mineral lift', -440, -95)
    lift.attribute_name = "mineralLift"
    stone = new('ShaderNodeBsdfPrincipled', 'Authoring preview', -100, 175)
    stone.inputs['Roughness'].default_value = .86
    links.new(multiply.outputs[0], stone.inputs['Base Color'])
    links.new(multiply.outputs[0], stone.inputs['Emission Color'])
    links.new(lift.outputs['Fac'], stone.inputs['Emission Strength'])
    out = new('ShaderNodeOutputMaterial', 'Dry wall only', 355, 150)
    links.new(stone.outputs[0], out.inputs[0])
    return mat


def part_mesh(data, part, linked, material):
    # Collapse equal positions for editing. Corner attributes keep every
    # triangle's original flat colours even across shared vertex indices.
    start = part['first'] * 3
    stop = start + part['count'] * 3
    points, indices, palette, lift = {}, [], [], []
    for i in range(start, stop):
        x, y, z = data['positions'][3*i:3*i+3]
        ix = points.setdefault((x, -z, y), len(points))
        indices.append(ix)
        palette.extend(c / 255 for c in data['packedColor'][3*i:3*i+3])
        palette.append(1.0)
        lift.append(data['lift'][i])
    verts = [Vector(v) for v in points.keys()]
    pivot = Vector((0, 0, 0)) if linked else sum(verts, Vector()) / len(verts)
    faces = [indices[i:i+3] for i in range(0, len(indices), 3)]
    assert all(len(set(face)) == 3 for face in faces)
    mesh = bpy.data.meshes.new(part['name'])
    mesh.from_pydata([v - pivot for v in verts], [], faces)
    mesh.update()
    assert not mesh.validate(verbose=False)
    color = mesh.color_attributes.new(name="Lamina", type="FLOAT_COLOR", domain="CORNER")
    color.data.foreach_set('color', palette)
    emission = mesh.attributes.new(name="mineralLift", type="FLOAT", domain="CORNER")
    emission.data.foreach_set('value', lift)
    mesh.materials.append(material)
    mesh['role'] = part['role']
    return mesh, pivot


def create():
    assert not destination.exists() and destination.suffix == '.blend'
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = "WindStars • M04-B • G04"
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.scale_length = 1
    scene.view_settings.view_transform = 'Standard'
    scene['source_sha256'] = digest(source)
    scene['donor_web_sha256'] = payload['world']['baseWeb']
    scene['visual_only'] = True
    scene['collision_and_transport'] = 'Original game only'
    scene['recipe'] = 'studio/examples/m04b-lamina.json'
    scene['coordinates'] = 'Blender X,Y,Z = Three X,-Z,Y in metres'
    finish = pigment()
    built = {}
    for t, site in enumerate(payload["tiles"]):
        tag = 'A' if t == 0 else 'B'
        tile = collection(tag + ' / ' + site['id'], scene.collection)
        parent = bpy.data.objects.new(site['id'] + ' · G04 datum', None)
        parent.empty_display_type = 'PLAIN_AXES'
        parent.empty_display_size = .35
        tile.objects.link(parent)
        parent.matrix_world = three_matrix(site['matrix'])
        parent['tile'] = site['id']
        parent['host_layer'] = site['meta']['layer']
        parent['g04_scale'] = site['meta']['constructionScale']
        parent['approved_role'] = 'Visual dry-wall dressing'
        parent['lod_m'] = site['meta']['lodMetres']
        for level in site['levels']:
            bucket = collection(tag + ' / ' + level['name'], tile)
            bucket.hide_viewport = bucket.hide_render = level['name'] == 'far'
            sections = {}
            for item in level['meshes']:
                key = item['key']
                raw = payload['definitions'][key]
                linked = len(item['copies']) > 1
                for pi, part in enumerate(raw['parts']):
                    if not part['count']:
                        continue
                    group = part['role']
                    if group not in sections:
                        sections[group] = collection(f"{tag} · {level['name']} · {group}", bucket)
                    if (key, pi) not in built:
                        built[(key, pi)] = part_mesh(raw, part, linked, finish)
                    mesh, pivot = built[(key, pi)]
                    for i, row in enumerate(item['copies']):
                        name = f"{tag}.{level['name']}.{part['name']}" + (f".{i+1:02d}" if linked else "")
                        obj = bpy.data.objects.new(name, mesh)
                        sections[group].objects.link(obj)
                        obj.parent = parent
                        obj.matrix_basis = three_matrix(row['matrix']) @ Matrix.Translation(pivot)
                        obj.color = (*row['tint'], 1)
                        obj['tile'] = site['id']
                        obj['level'] = level['name']
                        obj['instance'] = i
                        obj['edit_role'] = group
                        obj['part'] = part['name']
    for area in bpy.context.screen.areas:
        if area.type != 'VIEW_3D':
            continue
        view = area.spaces.active
        view.overlay.show_floor = False
        view.overlay.show_axis_x = False
        view.overlay.show_axis_y = False
        view.shading.type = 'SOLID'
        view.shading.color_type = 'VERTEX'
        view.shading.show_cavity = True
        view.shading.cavity_type = 'BOTH'
        view.region_3d.view_location = (-111.85, 99.6, -6.2)
        view.region_3d.view_distance = 12.7
        view.region_3d.view_rotation = Quaternion((1, 0, 0), 1.65)
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=str(destination), compress=True, check_existing=True)

def verify():
    bpy.ops.wm.open_mainfile(filepath=str(destination), load_ui=False)
    scene = bpy.context.scene
    assert scene['visual_only'] and scene['source_sha256'] == digest(source)
    assert not bpy.data.libraries and not bpy.data.lights and not bpy.data.cameras
    assert not any(o.rigid_body or o.constraints or o.animation_data or o.modifiers for o in scene.objects)
    assert len(bpy.data.materials) == 1
    bpy.context.view_layer.update()
    result = dict(status='PASS_EDITABLE_REOPEN', version=bpy.app.version_string, sourceSHA256=digest(source),
                  blendSHA256=digest(destination), bytes=destination.stat().st_size,
                  mapsIncluded=0, pointLights=0, collision='original host only', levelInventory=[])
    count, total, inst = 0, 0, set()
    for tag, tile in zip(('A', 'B'), payload['tiles']):
        parent = bpy.data.objects[tile['id'] + ' · G04 datum']
        for level in tile['levels']:
            # Hidden collections are intentionally absent from the active
            # dependency graph. Include them when verifying the saved LOD.
            coll = bpy.data.collections[tag + ' / ' + level['name']]
            assert coll.hide_render == coll.hide_viewport == (level['name'] == 'far')
            coll.hide_viewport = False
            bpy.context.view_layer.update()
            objs = list(coll.all_objects)
            coords = []
            triangles = 0
            for obj in objs:
                assert obj.type == 'MESH' and obj.parent == parent
                assert obj['tile'] == tile['id'] and obj['level'] == level['name']
                data = obj.data
                assert len(data.color_attributes['Lamina'].data) == len(data.loops) == len(data.attributes['mineralLift'].data)
                assert len(obj.data.materials) == 1
                assert all(len(face.vertices) == 3 for face in data.polygons)
                if data.users > 1:
                    inst.add(data.name)
                triangles += len(data.polygons)
                coords.extend(inverse @ (obj.matrix_world @ p.co) for p in data.vertices)
            actual = [[round(f(c[j] for c in coords), 6) for j in range(3)] for f in (min, max)]
            max_error = max(abs(x - y) for row, expected in zip(actual, level['worldAABB']) for x, y in zip(row, expected))
            assert max_error < .00005, (tile['id'], level['name'], actual, level['worldAABB'])
            assert triangles == level['triangles']
            result['levelInventory'].append(dict(tile=tile['id'], lod=level['name'], meshes=len(objs),
                  triangles=triangles, worldAABB=actual, maxBBoxErrorM=round(max_error, 8)))
            count += len(objs)
            total += triangles
    assert len(inst) == 2 and count == len(scene.objects) - 2
    result.update(meshObjects=count, sourceMeshes=len(bpy.data.meshes), linkedMeshes=sorted(inst),
                  materialCount=1, trianglesAllLODs=total)
    with Path(optional[0]).open("x") as w:
        json.dump(result, w, ensure_ascii=False, indent=2)
        w.write("\n")
    print(json.dumps(result, ensure_ascii=False))


if op == 'build':
    create()
elif op == 'verify':
    verify()
else:
    raise ValueError(op)
