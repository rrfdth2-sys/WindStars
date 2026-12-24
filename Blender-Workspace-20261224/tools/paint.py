"""Editable material translation for the visual mesh capture. No runtime shaders are executed."""
from common import *
import artpack as ap
import re

def mul(tree, dst, other, x, label):
    node=tree.nodes.new('ShaderNodeMixRGB')
    node.label=label;node.location=(x,280)
    node.blend_type='MULTIPLY';node.inputs[0].default_value=1
    if dst.is_linked:
        tree.links.new(dst.links[0].from_socket,node.inputs[1])
    else:
        node.inputs[1].default_value=dst.default_value
    tree.links.new(other,node.inputs[2])
    tree.links.new(node.outputs[0],dst)

def attribute(tree,name,x,y,kind='GEOMETRY'):
    n=tree.nodes.new('ShaderNodeAttribute')
    n.attribute_type=kind;n.attribute_name=name;n.label=name;n.location=(x,y)
    return n.outputs['Color']

def tint_node(tree,dst,points,x=-300):
    if points:
        src=attribute(tree,'ws_tint',x-200,30,'INSTANCER')
    else:
        info=tree.nodes.new('ShaderNodeObjectInfo');info.location=(x-200,20)
        src=info.outputs['Color']
    mul(tree,dst,src,x,'Instance tint')

def shader_sample(src):
    # Daytime representative colors only. Raw uniforms and GLSL references stay local.
    if src.get('color') is not None:return src['color'],'baseColor'
    uniforms=src['shader']['uniforms']
    if 'flowField' in uniforms:return [.018,.385,.63],'sky.ts lake deep / day'
    if 'haze' in src['colors']:return src['colors']['haze'],'sky haze'
    if 'slate' in src['colors']:return src['colors']['slate'],'slate'
    # The capture keeps the final fragment expressions, not the shader program.
    for values in re.findall(r'vec3\(\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\s*\)',src['shader']['fragment']):
        rgb=list(map(float,values))
        if max(rgb)<=1 and min(rgb)>=0:return rgb,'static GLSL color sample'
    return [1,1,1],'no constant color / unlit attributes'

