"""Pinned 876 source-role map. New generators must be reviewed, never silently called scenery."""
import re
def src(row):
 return row.get('via') or row['loc']
def site(row):
 return src(row).split('/')[-1].replace('.ts:',':')
def part(row):
 return site(row).split(':')[0]
def describe(row,ids):
 name=part(row);site_id=site(row);line=int(site_id.split(':')[1]);meta=row.get('meta')
 if name=='p0-playable-forge':
  if isinstance(meta,str):
   return ('forge',meta,'running-head' if meta=='railStrip' else 'walk-bed')
  group,extra=meta
  if group=='buffers':return 'forge','pin','stop'
  if group=='civil':
   r=['footing','roadbed','fill','wall-left','wall-right','crown'][extra]
   return 'forge','fitted-'+r,'civil-support' if extra<3 else 'wall-roof'
  assert group=='solidTrack'
  kind,color=extra
  r,p={
   0x516b74:('rail-foot','track-profile'),0x718992:('rail-web','track-profile'),0xc1d4d3:('rail-head','running-head'),
   0x556470:('bed','walk-bed'),0x4c5552:('sub-bed','walk-bed'),0x71564a:('sleeper','walk-bed'),0x7c6152:('sleeper','walk-bed'),
   0x3e5155:('plate','terminal-fitting'),0x948b70:('bolt','terminal-fitting')}[color]
  assert kind==('steel' if r.startswith('rail-') else 'bed' if 'bed' in r else 'tie')
  return 'forge','end-'+r,p
 if name=='m02-return-shared-mesh':
  if meta in ids:
   section,role=ids[meta]
   if role in ('running-head','rail-head','run-head'):p='running-head'
   elif role in ('closed-physical-engineering-stop','visible-and-collidable-sealed-bore-stop','real-closed-physical-stop'):p='stop'
   elif role=='rail-seat':p='rail-seat'
   elif re.search('wall|backing|roof|crown|lining|jamb|lintel|aperture|gutter',role):p='wall-roof'
   elif re.search('deck|landing|tread|stair|inspection|formation|bed|tie',role)and 'underdeck' not in role:p='walk-bed'
   else:p='civil-support'
   return 'return',role,p
  if meta.endswith('.refitted-terrain'):return 'rail-cut','refitted-terrain','walk-bed'
  if meta.startswith('m02.jade-mirror.intertie.'):
   k=meta.split('.')[3]
   return 'intertie',k,{'bed':'walk-bed','stringer':'civil-support','pier':'civil-support','timber':'walk-bed','head':'running-head','profile':'track-profile'}[k]
  if meta.startswith('m02.ridge-tide.'):return 'shaft',meta.split('.')[-1],'wall-roof'
  raise AssertionError(meta)
 if name=='m02-s43-carrier':
  label=meta[2];prefix=label.split('.')[0]
  group='s43-origin' if meta[0]=='m02.return.foothill.s43.turnout' else 'three-turnouts'
  if prefix in ('stock','main','west','carrier'):
   height=round(row['half'][1]*2,3);kind={.024:'foot',.062:'web',.032:'head'}[height]
   assert (prefix=='carrier')==(row['motion']=='kinematic')
   return group,prefix+'-'+kind,('switch-moving' if prefix=='carrier' else 'running-head' if kind=='head' else 'track-profile')
  return group,("west-foundation" if prefix=="west-foot" else prefix),{'real-locking-pin':'interlock','dry-anchor':'civil-support','west-foot':'civil-support','west-sleeper':'walk-bed','old-closed-stop':'stop'}[prefix]
 if name=='m02-transfer-native-fixture':
  k=meta[0]
  if k=='steel':assert meta[2]==0xc1d4d3
  return 'exchange',k,{'steel':'running-head','deck':'walk-bed','bed':'walk-bed','support':'civil-support','walk':'walk-bed','tie':'walk-bed',
   'pier':'civil-support','stringer':'civil-support','bumper':'stop','vehicle':'vehicle','receiver-closed':'stop'}[k]
 if name=='m02-loaded-field-preview':
  if meta.endswith('running-head'):return 'loaded-field','upper-head','running-head'
  if meta.endswith('cold-native-head-mate'):return 'loaded-field','head-mate','running-head'
  if meta.endswith('old-closed-receiver'):return 'loaded-field','receiver','stop'
  if '.span.' in meta:return 'loaded-field','bridge-'+meta.split('.')[-1],'civil-support'
  if '.pier.' in meta:return 'loaded-field','pier-'+meta.split('.')[-1],'civil-support'
  assert '.primary-cap.' in meta,meta
  return 'loaded-field','primary-cap','civil-support'
 if name=='m02-loaded-lift-device':
  k,s=meta
  if k=='rail':k='rail-'+{.024:'foot',.062:'web',.032:'head'}[round(row['half'][1]*2,3)]
  return 'lifts',s or k,'shaft-support' if k=='tower' else 'lift-moving'
 if name=='m02-loaded-lift-mechanics':return 'lifts',meta,'interlock'
 if name=='m02-jade-west-return-entry':
  if line==86:return 'west-bank','walk-strip' if 'step' in meta else 'crossing','walk-bed'
  k=meta[0]
  return 'west-bank',k,'walk-bed' if k in ('boarding-floor','walking-landing') else 'civil-support'
 if name=='m02-earthwork-mount':
  side=meta.split('.')[-1]
  return 'earthwork','formation-'+side if '.formation.' in meta else 'station-'+side,'walk-bed' if side=='top' else 'civil-support'
 if name=='m02-measured-heads':return 'measured','measured-heads','running-head'
 if name=='m02-intertie-switch':
  if line==57:return 'intertie','moving-'+('head' if '.head.' in meta else 'profile'),'switch-moving'
  return 'intertie',meta[1],'interlock'
 if name=='m02-world-ride':
  return ('vehicle','station-sign','obstacle') if line==224 else ('vehicle','train-envelope','vehicle')
 if name=='m02-shaft-entry':return 'shaft','foundation' if meta.endswith('.foundation') else 'sleeper','civil-support'
 if name=='m02-spread-install':return 'spread','wall' if line==114 else 'barrier','wall-roof' if line==114 else 'stop'
 if name=='m02-template-structures':return 'earthwork','closed-beam','civil-support'
 if name=='physics':
  return {23:('actor','capsule','actor'),50:('terrain','island','land'),53:('terrain','summit','land'),155:('stream','terrain','land'),
   159:('stream','tree-rock-proxy','obstacle'),214:('props','prop-'+str(meta),'impulse-prop')}[line]
 if name=='traffic':return 'transit',{69:'carrier',467:'pier',482:'boarding-gate',491:'guard',495:'guard',516:'column'}[line],{69:'vehicle',467:'walk-bed',482:'interlock',491:'obstacle',495:'obstacle',516:'civil-support'}[line]
 if name=='cable-cabin':return 'transit','cabin' if line==81 else 'terminal','vehicle' if line==81 else 'building'
 if name=='scenery':
  return 'scenery',{263:'tree-trunk',338:'prop-box',341:'prop-box',349:'prop-box',397:'stone',491:'feature-cylinder',540:'solid-tree',542:'solid-box'}[line],'obstacle'
 if name=='timber':return 'buildings','house-hull','building'
 if name.startswith(('rural-','rustic-')):return 'buildings',name+'-door' if site_id=='rustic-probe:170' else name,'interaction' if site_id=='rustic-probe:170' else 'building'
 if name in ('excavation','galleries','prism-support','rock-finish','caverns','spring'):
  return 'caves',name,'wall-roof' if row['shape']=='TriMesh' else 'obstacle'
 if name in ('stone','expedition'):return 'water',name,'obstacle' if name=='stone' else 'water-structure'
 if name in ('roads','skyways','ferry','terrace','starCourt'):
  return 'paths',name,'walk-bed' if row['shape']=='TriMesh' or site_id in ('starCourt:223','skyways:126','ferry:20','ferry:60','ferry:110','terrace:17') else 'path-structure'
 if name=='valley':
  if line==216:return 'valley','door','interaction'
  if line in (125,220,227):return 'valley','gate','wall-roof'
  if line in (97,104,111):return 'valley','bridge','walk-bed'
  return 'valley','structure','building'
 if name=='props':return 'scenery','layout-prop','obstacle'
 raise AssertionError(src(row))
def is_rail(row):
 return part(row).startswith('m02-') or part(row)=='p0-playable-forge'
