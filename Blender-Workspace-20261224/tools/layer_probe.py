"""Read only. Test linked Studio collections in a clean scene and inspect hidden-child exclusions."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from common import *
from world import free_mb
assert free_mb()>1550
name='WS_orchard-indigo'
expected=read(ROOT/'forge/village-pair/orchard-indigo/instances.json')
def check(stage):
    layer=bpy.context.view_layer
    layer.update()
    dg=bpy.context.evaluated_depsgraph_get()
    c=bpy.data.collections[name]
    lc=layer.layer_collection.children[name]
    objects={o['ws_feature']:o for o in c.all_objects if 'ws_feature' in o}
    print(stage, 'layer',lc.exclude,'children',[item.exclude for item in lc.children],'in current layer',sum(o.name in layer.objects for o in objects.values()))
    for item in expected[:1]:
        o=objects[item['id']];m=C@Matrix(np.array(item['matrix']).reshape(4,4).T.tolist())@CI
        print('REF',item['id'],list(m.translation),'SAVED',list(o.location),'BASIS',list(o.matrix_basis.translation),
              'WORLD',list(o.matrix_world.translation),'EVAL',list(o.evaluated_get(dg).matrix_world.translation),flush=True)
def incl(l):
    l.exclude=False
    for x in l.children:incl(x)
p=BLENDS/'07_Forge_Villages.blend'
if ARGS==['link']:
    init('Independent linked check')
    with bpy.data.libraries.load(str(p),link=True,relative=False) as (src,dst):dst.collections=[name]
    bpy.context.scene.collection.children.link(dst.collections[0])
    check('independent new scene')
else:
    assert Path(bpy.data.filepath).resolve()==p
    lc=bpy.context.view_layer.layer_collection.children[name]
    check('initial')
    lc.exclude=False;check('parent active')
    incl(lc);check('all descendants active')
