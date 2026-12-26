"""Mutate copies of numerical evidence in memory. Never touch the game or a profile."""
from copy import deepcopy
import json
from pathlib import Path
import timing,contact,index
assert __debug__
here=Path(__file__).resolve().parent
g=timing.read('geometry.json');r=timing.load();n=timing.read('native.json')
order=(here/'order.txt').read_text().splitlines();ix=timing.read('index.json')
assert contact.check(g)==timing.read('contact.json') and json.loads(json.dumps(timing.evaluate(r,n,g,order)))==timing.read('timing.json') and index.validate(ix)
rejected=[]
def reject(name,values,test,mutation):
 v=deepcopy(values);mutation(v)
 try:test(v)
 except AssertionError:rejected.append(name);return
 raise RuntimeError('missed '+name)
for tag,f in [
 ('missing pin',lambda v:v['B']['groups'][2].update(pinDigest='0')),
 ('wrong number of visual rows',lambda v:v['B']['display'].update(rows=86381)),
 ('unrestored support',lambda v:v['B']['fault'].update(restoredProved=False)),
 ('false proof on missing rail',lambda v:v['B']['fault'].update(missingDenied=False)),
 ('lost tread at seam',lambda v:v['B']['support'][3].update(seams=139)),
 ('changed mechanical stage',lambda v:v['B']['throws'][0]['trace'][10].__setitem__(0,'dock')),
 ('dropped world body',lambda v:v['A'].update(initialCount=21791)),
 ('forced reversal',lambda v:v['A']['throws'][1].update(reverseRefused=False)),
 ('unauthorized map change',lambda v:v['normalizedChanges'].append('assets/another.js'))]:
 reject(tag,g,contact.check,f)
for tag,f in [('missing step',lambda v:v['B1'].pop()),('missed solve',lambda v:v['A1'][42].update(solves=0)),
 ('changed grounding',lambda v:v['B2'][173].update(ground='False')),('invalid time',lambda v:v['B1'][0].update(cpu_us=0)),
 ('missed revoke',lambda v:v['B2'][186].update(revoked=0))]:
 reject(tag,r,lambda v:timing.evaluate(v,n,g,order),f)
reject('bad order',order,lambda v:timing.evaluate(r,n,g,v),lambda v:v.reverse())
reject('unaccounted builds',ix,index.validate,lambda v:v['B2'].update(explicit=20))
print(json.dumps({'rejected':len(rejected),'tests':rejected},indent=1))
