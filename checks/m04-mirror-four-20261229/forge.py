"""Rebuild an editable Blender study from the locally generated M04 paper.json.
Use background Blender 4.3 with factory startup. Saves only to a fresh destination.
No GI bake, render, engine data, or external textures are needed.
"""
import sys,json,hashlib,bpy
from pathlib import Path
from mathutils import Matrix,Vector
assert __debug__ and bpy.app.background
folder=Path(sys.argv[sys.argv.index('--')+1]).resolve()
doc=(folder/'paper.json').read_bytes()
data=json.loads(doc)
report=json.loads((folder/'geometry.json').read_text())
assert hashlib.sha256(doc).hexdigest()==report['geometrySHA256']
target=folder/'MirrorStudy.blend'
assert not target.exists() and not (folder/'blender.json').exists()
assert len(data['samples'])==158 and len(data['objects'])==4
scene=bpy.data.scenes.new('M04 | Mirror Lake')
bpy.context.window.scene=scene
scene.unit_settings.system='METRIC'
scene.render.fps=30
scene.frame_start=1;scene.frame_end=178
scene.view_settings.view_transform='Standard'
scene.timeline_markers.new('Cinnabar | clockwise',frame=1)
scene.timeline_markers.new('Jade | counter-clockwise',frame=100)
scene['recipe']=json.dumps(data['plan'],ensure_ascii=False)
scene['axes']='Three X,Y,Z -> Blender X,-Z,Y'
basis=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
def frame(m):
 return basis@Matrix([m[j:j+4] for j in range(0,16,4)]).transposed()@basis.inverted()
# One vertex-colour material. Fire previews the daytime shader coefficient only.
mat=bpy.data.materials.new('M04 | Enamel · daytime')
mat.use_nodes=True
nodes=mat.node_tree.nodes;links=mat.node_tree.links
bs=next(n for n in nodes if n.type=='BSDF_PRINCIPLED')
color=nodes.new('ShaderNodeAttribute');color.attribute_name='Ink';color.location=(-560,320)
glow=nodes.new('ShaderNodeAttribute');glow.attribute_name='fire';glow.location=(-560,30)
amount=nodes.new('ShaderNodeMath');amount.operation='MULTIPLY';amount.inputs[1].default_value=.49;amount.location=(-300,30)
links.new(color.outputs['Color'],bs.inputs['Base Color'])
links.new(color.outputs['Color'],bs.inputs['Emission Color'])
links.new(glow.outputs['Fac'],amount.inputs[0])
links.new(amount.outputs[0],bs.inputs['Emission Strength'])
objects=[];error=0
for src,detail in zip(data['objects'],report['parts']):
 n=src['name'];mesh=bpy.data.meshes.new(n)
 a=src['vertices'];rgb=src['rgb']
 verts=[(a[j],-a[j+2],a[j+1]) for j in range(0,len(a),3)]
 assert len(verts)==detail['triangles']*3==len(src['fire'])
 mesh.from_pydata(verts,[],[(j,j+1,j+2) for j in range(0,len(verts),3)])
 mesh.update()
 assert not mesh.validate(verbose=False)
 obj=bpy.data.objects.new(n,mesh);scene.collection.objects.link(obj)
 obj.rotation_mode='QUATERNION';obj.matrix_world=frame(src['matrix'])
 obj['tile']=detail['tile'];obj['role']=detail['role']
 obj.data.materials.append(mat)
 ink=mesh.color_attributes.new(name='Ink',type='FLOAT_COLOR',domain='POINT')
 ink.data.foreach_set('color',[v for i in range(0,len(rgb),3) for v in (*rgb[i:i+3],1.)])
 fire=mesh.attributes.new(name='fire',type='FLOAT',domain='POINT')
 fire.data.foreach_set('value',src['fire'])
 for i,part in enumerate(src['parts']):
  end=(src['parts'][i+1]['start']*3 if i+1<len(src['parts']) else len(verts))
  obj.vertex_groups.new(name=part['name']).add(list(range(part['start']*3,end)),1.,'REPLACE')
 pts=[basis.inverted()@obj.matrix_world@p.co for p in mesh.vertices]
 bounds=[[agg(p[i] for p in pts) for i in range(3)] for agg in (min,max)]
 error=max(error,max(abs(a-b) for l,r in zip(bounds,detail['bounds']) for a,b in zip(l,r)))
 objects.append(obj)
def index(s):return s['frame']+(99 if s['lane']=='jade' else 0)
for row in data['samples']:
 for obj,m in zip(objects[2:],row['matrices']):
  origin,q,scale=frame(m).decompose()
  if obj.rotation_quaternion.dot(q)<0:q.negate()
  obj.location=origin;obj.scale=scale;obj.rotation_quaternion=q
  for field in ('location','rotation_quaternion','scale'):obj.keyframe_insert(data_path=field,frame=index(row))
for obj in objects[2:]:
 for curve in obj.animation_data.action.fcurves:
  for k in curve.keyframe_points:k.interpolation='LINEAR'
worst=0
for row in data['samples']:
 scene.frame_set(index(row))
 for obj,m in zip(objects[2:],row['matrices']):
  diff=obj.matrix_world-frame(m)
  worst=max(worst,max(abs(n) for v in diff for n in v))
scene.frame_set(1)
assert error<.0001 and worst<.0001,(error,worst)
assert all(o.type=='MESH' for o in scene.objects) and len(scene.objects)==4
assert sum(len(o.data.polygons) for o in objects)==report['triangles']
# A self-contained library scene, without startup objects or another project's state.
bpy.data.libraries.write(str(target),{scene},fake_user=True,compress=True)
with bpy.data.libraries.load(str(target)) as (contents,_):
 assert len(contents.meshes)==4 and len(contents.materials)==1 and not contents.lights
 result=dict(version=bpy.app.version_string,geometrySHA256=report['geometrySHA256'],
   meshes=sorted(contents.meshes),triangles=report['triangles'],materials=len(contents.materials),lights=0,
   scale='metres',axes=scene['axes'],lanes=['Cinnabar 1-79','Jade 100-178'],fps=30,samples=len(data['samples']),
   checkedMatrices=2*len(data['samples']),maxMatrixError=worst,maxBoundsErrorMetres=error,readBack=True)
(folder/'blender.json').write_text(json.dumps(result,indent=2)+'\n')
print('M04_BLENDER',json.dumps(result))
