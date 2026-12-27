"""Negative tests of the diagnostic verifier using ephemeral in-memory copies."""
from verify import collect,verify
from copy import deepcopy
d=collect();verify(d)
tests=[
 ('drop-build',lambda t:t['A']['events'].pop(280)),
 ('duplicate-serial',lambda t:t['A']['events'][20].__setitem__(1,21)),
 ('alter-state',lambda t:t['B']['rows'][101].__setitem__('proof','0'*64)),
 ('miss-stale-cast',lambda t:t['barriers']['extra'][1].__setitem__('hit',5)),
 ('unrefreshed-cast',lambda t:t['barriers']['extra'][2]['pre'].__setitem__(0,774)),
 ('stand-through-plug',lambda t:t['barriers'].__setitem__('canStand',True)),
 ('allow-pin-motion',lambda t:t['rig']['trials'][0]['stages'][7][4].__setitem__(1,True)),
 ('grant-not-withdrawn',lambda t:t['rig']['trials'][1].__setitem__('v',1.2)),
 ('substitute-car',lambda t:t['A']['rows'][280].__setitem__('id',221)),
 ('erase-motion',lambda t:t['A']['patterns'][14].__setitem__('changed',[])),
 ('drop-moving-leaf',lambda t:t['B']['patterns'][16]['movers'].pop()),
 ('change-terrain',lambda t:t['geometry']['seated'].__setitem__('shared',9)),
 ('move-residual',lambda t:t['reconciliation']['estop']['residuals'].append([500,1])),
 ('unobserved-edit',lambda t:t['barriers']['extra'][0].__setitem__('changedCount',True)),
 ('ignore-fallback',lambda t:t['runs']['B']['checks'].__setitem__('firstFallback',4)),
 ('double-count-demand',lambda t:t['A']['rows'][270]['counts'].__setitem__(0,4)),
 ('delay-braking',lambda t:t['A']['rows'][312].__setitem__('v',.001))]
for name,modify in tests:
 x=deepcopy(d);modify(x)
 try:verify(x)
 except AssertionError:continue
 raise RuntimeError(name)
print('Rejected',len(tests),'tampered in-memory records')
