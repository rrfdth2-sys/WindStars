"""Deterministic glTF 2.0 export from the reopened Blender copper-wall study.
The game source uses linear vertex paint, Object Color and per-corner mineralLift.
Transport those exact attributes, and supply a standard emissive texture for readers
that know nothing about WindStars. No camera, light, rock reference or runtime data.
"""
import bpy
from mathutils import Matrix, Vector
from pathlib import Path
from hashlib import sha256
import json
import math
import os
import struct
import sys
import zlib

if not __debug__:
    raise RuntimeError('Assertions required')
os.umask(0o077)
job=Path(os.environ['WS_JOB'])
assert job.resolve(strict=True)==job==Path.cwd()
phase,=sys.argv[sys.argv.index('--')+1:]
study=job/'WindStars-Copper-Wall.blend'
axis=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
data=json.loads((job/'assembly.json').read_bytes())
audit=json.loads((job/'WindStars-Copper-Wall.audit.json').read_bytes())
cases=data['cases']

def digest(b):
    return sha256(b).hexdigest()

def flat(a):
    return [x for v in a for x in v]

def vec(p):
    return (p[0],p[2],-p[1])

def matrix(a):
    return Matrix([a[i:i+4] for i in range(0,16,4)]).transposed()

def difference(a,b):
    return max(abs(x-y) for x,y in zip(a,b,strict=True))

def record(p,value):
    with p.open('x',encoding='utf8') as f:
        json.dump(value,f,ensure_ascii=False,allow_nan=False,indent=2)
        f.write('\n')

def pngchunk(tag,b):
    return struct.pack('>I',len(b))+tag+b+struct.pack('>I',zlib.crc32(tag+b))

def srgb(value):
    assert -.0000001<=value<=1.0000001
    value=max(0.,min(1.,value))
    code=12.92*value if value<=.0031308 else 1.055*value**(1/2.4)-.055
    return round(65535*code)

def linear(code):
    v=code/65535
    return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4

