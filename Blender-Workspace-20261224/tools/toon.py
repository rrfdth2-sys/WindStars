"""G01 light bands based on src/character.ts. Leave the glTF material intact."""
import bpy
from mathutils import Vector

def preview_material(pbr):
    mat=pbr.copy()
    mat.name='Silk • G01 / 三级明暗'
    pbr.use_fake_user=True
    nt=mat.node_tree
    nodes=nt.nodes
    links=nt.links
    bs=next(n for n in nodes if n.type=='BSDF_PRINCIPLED')
    out=next(n for n in nodes if n.type=='OUTPUT_MATERIAL')
    base=bs.inputs['Base Color'].links[0].from_socket
    alpha=bs.inputs['Alpha'].links[0].from_socket
    x,y=bs.location
    def node(t,label,i,j):
        n=nodes.new('ShaderNode'+t)
        n.name=label
        n.label=label
        n.location=(x+i*225,y+j*235)
        n.width=185
        return n
    def bind(n,k,a):
        if hasattr(a,'is_output'):links.new(a,n.inputs[k])
        else:n.inputs[k].default_value=a
    def math_(op,label,i,j,a,b):
        n=node('Math',label,i,j);n.operation=op
        bind(n,0,a);bind(n,1,b)
        return n.outputs[0]
    def mix(op,label,i,j,f,a,b):
        n=node('MixRGB',label,i,j);n.blend_type=op
        bind(n,0,f);bind(n,1,a);bind(n,2,b)
        return n.outputs[0]
    def smooth(label,i,j,a,l,h):
        n=node('MapRange',label,i,j);n.interpolation_type='SMOOTHSTEP';n.clamp=True
        for k,value in enumerate([a,l,h,0.,1.]):bind(n,k,value)
        return n.outputs[0]
    geom=node('NewGeometry','Surface normal',-2,-5)
    dot=node('VectorMath','Key direction • Blender XYZ',-1,-5);dot.operation='DOT_PRODUCT'
    bind(dot,0,geom.outputs['Normal']);bind(dot,1,Vector((.54,.42,.73)).normalized())
    nl=dot.outputs['Value']
    lit=smooth('Light −0.18 → 0.02',0,-4,nl,-.18,.02)
    mid=smooth('Highlight 0.36 → 0.52',0,-5.5,nl,.36,.52)
    low=math_('MULTIPLY','Diffuse • 62%',1,-4,lit,.62)
    hi=math_('MULTIPLY','High • 38%',1,-5.5,mid,.38)
    factor=math_('ADD','G01 • three levels',2,-4,low,hi)
    shadow=mix('MULTIPLY','Cool shadow',2,-2.5,1.,base,(.43,.48,.68,1.))
    bands=mix('MIX','G01 • Ramp',3,-2.5,factor,shadow,base)
    no_high=math_('SUBTRACT','Soft terminator',2,-5.5,1.,mid)
    warm_weight=math_('MULTIPLY','Warm band mask',3,-5,lit,no_high)
    warm=mix('ADD','Warm lift',2,-1.2,1.,base,(.05,.05,.05,1.))
    warm=mix('MULTIPLY','Silk tint',3,-1.2,1.,warm,(.14,.051,.032,1.))
    light=mix('ADD','Silk • day key 1.0',4,-2.5,warm_weight,bands,warm)
    facing=node('LayerWeight','View facing',1,-7);facing.inputs[0].default_value=.5
    fresnel=math_('POWER','Edge falloff',2,-7,facing.outputs['Facing'],3.)
    rim=smooth('Key side rim',1,-8,nl,-.2,.4)
    gain=math_('MULTIPLY','Sun contribution',2,-8.3,rim,.65)
    gain=math_('ADD','Base rim',3,-8.3,gain,.35)
    mask=math_('MULTIPLY','Fresnel × key',4,-7,fresnel,gain)
    color=mix('ADD','Rim • compensated for mix',5,-2.5,mask,light,tuple(v*.56/.49 for v in (.32,.76,1.))+(1.,))
    emit=node('Emission','Toon color',6,-2.5);bind(emit,0,color)
    bs.inputs['Alpha'].default_value=1
    for link in list(bs.inputs['Alpha'].links):links.remove(link)
    bs.inputs['Roughness'].default_value=.88
    # Add emission deterministically. Weighting a Mix Shader would introduce
    # severe Monte Carlo noise on tiny CPU review frames.
    emit.inputs['Strength'].default_value=.49
    scaled=mix('MULTIPLY','Host diffuse • 51%',-1,1.5,1.,base,(.51,.51,.51,1.))
    bind(bs,'Base Color',scaled)
    blend=node('AddShader','G01 • luminous 49%',7,-.8);bind(blend,0,bs.outputs[0]);bind(blend,1,emit.outputs[0])
    clear=node('BsdfTransparent','Cut-out • 0.46',7,1.)
    final=node('MixShader','Original atlas mask',8,0);bind(final,0,alpha);bind(final,1,clear.outputs[0]);bind(final,2,blend.outputs[0])
    out.location=(x+9*225,y)
    links.new(final.outputs[0],out.inputs['Surface'])
    mat['WindStars.note']='G01 day-light approximation. Dynamic face, gaze, outline, night and hair effects remain in game.'
    return mat
