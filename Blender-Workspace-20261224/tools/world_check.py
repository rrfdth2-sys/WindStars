"""Independent disk re-open. Verify evaluated GN instance transforms against Three, not modifier input counts."""
from common import *
from visual import *
from world import PARTS,RESULTS,INVENTORY
from collections import defaultdict

def matarr(m):return [list(row) for row in m]
def world_extent(points,matrices):
    # Exact transformed vertex bounds per placement, not transformed local boxes.
    m=np.asarray(matrices,dtype='d')
    n=len(points)
    lo=[];hi=[]
    step=max(1,160000//n)
    for i in range(0,len(m),step):
        b=m[i:i+step]
        a=points@b[:,:3,:3].transpose(0,2,1)+b[:,None,:3,3]
        lo.append(a.min(1));hi.append(a.max(1))
    return np.stack((np.concatenate(lo),np.concatenate(hi)),axis=1)

def get_points(obj):
    info=next(n for n in obj.modifiers[0].node_group.nodes if n.type=='OBJECT_INFO')
    return info.inputs['Object'].default_value

def evaluated():
    dg=bpy.context.evaluated_depsgraph_get()
    out=defaultdict(list)
    for inst in dg.object_instances:
        if inst.is_instance and inst.parent and 'ws_draw' in inst.parent.original:
            out[inst.parent.original['ws_draw']].append((inst.persistent_id[0],matarr(inst.matrix_world)))
    return out

def actual(o,parts,r):
    if r['count']>LIMIT:
        obj=o[-1]
        assert len(obj.data.vertices)==r['count'] and obj['ws_count']==r['count']
        assert 'ws_rotation' in obj.data.attributes and 'ws_scale' in obj.data.attributes
        lst=parts.pop(r['id'],[])
        assert len(lst)==r['count'],('evaluated count',r['id'],len(lst),r['count'],list(parts)[:8])
        if sorted(i for i,m in lst)==list(range(r['count'])):lst.sort(key=lambda x:x[0])
        return get_points(obj).data,np.asarray([m for _,m in lst],dtype='d')
    assert len(o)==r['count']
    mesh=o[0].data;assert all(x.data==mesh for x in o.values())
    return mesh,np.asarray([matarr(o[j].matrix_world) for j in range(r['count'])],dtype='d')

def source_matrices(p,r):
    base=np.array(r['matrix']).reshape(4,4).T
    if 'transforms' in r:
        bb=np.asarray(list(p.records(r['transforms']))).reshape(-1,4,4).transpose(0,2,1)
        return base@bb
    return base[None,:,:]
def positions(mesh):
    return coords_game(verts(mesh))
def library_xyz(name):
    item={'Pavilion':'pavilion','Pavilion_Far':'pavilion-far'}.get(name,'scenery')
    donor=GLB(PRIVATE/(item+'.glb'))
    parts=donor.prim(name if item=='scenery' else 'Pavilion')
    return np.concatenate([donor.read(x['attributes']['POSITION'])[np.unique(donor.read(x['indices']).flatten())] for x in parts])

def attrs_checked(p,r,data,mesh,idx):
    expect=mesh['ws_geometrySHA256']
    h=hashlib.sha256()
    geo=p.geometries[r['geometry']]
    for k,a in [*sorted(geo['attributes'].items()),('index',geo.get('index'))]:
        if a:
            h.update(str((k,a['kind'],a['normalized'],a['components'],a['count'])).encode())
            h.update(p.binary[a['offset']:a['offset']+a['bytes']])
    h.update(str(geo['range']).encode());assert h.hexdigest()==expect
    assert mesh.materials[0]['ws_index']==r['materials'][0]
    assert len(mesh.polygons)*3==len(idx)==len(mesh.loops)
    faces=np.empty(len(idx),dtype='i')
    mesh.loops.foreach_get('vertex_index',faces);assert np.array_equal(idx,faces)
    assert np.array_equal(data['position'],positions(mesh))
    for col in ('color','tint','sway'):
        if col not in data:continue
        n=1 if col=='sway' else 4
        v=np.empty((len(mesh.vertices),n),dtype='f')
        mesh.attributes[col].data.foreach_get('value' if n==1 else 'color',v.ravel())
        assert np.max(np.abs(v[:,:data[col].shape[1]]-data[col]))<1e-6
    for uv in ('uv','uv1'):
        if uv not in data:continue
        layer=mesh.uv_layers[0 if uv=='uv' else 1]
        v=np.empty((len(idx),2),dtype='f')
        layer.uv.foreach_get('vector',v.ravel())
        src=p.materials[r['materials'][0]]
        tex=src.get('map') or src.get('normalMap') or {}
        if not tex.get('flipY',True):v[:,1]=1-v[:,1]
        assert np.max(np.abs(v-data[uv][idx]))<1e-5
    if 'normal' in data:assert mesh.has_custom_normals

def audit(p,key,rows):
    file=PARTS/(key+'.blend')
    assert bpy.ops.wm.open_mainfile(filepath=str(file),load_ui=False,use_scripts=False)=={'FINISHED'}
    assert Path(bpy.data.filepath).resolve()==file.resolve()
    s=bpy.context.scene
    assert s['ws_part']==key and s.unit_settings.scale_length==1
    for lib in bpy.data.libraries:
        assert lib.filepath.startswith('//') and not lib.is_missing,(lib.filepath,lib.is_missing)
    root=bpy.data.collections['WS_'+key]
    assert root['ws_entry']==p.meta['entry']
    bykey=defaultdict(dict)
    for o in root.all_objects:
        if o.type=='LIGHT':continue
        assert o.type=='MESH' and 'ws_draw' in o
        coll=bykey[o['ws_draw']];assert o['ws_slot'] not in coll
        coll[o['ws_slot']]=o
    assert len(rows)==len(bykey)
    bpy.context.view_layer.update()
    instances_by_draw=evaluated()
    packed_images=packed()
    assert all(m.node_tree and not m.is_missing for m in bpy.data.materials)
    counts=Counter();peak=extent_peak=tint_peak=0
    item_data={};linked={};tested=set();used=set();local_xyz={}
    for r in rows:
        group=bykey[r['id']]
        gm=source_matrices(p,r)
        mesh,bm=actual(group,instances_by_draw,r)
        assert not mesh.is_missing and mesh.polygons and mesh.materials
        err=float(np.max(np.abs(gm-AXIS.T@bm@AXIS)))
        assert err<.00015,('matrix',key,r['id'],err,bm[0].tolist(),gm[0].tolist())
        peak=max(peak,err)
        if r.get('library'):
            name=r['library']
            assert mesh.library and mesh.name=='WS • '+name
            if name not in linked:linked[name]=library_xyz(name)
            native=linked[name]
        else:
            assert not mesh.library
            gi=r['geometry']
            if (mesh,gi) not in tested:
                data,idx,dropped,unused=native_data(p,p.geometries[gi])
                attrs_checked(p,r,data,mesh,idx)
                local_xyz[gi]=data['position']
                tested.add((mesh,gi))
            native=local_xyz[gi]
        used.add(mesh)
        actual_xyz=positions(mesh)
        # Convert evaluated Blender positions back to the game before comparing the
        # actual vertex extrema, including every instance of every merged primitive.
        found=world_extent(actual_xyz,AXIS.T@bm@AXIS)
        expected=world_extent(native,gm)
        delta=float(np.max(np.abs(found-expected)))
        assert delta<.00025,('AABB error',key,r['id'],delta)
        extent_peak=max(extent_peak,delta)
        counts['placements']+=r['count']
        counts['trianglesWithInstances']+=r['count']*len(mesh.polygons)
        counts['objects']+=len(group)
        counts['linkedPlacements']+=r['count'] if r.get('library') else 0
        counts['nodeInstances']+=r['count'] if r['count']>LIMIT else 0
        if 'tints' in r:
            if r['count']>LIMIT:
                vals=np.empty((r['count'],4),dtype='f')
                group[-1].data.attributes['ws_tint'].data.foreach_get('color',vals.ravel())
            else:vals=np.array([list(group[i].color) for i in range(r['count'])])
            tint_peak=max(tint_peak,float(np.max(np.abs(vals[:,:3]-array(p,r['tints'])))))
            assert tint_peak<1e-5,(r['id'],tint_peak)
            counts['tinted']+=r['count']
        for k,v in r.get('features',{}).items():
            for prop,expected_value in v.items():assert group[int(k)]['ws_'+prop]==expected_value
            counts['features']+=1
        for slot,o in group.items():
            extent=found[slot] if slot>=0 else np.array([found[:,0].min(0),found[:,1].max(0)])
            item_data[o.name]=[r['id'],slot,extent.tolist(),o.users_collection[0]['ws_group'],len(mesh.polygons),o['ws_count']]
    assert not instances_by_draw
    for mesh in used:
        if mesh.get('ws_replay'):
            assert mesh['ws_sourceVisible']==False and len(mesh.polygons)==492
            counts['nearSourceReplays']+=1
        counts['distinctMeshVertices']+=len(mesh.vertices)
        counts['distinctMeshFaces']+=len(mesh.polygons)
        counts['removedRepeatedIndices']+=mesh.get('ws_droppedRepeatedIndex',0)
        counts['unreferencedVertices']+=mesh.get('ws_unusedVertices',0)
    bounds=aabb([x[2] for x in item_data.values()])
    counts.update({'lights':len(bpy.data.lights),'distinctMeshes':len(used),'libraryMeshes':len(linked),'materials':len(bpy.data.materials),
                  'staticShaderSamples':sum(m.get('ws_staticShaderApproximation',False) for m in bpy.data.materials),'packedImages':len(packed_images)})
    assert counts['placements']==INVENTORY[key]['logicalInstances']
    assert len(item_data)==counts['objects']
    proof={'partition':key,'fileSHA256':sha(file),'sizeBytes':file.stat().st_size,'reopened':True,
          'sourceDraws':len(rows),'actual':dict(counts),'gameBoundsM':bounds,'maxMatrixDelta':peak,'maxVertexBoundsDeltaM':extent_peak,'maxTintDelta':tint_peak}
    write(RESULTS/(key+'.json'),proof)
    write(RESULTS/(key+'-objects.json'),item_data)
    print('VERIFIED',key,counts['placements'],'GN',counts['nodeInstances'],'vertices',counts['distinctMeshVertices'],'tris',counts['trianglesWithInstances'],'err',f'{peak:.7g}',f'{extent_peak:.7g}',flush=True)
