"""Confirm what ran on the two source generations. No asset or source output."""
from prepare import *
def inspect(kit,d):
 old=here.parent/'p0-sim-cost-20261231/P.json'
 assert sha(old.read_bytes())=='37e9e12d1cd3552ffc01ce1f6f16d112c8ca92995a1bd22f883c3b5d68d9f168'
 original=load(old)
 assert len(original['steps'])==222
 current=load(d/'P.json')
 assert len(current['steps'])==222
 assert original['qname']['rail intersectionWithShape']==70152 and current['qname']['rail intersectionWithShape']==19314
 assert sha((kit/'bundle.json').read_bytes())=='9f52f0d2337e5ae5964b4e8d75533c1f8a7f1e8c351f82379d77c3d1c1132d9a'
 pins=load(kit/'bundle.json')['files']
 v=pins['expected/seat/observed.json']
 for k in ['profile','A','B']:
  assert sha((d/k/'observed.json').read_bytes())==v==current['m']['proof']
 cfg=load(d/'A/observed.json')['effective']
 names='PRIVATE_P0_MOTION_83 PRIVATE_M02_R8_COACH PRIVATE_P0_COACH_67 M02_UNIFIED PRIVATE_P0_RAIL_127 PRIVATE_P0_S43_62 PRIVATE_TURNOUT_INSTANCES M02_YARD_SHAFT_CLOSED_RECEIVER PRIVATE_P0_TIDE_127K PRIVATE_YARD_OCCUPANCY_BROAD PRIVATE_P0_LOCAL_INDEX PRIVATE_P0_SEALED_CELLS'.split()
 flags={'VITE_WS_'+k:cfg['VITE_WS_'+k]for k in names}
 assert set(flags.values())=={'1'}and 'VITE_WS_ANDROID_RAIL_PREVIEW'not in cfg
 modules={}
 for key in ['world/p0-motion83','world/local-index','world/sealed-cells','cartography/m02-transfer-desk','cartography/m02-transfer-native-fixture','cartography/m02-unified-yard.local','cartography/m02-s43-carrier']:
  k='src/'+key+'.ts'
  modules[k]=sha((d/'source'/k).read_bytes())
  assert modules[k]==pins['seat/coach/'+k]
 return dict(olderProbeSha=sha(old.read_bytes()),oldShape=70152,currentShape=19314,measuredStepsEach=222,
   meanPerStep=[316,87],observed=v,flags=flags,absent=['VITE_WS_ANDROID_RAIL_PREVIEW'],modules=modules)
if __name__=='__main__':
 result=inspect(*(Path(x).resolve()for x in sys.argv[1:3]))
 if len(sys.argv)==4:write(Path(sys.argv[3]),result)
 else:assert result==load(here/'lineage.json')
 print('lineage verified')