class Paint:
    def __init__(self,p):
        self.p=p;self.paints={};self.images={};self.tinted={}

    def image(self,src,data=False):
        key=(src['id'],data)
        if key not in self.images:
            path=self.p.folder/'textures'/(str(src['id'])+'.png')
            img=bpy.data.images.load(str(path),check_existing=False)
            img.name='WS %03d • '%src['id']+(src['name'] or 'runtime')
            assert tuple(img.size)==(src['width'],src['height'])
            if data:img.colorspace_settings.name='Non-Color'
            img.pack();self.images[key]=img
        return self.images[key]

    def apply_library_tint(self,obj):
        for slot in obj.material_slots:
            source=slot.material
            if source not in self.tinted:
                mat=source.copy()
                mat.name='RGB • '+source.name
                t=mat.node_tree;bsdf=next(n for n in t.nodes if n.type=='BSDF_PRINCIPLED')
                for n in t.nodes:
                    if n!=bsdf and n.type!='OUTPUT_MATERIAL':n.location.x-=550
                tint_node(t,bsdf.inputs['Base Color'],False,int(bsdf.location.x)-225)
                self.tinted[source]=mat
            slot.link='OBJECT';slot.material=self.tinted[source]

    def get(self,mi,attr,tint):
        src=self.p.materials[mi]
        use_color='color' in attr and (src['vertexColors'] or 'shader' in src)
        vertex='color' if use_color else ('tint' if 'tint' in attr else '')
        key=(mi,vertex,tint)
        if key in self.paints:return self.paints[key]
        mat=bpy.data.materials.new('WS %03d • '%mi+(src['name'] or src['type'].replace('Material','')))
        self.paints[key]=mat
        mat['ws_index']=mi;mat['ws_type']=src['type']
        mat['ws_side']=src['side'];mat['ws_alphaTest']=src['alphaTest']
        mat['ws_staticShaderApproximation']='shader' in src
        mat['ws_unlit']=src['type']=='MeshBasicMaterial'
        rgb,where=shader_sample(src)
        if vertex and 'shader' in src:rgb=[1,1,1];where='day / vertex '+vertex
        mat['ws_base']=where
        alpha=src.get('opacity',1)
        if src.get('shader'):
            mat['ws_uniforms']=', '.join(src['shader']['uniforms'])
            if 'flowField' in src['shader']['uniforms']:alpha=.89
            elif src['transparent'] and alpha==1:alpha=.65
        mat.diffuse_color=(*[min(1,max(0,c)) for c in rgb],max(0,min(1,alpha)))
        mat.use_nodes=True
        tree=mat.node_tree
        bsdf=next(n for n in tree.nodes if n.type=='BSDF_PRINCIPLED')
        bsdf.location=(370,300)
        next(n for n in tree.nodes if n.type=='OUTPUT_MATERIAL').location=(720,300)
        base=bsdf.inputs['Base Color']
        base.default_value=(*rgb,1)
        bsdf.inputs['Metallic'].default_value=src.get('metalness',0)
        bsdf.inputs['Roughness'].default_value=src.get('roughness',1)
        bsdf.inputs['Alpha'].default_value=alpha
        if 'emissive' in src and any(src['emissive']):
            bsdf.inputs['Emission Color'].default_value=(*src['emissive'],1)
            bsdf.inputs['Emission Strength'].default_value=src['emissiveIntensity']
        for k,y in [('map',610),('roughnessMap',-160),('normalMap',-480)]:
            tex=src.get(k)
            if not tex:continue
            n=tree.nodes.new('ShaderNodeTexImage')
            n.image=self.image(tex,k!='map');n.location=(-840,y);n.label=k
            if k=='map':
                mul(tree,base,n.outputs['Color'],-550,'Base × RGB')
                if src['alphaTest'] or src['transparent']:
                    a=tree.nodes.new('ShaderNodeMath');a.location=(-570,610)
                    a.operation='GREATER_THAN' if src['alphaTest'] else 'MULTIPLY'
                    a.inputs[1].default_value=src['alphaTest'] or alpha
                    tree.links.new(n.outputs['Alpha'],a.inputs[0]);tree.links.new(a.outputs[0],bsdf.inputs['Alpha'])
            elif k=='normalMap':
                n2=tree.nodes.new('ShaderNodeNormalMap');n2.location=(-160,y)
                tree.links.new(n.outputs['Color'],n2.inputs[1]);tree.links.new(n2.outputs[0],bsdf.inputs['Normal'])
            else:
                n2=tree.nodes.new('ShaderNodeSeparateColor');n2.location=(-500,y)
                a=tree.nodes.new('ShaderNodeMath');a.location=(-200,y);a.operation='MULTIPLY'
                a.inputs[1].default_value=src.get('roughness',1)
                tree.links.new(n.outputs['Color'],n2.inputs[0]);tree.links.new(n2.outputs[1],a.inputs[0])
                tree.links.new(a.outputs[0],bsdf.inputs['Roughness'])
        if vertex:mul(tree,base,attribute(tree,vertex,-560,45),-295,'Vertex '+vertex)
        if tint:tint_node(tree,base,tint=='points',40)
        if mat['ws_unlit']:
            if base.is_linked:
                tree.links.new(base.links[0].from_socket,bsdf.inputs['Emission Color'])
                tree.links.remove(base.links[0])
            else:bsdf.inputs['Emission Color'].default_value=(*rgb,1)
            base.default_value=(0,0,0,1)
            bsdf.inputs['Emission Strength'].default_value=1
            bsdf.inputs['Specular IOR Level'].default_value=0
        return mat
