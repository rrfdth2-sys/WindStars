"""Attribution for pinned input only. Resolve add sites, then material and dimensions where names are ambiguous."""
from collections import Counter
from math import isclose

steel={'516b74':'rail-foot','718992':'rail-web','c1d4d3':'rail-head'}
sects={'rail-foot':(.024,.105),'rail-web':(.062,.038),'rail-head':(.032,.077)}
def width(a,b):return isclose(a,b,abs_tol=.0001)
def part(col,size):
 x,h,w=size
 if col in steel:
  H,W=sects[steel[col]]
  assert width(h,H) and width(w,W)
  return steel[col]
 if col in ['71564a','7c6152']:
  if width(x,.4) and width(h,.14) and width(w,1.62):return 'support-cap'
  assert width(x,.24) and width(h,.102) and width(w,1.72)
  return 'sleeper'
 if col=='556470' and width(x,.49) and width(h,.10) and width(w,.49):return 'support-foot'
 if col=='394c55':
  assert width(x,.32) and width(w,.31)
  return 'support-post'
 role,H,W={'3e5155':('plate',.028,.22),'948b70':('bolt',.026,.036),'556470':('bed-upper',.31,1.83),'4c5552':('bed-lower',.18,2.10)}[col]
 assert width(h,H) and width(w,W)
 return role

def roles(q,m):
 name,col=q['name'],m['col']
 files=[s.split('.ts:')[0] for s in m['site']]
 src=files[0]
 lines=[int(s.split(':')[1])for s in m['site']]
 a,b=lines[:2]
 c=lines[2] if len(lines)>2 else 0
 def one(group,role):return group,Counter({role:q['instances']})
 if (src,a) in [('m02-world-ride',186),('m02-shaft-entry',102),('m02-transfer-native-fixture',169)] or (
   src=='m02-transfer-native-fixture' and a==37 and (b==138 or c==140)):
  parts=Counter()
  if m['sizes']:
   for size,k in m['sizes'].items():parts[part(col,list(map(float,size.split('x'))))]+=k
  else:parts[part(col,m['scale'])]=1
  assert sum(parts.values())==q['instances'] and q['triangles']==12*q['instances']
  return 'track',parts
 if src=='m02-shaft-entry':
  assert a==55
  return {60:one('lift','foundation'),223:one('track','toe-sleeper')}[b]
 if src=='m02-transfer-native-fixture':
  assert (a,b)==(37,41)
  if c==72:
   return {'826049':one('station','deck'),'9c8d63':one('station','walk'),
    '654a36':one('bridge','sill-stringer'),'747c79':one('bridge','sill-pier'),
    'b56c44':one('barrier','bumper')}[col]
  if c in (178,179):return one('barrier','receiver')
  assert c==202
  return one('vehicle','mine')
 if src=='m02-passenger-preview':
  return one('vehicle','coach-window' if q['transparent'] else 'passenger-train')
 if src=='m02-world-ride':
  if a==223 or a==191 and b in (211,212):return one('station','sign')
  assert a==191 and 194<=b<=202 or a in [231,236,239]
  return one('vehicle',{191:'wagon-body',231:'wagon-wheel',236:'wagon-lamp',239:'wagon-lamp'}[a])
 if src=='m02-earthwork-mount':
  surface=name.split('.')[-1]
  assert surface in ('top','founded')
  if '.formation.' in name:return one('earth','formation-'+surface)
  kind=name.split('.')[-2]
  assert kind in ('deck','apron')
  return one('station',kind+'-'+surface)
 if src=='m02-spread-install':
  return {113:one('earth','stepped-returns'),76:one('barrier','saddle-limit')}[a]
 if src=='m02-s43-carrier':
  if a==97:return one('switch','S43-'+steel[col])
  assert (a,b,c)==(36,40,111)
  return one('switch','S43-pin')
 if src in ('m02-return-shared-mesh','m02-intertie-switch'):
  if name.startswith('m02.ridge-tide.'):
   return one('shaft',name.split('.')[-1])
  assert name.startswith('m02.jade-mirror.intertie.')
  if '.head.' in name or '.profile.' in name:
   sub='rail-head' if '.head.' in name else 'rail-foot' if '.profile.0.' in name else 'rail-web'
   return one('switch' if src=='m02-intertie-switch' else 'track','intertie-'+sub)
  if src=='m02-intertie-switch':
   assert a==72
   return one('switch','intertie-'+name.split('.')[-1])
  if '.stringer.' in name:return one('bridge','intertie-stringer')
  return one('track',{'bed':'intertie-bed','timber':'intertie-sleeper'}[name.split('.')[-1]])
 if src=='m02-loaded-lift-mechanics':
  return one('lift',name.split('.')[-1])
 assert src=='rail-lift-view'
 if a==31:
  if b==57:return one('lift',{'58686a':'upright','688087':'guide'}[col])
  if b==111:return one('lift','deck-'+steel[col])
  for rows,kind in [
   ([48,49],'plinth'),([65],'jacket'),([71,95,98,99],'brace'),([82],'bracket'),([83],'tab'),
   ([86,87,91],'shoe'),([100,108],'deck'),([102,104,114,115],'gate'),([109],'deck-sleeper'),
   ([127,128,129,134],'pulley-support'),([131,132],'deck-eye'),([135,136],'counterweight')]:
   if b in rows:return one('lift',kind)
  raise AssertionError((src,a,b))
 return one('lift',{126:'sheave',145:'cable-arc',146:'cable'}[a])
