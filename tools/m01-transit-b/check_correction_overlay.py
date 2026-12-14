"""Verify isolated B overlay and negative controls. Does not place geometry."""
import copy, json, math
from pathlib import Path
import sys

def gate(condition, code):
    if not condition:
        raise ValueError(code)
def guarded_grade(s, target):
    gate(s['status']=='HOLD_LAYOUT' and s['targetRise']==target, 'NO_LAYOUT_PROMOTION')
    g=s['gradePct']/100
    L=s['easements']
    gate(g==.12 and len(L)==2 and all(l>=4 and math.degrees(math.atan(g*2/l))<=3.5 for l in L),'EASEMENT_TOO_STEEP')
    gate(s['plateauRun']>0 and math.isclose(g*(s['plateauRun']+sum(L)/2),target,abs_tol=1e-9),'GRADE_CLOSURE')
def validate(d):
    gate(d['schema']=='windstars.lab.transit-b-correction/1' and d['scope']=='isolated-static-only' and d['production'] is False and d['autoplace'] is False,'ISOLATION')
    gate(d['originalB']=='e25b95b753dad2596d0c4ec61735f46e9ffff469d596b251cb7a14061adedf02','SOURCE')
    gate(d['distance']=={'grade':'horizontal_metres','stationsAndStops':'3d_chainage_metres'},'DATUM')
    a,b,f=(d[k] for k in ('labA','labB','labF'))
    gate(a['status']=='STATIC_CHAIN_CLOSED' and a['chainLength']==40 and a['baseRail']==[[i,i+8] for i in range(0,40,8)],'A_CHAIN')
    gate(a['nodes']==[[f'N_LAB_A_0{i}',x] for i,x in enumerate((0,4,36,40),1)],'A_IDS')
    gate(a['stationSideOverlays']==[['ST_LAB_A_WEST',0,8],['ST_LAB_A_EAST',32,40]] and a['brakeOverlays']==[[4,8],[32,36]],'A_OVERLAYS')
    gate(a['stops']==[4,36] and a['buffers']==[0,40] and all(br[0]<=stop<=br[1] and st[1]<=br[0]<br[1]<=st[2] for br,stop,st in zip(a['brakeOverlays'],a['stops'],a['stationSideOverlays'])),'A_STOPS')
    guarded_grade(b,3.84)
    gate(b['curveGroups']==[[6,45,2],[8,45,2]] and b['brakeRuns']==[4] and b['stationSideOverlaysNotAdditive'] is True,'B_ROUTE_ROLES')
    bl=b['plateauRun']+sum(b['easements'])+sum(r*math.radians(theta)*n for r,theta,n in b['curveGroups'])+sum(b['brakeRuns'])
    gate(math.isclose(bl,b['arithmeticHorizontalRun'],abs_tol=1e-9),'B_RUN_CLOSURE')
    guarded_grade(f,8)
    gate(f['liftStroke']==8 and math.isclose(f['arithmeticGradeZoneRun'],f['plateauRun']+sum(f['easements']),abs_tol=1e-9),'F_RUN_CLOSURE')
    h=d['hardware']
    gate(h['cart']=={'requiredLength':2.4,'measuredLength':1.8,'measuredWidth':1.24,'measuredLoadedHeight':1.33,'status':'HOLD_PROXY'},'CART_ENVELOPE')
    gate(h['lift']=={'requiredClearRailLength':4,'measuredRailLength':3,'status':'HOLD_PROXY'},'LIFT_ENVELOPE')
    gate(h['rail']=={'innerGauge':1,'centerSpacing':1.06,'railTopFromFoundation':.18,'straightProxyTris':132,'seam':{'kind':'original-triangle-projection','flushUnsupported':0,'gap20mmUnsupported':9,'raysPerCase':48,'physics':'NOT RUN'}},'NO_MESH_PROMOTION')

def main(argv):
    path=Path(argv[0]) if argv else Path(__file__).resolve().parents[2]/'checks/m01-transit-b/correction-overlay-v1.json'
    d=json.loads(path.read_text())
    validate(d)
    changes=[
        (('production',),True), (('autoplace',),True),
        (('labA','baseRail'),[[0,8],[8,24],[24,32],[32,40]]), (('labA','stops'),[4,39]),
        (('labB','easements'),[2,2]), (('labB','plateauRun'),24),
        (('labB','arithmeticHorizontalRun'),56), (('labF','liftStroke'),3.84),
        (('labB','status'),'PASS'), (('hardware','cart','status'),'APPROVED'),
        (('hardware','lift','measuredRailLength'),4), (('hardware','rail','seam','physics'),'PASS'),
    ]
    for path,value in changes:
        bad=copy.deepcopy(d)
        obj=bad
        for key in path[:-1]:
            obj=obj[key]
        obj[path[-1]]=value
        try:
            validate(bad)
        except ValueError:
            continue
        raise RuntimeError(f'bad input accepted: {path}')
    print(json.dumps({'staticOverlay':'PASS','negativeMutations':len(changes),'physics':'NOT RUN','production':'HOLD'}))
if __name__=='__main__':
    main(sys.argv[1:])
