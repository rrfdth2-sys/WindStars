"""Editable XYZ references. Control curves and authored anchors only. No physics or new structures."""
import sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from common import *

FILE=BLENDS/'05_Field_Guides.blend'
INPUT=ROOT.parent/'inputs'
DIST=read(INPUT/'field-habitat-v1/districts.json')
FLORA=read(INPUT/'flora.json')
RAIL=read(INPUT/'return.json')
SHAFT=read(INPUT/'shaft.json')
assert RAIL['mode']=='CLOSED_NO_VEHICLE' and RAIL['routeGrant']==False and not RAIL['linkIds']
def xyz(v):return C.to_3x3()@Vector(v[:3])
def identify(o,ident,kind,group,tag):
    group.objects.link(o)
    o['ws_ref']=ident;o['ws_kind']=kind;o['ws_sourceDocument']=tag
    o['ws_role']='control reference only';o['ws_routeGrant']=False
    o.hide_render=True;o.show_in_front=True;o.display_type='WIRE'
    return o

def curve(group,item,tag,cubic=False):
    points=item['points'];ident=item['id'];kind=item.get('kind','rail.closed')
    data=bpy.data.curves.new(ident,type='CURVE');data.dimensions='3D'
    data.resolution_u=24
    s=data.splines.new('BEZIER' if cubic else 'POLY')
    if cubic:
        assert len(points)==4 and set(item)=={'id','points'}
        s.bezier_points.add(1)
        a,b=s.bezier_points
        for p in [a,b]:p.handle_left_type='FREE';p.handle_right_type='FREE'
        a.co,a.handle_right,b.handle_left,b.co=map(xyz,points)
        a.handle_left=2*a.co-a.handle_right
        b.handle_right=2*b.co-b.handle_left
    else:
        assert len(points)>1
        s.points.add(len(points)-1)
        for pt,v in zip(s.points,points):pt.co=(*xyz(v),1)
    o=identify(bpy.data.objects.new(ident,data),ident,kind,group,tag)
    if 'width' in item:o['ws_widthM']=item['width']
    if 'drape' in item:o['ws_drape']=item['drape']
    return o

def anchor(group,item,tag):
    ident=item['id'];point=item.get('at') or item['points'][0]
    o=identify(bpy.data.objects.new(ident,None),ident,item['kind'],group,tag)
    o.empty_display_type='ARROWS' if item.get('model') else 'PLAIN_AXES'
    o.empty_display_size=.48
    o.location=xyz(point)
    o.rotation_euler=(0,0,math.radians(item.get('yaw',0)))
    if len(point)>3:o['ws_layer']=point[3]
    o['ws_scale']=item.get('scale',1);o['ws_model']=item.get('model','')
    return o
def districts():
    return [*DIST,{'id':'shaft-flora','features':FLORA}]
def elements(d):
    return [*d.get('ways',[]),*d.get('structures',[]),*d['features']]

def build():
    scene=init('WindStars • 源控制线与锚点')
    root=newcol('WS_Guides')
    for d in districts():
        g=newcol('WS_Ref_'+d['id'],root)
        g['ws_owner']=d['id']
        groups={}
        for item in elements(d):
            kind=item['kind']
            if kind not in groups:groups[kind]=newcol(d['id']+' • '+kind,g)
            if len(item.get('points',[]))>1:o=curve(groups[kind],item,d['id'])
            else:o=anchor(groups[kind],item,d['id'])
            o['ws_recipe']=json.dumps(item,ensure_ascii=False,separators=(',',':'))
    ret=newcol('WS_Closed_Return',root)
    ret['ws_mode']=RAIL['mode'];ret['ws_routeGrant']=False
    ret['ws_topologySHA']=RAIL['topologySHA'];ret['ws_geoLengthM']=RAIL['geoLengthM']
    for s in RAIL['sections']:
        col=newcol(s['id'],ret)
        col['ws_sectionRoot']=s['root']
        for e in s['edges']:curve(col,e,'return.json',True)
    shaft=newcol('WS_Shaft_Strips',root)
    for strip in SHAFT['site']['strips']:
        for edge in ('left','right'):
            points=[r[edge] for r in strip['rows']]
            curve(shaft,{'id':strip['id']+'.'+edge,'kind':strip['kind'],'points':points},'shaft.json')
    note('00 • 源线说明','''本文件只包含原始配方锚点、道路与洞穴控制线、已封闭回程铁路的 Bézier 曲线和斜井条带边缘。
锚点仅供坐标核对。道路铺面、实际地形、地下岩体和轨道的视觉模型分别保存在 parts 中。
贴地、洞穴挖掘和实体碰撞由游戏负责。曲线没有厚度，不参加渲染，也不开放通行。''')
    for screen in bpy.data.screens:
        for a in screen.areas:
            if a.type=='VIEW_3D':a.spaces.active.overlay.show_extras=True
    view((40,0,0),530,(0,-.3,1),True)
    save(FILE)

def audit():
    assert Path(bpy.data.filepath).resolve()==FILE
    refs={(o['ws_sourceDocument'],o['ws_ref']):o for o in bpy.context.scene.objects}
    assert len(refs)==len(bpy.context.scene.objects)
    peak=0;n=0;total=0
    def match(o,pts):
        nonlocal peak,n
        n+=1
        if o.type=='EMPTY':b=np.array([o.matrix_world.translation])
        else:
            s=o.data.splines[0]
            if s.type=='BEZIER':
                a,z=s.bezier_points;b=np.array([a.co,a.handle_right,z.handle_left,z.co])
            else:b=np.asarray([p.co[:3] for p in s.points])
        expected=np.array([x[:3] for x in pts])
        peak=max(peak,float(np.max(abs(coords_game(b)-expected))))
        assert not o['ws_routeGrant'] and o.hide_render
    for d in districts():
        for item in elements(d):
            match(refs[d['id'],item['id']],item.get('points',[item.get('at')]))
    for s in RAIL['sections']:
        for e in s['edges']:
            match(refs['return.json',e['id']],e['points'])
            t=np.linspace(0,1,193);u=1-t
            p=np.column_stack([u**3,3*u*u*t,3*u*t*t,t**3])@np.array(e['points'])
            total+=np.linalg.norm(np.diff(p,axis=0),axis=1).sum()
    for strip in SHAFT['site']['strips']:
        for edge in ('left','right'):
            match(refs['shaft.json',strip['id']+'.'+edge],[r[edge] for r in strip['rows']])
    assert peak<.00004 and n==len(refs)
    receipt={'fileSHA256':sha(FILE),'reopened':True,'verifiedReferences':len(refs),'anchors':sum(o.type=='EMPTY' for o in refs.values()),
         'maxControlPointDeltaM':peak,'closedCubicEdges':sum(len(s['edges']) for s in RAIL['sections']),
         'sourceLengthM':RAIL['geoLengthM'],'sampledCubicLengthM':float(total),'railMode':RAIL['mode'],'routeGrant':False}
    write(CHECKS/'field-guides.json',receipt)
    print('GUIDES',receipt)
if __name__=='__main__':
    if ARGS==['build']:build()
    elif ARGS==['audit']:audit()
    else:raise ValueError('build | audit')