class Emission:
    """A 2x2 filtering tile per distinct painted triangle, sampled at texel centres.
    The fourth texel is chosen to cancel the bilinear cross term. Linear-light
    interpolation now follows Blender's barycentric interpolation of the paint.
    """
    def __init__(self):
        self.cells={}
        self.size=0
        self.side=0
        self.peak=1
    def add(self, colors, value):
        assert 0<=value<=5
        i=max(range(3),key=lambda j:min(colors[(j+1)%3][k]+colors[(j+2)%3][k]-colors[j][k] for k in range(3)))
        u,v=(i+1)%3,(i+2)%3
        extra=tuple(b+c-a for a,b,c in zip(colors[i],colors[u],colors[v],strict=True))
        cell=tuple(tuple(x*value for x in rgb) for rgb in (colors[i],colors[u],colors[v],extra))
        assert min(flat(cell))>=-1e-7
        self.peak=max(self.peak,max(flat(cell)))
        n=self.cells.setdefault(cell,len(self.cells))
        order={i:0,u:1,v:2}
        return [(n,order[k]) for k in range(3)]
    def png(self):
        self.side=1<<math.ceil(math.log2(math.sqrt(len(self.cells))))
        self.size=self.side*2
        pixels=bytearray(6*self.size**2)
        for cell,n in self.cells.items():
            for i,rgb in enumerate(cell):
                x,y=self.xy(n,i)
                struct.pack_into('>HHH',pixels,6*(x+y*self.size),*(srgb(a/self.peak) for a in rgb))
        w=self.size*6
        lines=b''.join(b'\0'+pixels[i:i+w] for i in range(0,len(pixels),w))
        return (b'\x89PNG\r\n\x1a\n'+pngchunk(b'IHDR',struct.pack('>IIBBBBB',self.size,self.size,16,2,0,0,0))
                +pngchunk(b'IDAT',zlib.compress(lines,9))+pngchunk(b'IEND',b''))
    def xy(self,n,i):
        return (2*(n%self.side)+(i%2),2*(n//self.side)+i//2)
    def uv(self,ids):
        return [tuple((q+.5)/self.size for q in self.xy(n,i)) for n,i in ids]

class GLB:
    def __init__(self):
        self.raw=bytearray()
        self.j=dict(asset=dict(version='2.0',generator='WindStars M04-B offline / Blender '+bpy.app.version_string),
                    scene=0,scenes=[],nodes=[],meshes=[],accessors=[],bufferViews=[],materials=[],
                    extensionsUsed=['KHR_materials_emissive_strength'])
    def chunk(self,b,vertex=False):
        start=len(self.raw)
        view=dict(buffer=0,byteOffset=start,byteLength=len(b))
        if vertex:
            view['target']=34962
        self.raw.extend(b)
        self.raw.extend(b'\0'*(-len(self.raw)%4))
        ar=self.j['bufferViews']
        ar.append(view)
        return len(ar)-1
    def stream(self,seq,t,limits=False):
        values=flat(seq)
        assert all(math.isfinite(x) for x in values)
        packed=struct.pack('<%df'%len(values),*values)
        entry=dict(componentType=5126,count=len(seq),type=t,bufferView=self.chunk(packed,True))
        if limits:
            entry['min']=[min(u) for u in zip(*seq)]
            entry['max']=[max(u) for u in zip(*seq)]
        ar=self.j['accessors']
        ar.append(entry)
        return len(ar)-1
    def result(self):
        self.j['buffers']=[{'byteLength':len(self.raw)}]
        b=json.dumps(self.j,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False).encode()
        b+=b' '*(-len(b)%4)
        return (struct.pack('<4sIIII',b'glTF',2,28+len(b)+len(self.raw),len(b),0x4e4f534a)+b+
                struct.pack('<II',len(self.raw),0x004e4942)+self.raw)


def paint_info():
    mat,=bpy.data.materials
    assert mat.use_nodes and mat.is_editable and list(mat['ws_runtime_ramp'])==[84,161,239]
    def linked(socket,node_type,from_id):
        link,=socket.links
        assert link.from_node.type==node_type and link.from_socket.name==from_id
        return link.from_node
    out,=[n for n in mat.node_tree.nodes if n.type=='OUTPUT_MATERIAL' and n.is_active_output]
    p=linked(out.inputs['Surface'],'BSDF_PRINCIPLED','BSDF')
    mix=linked(p.inputs['Base Color'],'MIX_RGB','Color')
    assert mix==linked(p.inputs['Emission Color'],'MIX_RGB','Color')
    assert mix.blend_type=='MULTIPLY' and mix.inputs[0].default_value==1.
    assert linked(mix.inputs[1],'VERTEX_COLOR','Color').layer_name=='Lamina'
    linked(mix.inputs[2],'OBJECT_INFO','Color')
    assert linked(p.inputs['Emission Strength'],'ATTRIBUTE','Fac').attribute_name=='mineralLift'
    assert all(not p.inputs[k].is_linked for k in ('Roughness','Metallic'))
    return (p.inputs['Roughness'].default_value,p.inputs['Metallic'].default_value,not mat.use_backface_culling)

def selection(sc,case,k):
    layer=case['levels'][k]
    view=sc.view_layers[k]
    bpy.context.window.scene=sc
    bpy.context.window.view_layer=view
    view.update()
    expected={r['tag']:r for r in layer['rows']}
    selected={o['ws_part']:o for o in view.objects if o.type=='MESH' and o.visible_get(view_layer=view)
              and o['ws_lod']!='reference'}
    assert len(selected)==len(expected)==layer['stats']['meshes'] and expected.keys()==selected.keys()
    assert layer['stats']['floating']==0 and layer['stats']['connected']==layer['stats']['solidComponents']
    assert layer['stats']['wallKeyedPosts']==2 and layer['stats']['walkwayMarginM']>0
    assert sc['ws_seed']==case['seed'] and sc['ws_density']==case['density']
    assert not sc.rigidbody_world and not any(o.rigid_body for o in selected.values())
    return selected

def export(sc,case,k):
    layer=case['levels'][k]
    name=layer['stats']['name']
    objs=selection(sc,case,k)
    terrain=matrix(case['matrix'])
    dg=bpy.context.evaluated_depsgraph_get()
    evaluated={e.original.name:e.matrix_world.copy() for e in dg.objects if e.type=='MESH'}
    bank={}
    space=Emission()
    material=paint_info()
    for row in layer['rows']:
        o=objs[row['tag']]
        key=row['key']
        m=o.data
        assert o['ws_lod']==name and o['ws_kind']==row['role'] and m['ws_key']==key
        assert all(f.loop_total==3 for f in m.polygons) and not o.modifiers
        assert o['ws_support'] and difference(o.color[:3],row['tint'])<1e-6
        if key in bank:
            assert bank[key][0]==m
            continue
        p=[vec(m.vertices[l.vertex_index].co) for l in m.loops]
        normal=[vec(q.vector) for q in m.corner_normals]
        colors=[tuple(q.color[:3]) for q in m.color_attributes['Lamina'].data]
        values=[(q.value,) for q in m.attributes['mineralLift'].data]
        assert len(p)==len(normal)==len(colors)==len(values) and len(p)%3==0
        tex=[]
        for i in range(0,len(p),3):
            assert values[i]==values[i+1]==values[i+2]
            tex.extend(space.add(colors[i:i+3],values[i][0]))
        bank[key]=(m,p,normal,colors,values,tex)
    pixels=space.png()
    g=GLB()
    j=g.j
    j.update(images=[dict(name='Lamina • mineralLift',bufferView=g.chunk(pixels),mimeType='image/png')],
             textures=[dict(source=0,sampler=0)],
             samplers=[dict(magFilter=9729,minFilter=9729,wrapS=33071,wrapT=33071)])
    # Blender 4.3 enumerates custom attributes via an unordered set. One VEC4
    # retains all four floats without mixing differently sized attribute arrays.
    access={}
    bindings={}
    paints={}
    rough,metal,double=material
    for key,(_,pos,normal,paint,lift,uv) in bank.items():
        access[key]={'POSITION':g.stream(pos,'VEC3',True),'NORMAL':g.stream(normal,'VEC3'),
                     'COLOR_0':g.stream(paint,'VEC3'),'_LAMINA_LIFT':g.stream([(*rgb,v[0]) for rgb,v in zip(paint,lift,strict=True)],'VEC4'),
                     'TEXCOORD_0':g.stream(space.uv(uv),'VEC2')}
    total=0
    for row in layer['rows']:
        tag,key=row['tag'],row['key']
        o=objs[tag]
        tint=tuple(o.color[:3])
        assert min(tint)>=0 and max(tint)<=1
        if tint not in paints:
            paints[tint]=len(j['materials'])
            j['materials'].append(dict(name='M04-B · '+str(paints[tint]+1),doubleSided=double,
                pbrMetallicRoughness=dict(baseColorFactor=[*tint,1],metallicFactor=metal,roughnessFactor=rough),
                emissiveFactor=tint,emissiveTexture=dict(index=0),
                extensions={'KHR_materials_emissive_strength':{'emissiveStrength':space.peak}}))
        part=(key,tint)
        if part not in bindings:
            bindings[part]=len(j['meshes'])
            j['meshes'].append(dict(name='geometry-'+str(bindings[part]),extras=dict(ws_mesh=key),
                primitives=[dict(mode=4,attributes=access[key],material=paints[tint])]))
        # A hidden layer's original object can have an unevaluated identity matrix.
        # Follow the actual parent chain and check both the evaluated dependency graph
        # and the pinned M04-B anchor before any coordinates reach the GLB.
        assert o.parent and not o.parent.parent and not o.constraints and not o.parent.constraints
        world=o.parent.matrix_basis @ o.matrix_parent_inverse @ o.matrix_basis
        assert difference(flat(world),flat(evaluated[o.name]))<.00003
        transform=axis.transposed() @ world @ axis
        expected=terrain @ matrix(row['matrix']) @ Matrix.Translation(Vector(vec(o['ws_pivot'])))
        assert difference(flat(transform),flat(expected))<.00003
        assert transform.determinant()>0
        total+=len(o.data.polygons)
        j['nodes'].append(dict(name=tag,mesh=bindings[part],matrix=flat(transform.transposed()),extras=dict(
            ws_role=row['role'],ws_support=o['ws_support'],ws_lod=name,ws_review_only=True,ws_solid=False)))
    assert total==layer['stats']['triangles']
    j['scenes']=[dict(name=case['name']+'-'+name,nodes=list(range(len(objs))),extras=dict(
        ws_seed=case['seed'],ws_density=case['density'],ws_scope='review-only',ws_original_lod=case['lod'],
        ws_ramp=[84,161,239],ws_recipe_sha256=case['recipeHash'],ws_assembly=case['rawSignature']))]
    return g.result()


def read_glb(file):
    b=file.read_bytes()
    magic,version,total,n,kind=struct.unpack_from('<4sIIII',b)
    assert (magic,version,total,kind)==(b'glTF',2,len(b),0x4e4f534a)
    j=json.loads(b[20:20+n])
    blob=b[28+n:]
    assert struct.unpack_from('<II',b,20+n)==(len(blob),0x004e4942)
    assert j['buffers']==[{'byteLength':len(blob)}]
    assert not any(x in j for x in ('extensions','cameras','lights','animations','skins'))
    assert j['extensionsUsed']==['KHR_materials_emissive_strength']
    assert j['samplers']==[dict(magFilter=9729,minFilter=9729,wrapS=33071,wrapT=33071)]
    def chunk(i):
        view=j['bufferViews'][i]
        start=view['byteOffset']
        assert view['buffer']==0 and 'byteStride' not in view and start%4==0
        raw=blob[start:start+view['byteLength']]
        assert len(raw)==view['byteLength']
        return raw
    def attr(i):
        acc=j['accessors'][i]
        assert acc['componentType']==5126 and not acc.get('normalized')
        width={'VEC4':4,'VEC3':3,'VEC2':2,'SCALAR':1}[acc['type']]
        result=list(struct.iter_unpack('<'+'f'*width,chunk(acc['bufferView'])))
        assert len(result)==acc['count']
        return result
    desc,=j['images']
    assert 'uri' not in desc and desc['mimeType']=='image/png'
    assert j['textures']==[dict(source=0,sampler=0)]
    image=chunk(desc['bufferView'])
    assert image.startswith(b'\x89PNG\r\n\x1a\n')
    chunks={}
    p=8
    while p<len(image):
        size,tag=struct.unpack_from('>I4s',image,p)
        b=image[p+8:p+8+size]
        assert struct.unpack_from('>I',image,p+8+size)[0]==zlib.crc32(tag+b)
        chunks[tag]=b
        p+=size+12
    assert p==len(image) and chunks[b'IEND']==b''
    w,h,bits,channels,compression,mode,interlace=struct.unpack('>IIBBBBB',chunks[b'IHDR'])
    assert w==h and w<=256 and (bits,channels,compression,mode,interlace)==(16,2,0,0,0)
    pixels=zlib.decompress(chunks[b'IDAT'])
    assert len(pixels)==(w*6+1)*h and not any(pixels[::w*6+1])
    def texel(x,y):
        assert 0<=x<w and 0<=y<h
        return tuple(map(linear,struct.unpack_from('>HHH',pixels,(w*6+1)*y+1+6*x)))
    def sample(uv):
        x,y=[q*w-.5 for q in uv]
        ix,iy=math.floor(x),math.floor(y)
        x,y=x-ix,y-iy
        if x==y==0:
            return texel(ix,iy)
        quad=[texel(ix+i%2,iy+i//2) for i in range(4)]
        return tuple(((1-x)*a+x*b)*(1-y)+((1-x)*c+x*d)*y for a,b,c,d in zip(*quad))
    return j,attr,sample


def import_check(file,case,k,paint):
    j,array,sample=read_glb(file)
    layer=case['levels'][k]
    level=layer['stats']['name']
    scene,=j['scenes']
    assert scene['extras']['ws_scope']=='review-only' and scene['extras']['ws_seed']==case['seed']
    assert scene['extras']['ws_ramp']==[84,161,239] and scene['extras']['ws_original_lod']==[11,25]
    assert scene['extras']['ws_recipe_sha256']==case['recipeHash'] and scene['extras']['ws_assembly']==case['rawSignature']
    assert scene['nodes']==list(range(len(layer['rows']))) and len(j['nodes'])==len(layer['rows'])
    assert {node['mesh'] for node in j['nodes']}==set(range(len(j['meshes'])))
    bpy.ops.wm.read_factory_settings(use_empty=True)
    assert 'FINISHED' in bpy.ops.import_scene.gltf(filepath=str(file),merge_vertices=False,
        import_shading='NORMALS',import_pack_images=True)
    # Flush the importer's deferred transforms before measuring world-space positions.
    bpy.context.view_layer.update()
    objects={o.name:o for o in bpy.context.scene.objects}
    assert {row['tag'] for row in layer['rows']}==set(objects) and 'rock-reference' not in objects
    assert all(o.type=='MESH' and o.parent is None and not o.rigid_body for o in objects.values())
    image,=bpy.data.images
    assert image.packed_file and image.is_float and image.colorspace_settings.name=='sRGB'
    assert len(bpy.data.materials)==len(j['materials'])
    for material in bpy.data.materials:
        nodes=material.node_tree.nodes
        bsdf,=[n for n in nodes if n.type=='BSDF_PRINCIPLED']
        assert bsdf.inputs['Base Color'].is_linked and bsdf.inputs['Emission Color'].is_linked
        assert any(n.type=='TEX_IMAGE' and n.image==image for n in nodes)
        assert any(n.type=='VERTEX_COLOR' for n in nodes)
    geo={}
    binding={}
    count=0
    spatial=base=shine=uv_error=attribute=normal_error=0.
    for node,row in zip(j['nodes'],layer['rows'],strict=True):
        tag,key=row['tag'],row['key']
        assert node['name']==tag and not node.get('children')
        assert node['extras']['ws_role']==row['role'] and node['extras']['ws_review_only']
        assert node['extras']['ws_lod']==level and not node['extras']['ws_solid']
        o=objects[tag]
        mesh=o.data
        assert o['ws_role']==row['role'] and o['ws_support'] and mesh['ws_mesh']==key
        item=j['meshes'][node['mesh']]
        assert item['extras']['ws_mesh']==key and binding.setdefault(node['mesh'],mesh)==mesh
        prim,=item['primitives']
        attrs=prim['attributes']
        assert prim['mode']==4 and 'indices' not in prim
        assert geo.setdefault(key,attrs)==attrs
        assert set(attrs)=={'POSITION','NORMAL','COLOR_0','_LAMINA_LIFT','TEXCOORD_0'}
        pos,vecs,col,boost,uv=[array(attrs[t]) for t in ('POSITION','NORMAL','COLOR_0','_LAMINA_LIFT','TEXCOORD_0')]
        mat=j['materials'][prim['material']]
        pbr=mat['pbrMetallicRoughness']
        assert (pbr['roughnessFactor'],pbr['metallicFactor'],mat['doubleSided'])==paint
        tint=pbr['baseColorFactor'][:3]
        assert tint==mat['emissiveFactor'] and difference(tint,row['tint'])<.000001
        assert mat['emissiveTexture']=={'index':0}
        strength=mat['extensions']['KHR_materials_emissive_strength']['emissiveStrength']
        src=data['models'][key]
        assert len(mesh.polygons)*3==len(mesh.loops)==len(pos)==len(src['lift'])
        count+=len(mesh.polygons)
        world=matrix(case['matrix']) @ matrix(row['matrix'])
        take=matrix(node['matrix'])
        assert take.determinant()>0
        for i,loop in enumerate(mesh.loops):
            n=loop.vertex_index
            xyz=Vector(src['p'][3*i:3*i+3])
            expected=world@xyz
            spatial=max(spatial,(expected-take@Vector(pos[i])).length,
                        (expected-Vector(vec(o.matrix_world@mesh.vertices[n].co))).length)
            assert spatial<.00006,(tag,i,spatial)
            normal_error=max(normal_error,math.dist(vec(mesh.corner_normals[i].vector),vecs[i]))
            target=[q/255 for q in src['c'][3*i:3*i+3]]
            lift=src['lift'][i]
            attribute=max(attribute,difference(target,col[i]),difference((*target,lift),boost[i]),
               difference(mesh.attributes['_LAMINA_LIFT'].data[n].color,(*target,lift)))
            point=mesh.uv_layers.active.data[i].uv
            uv_error=max(uv_error,difference(uv[i],(point.x,1-point.y)))
            base=max(base,difference([x*y for x,y in zip(target,row['tint'])],
                                     [x*y for x,y in zip(col[i],tint)]))
            light=sample(uv[i])
            shine=max(shine,max(abs(light[d]*strength*tint[d]-target[d]*lift*row['tint'][d]) for d in range(3)))
            if i%3==2:
                centre=tuple(sum(q)/3 for q in zip(*uv[i-2:i+1]))
                avg=tuple(sum(q)/3 for q in zip(*col[i-2:i+1]))
                mid=sample(centre)
                shine=max(shine,max(abs((mid[d]*strength-avg[d]*lift)*tint[d]) for d in range(3)))
    assert count==layer['stats']['triangles']
    assert len(binding)==len(bpy.data.meshes) and len(geo)<len(objects)
    print('READBACK',file.name,count,len(geo),spatial,base,shine,attribute,uv_error,normal_error,flush=True)
    assert spatial<.00006 and base<.000002 and shine<.00012 and attribute<.000002 and uv_error<.000002
    assert normal_error<.003
    return dict(name=case['name'],level=level,seed=case['seed'],nodes=len(objects),triangles=count,
        geometryBuffers=len(geo),meshBindings=len(binding),materialTints=len(j['materials']),
        maxWorldErrorM=round(spatial,9),maxNormalVectorError=round(normal_error,9),
        maxLinearPaintError=round(base,9),maxLinearEmissionError=round(shine,9),
        maxAttributeError=round(attribute,9),maxUVError=round(uv_error,9),cornerDataPreserved=True,
        independentImport=True,originalRampRecorded=True,externalFiles=0,referenceFaces=0,
        sha256=digest(file.read_bytes()),bytes=file.stat().st_size)


def execute():
    assert phase in ('export','readback')
    assert study.resolve(strict=True)==study and audit['blendSHA256']==digest(study.read_bytes())
    assert 'FINISHED' in bpy.ops.wm.open_mainfile(filepath=str(study),load_ui=True,use_scripts=False)
    paint=paint_info()
    out=job/'GLB'
    if phase=='export':
        out.mkdir()
    assert out.resolve(strict=True)==out
    items=[]
    for sc,case in zip(bpy.data.scenes,cases,strict=True):
        for k,level in enumerate(('near','far')):
            file=out/(case['name']+'-'+level+'.glb')
            buf=export(sc,case,k)
            if phase=='export':
                with file.open('xb') as f:
                    f.write(buf)
            assert file.resolve(strict=True)==file and buf==file.read_bytes()
            items.append((file,case,k))
    if phase=='readback':
        assert len(items)==2*len(cases)
        checks=[import_check(file,case,k,paint) for file,case,k in items]
        assert len({v['sha256'] for v in checks})==len(checks)
        record(out/'readback.json',dict(identicalGLBs=len(checks),actualImports=len(checks),levels=checks))
    assert digest(study.read_bytes())==audit['blendSHA256']
    print('GLB',phase,len(items),'PASS')
execute()
