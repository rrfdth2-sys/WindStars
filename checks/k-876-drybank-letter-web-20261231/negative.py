"""Negative checks of the offline readers, using transient copies only. Never writes any slot or starts the game."""
from audit import review
from moon_audit import check
from lineage import *
import lzma
ticket=read(here/'web/lease.json')
def raw(k):return lzma.decompress((here/k/'receipt.json.xz').read_bytes())
web=raw('web');moon=raw('moon')
assert pretty(review(ticket,web))==(here/'web/result.json').read_bytes()
assert pretty(check(json.loads(moon)))==(here/'moon/result.json').read_bytes()
def denied(label,op):
 try:op()
 except AssertionError:print('Rejected',label)
 else:raise AssertionError(label)
def test_web(label,edit):
 d=json.loads(web);edit(d)
 denied(label,lambda:review(ticket,compact(d)))
test_web('timeout promoted',lambda d:d.update(outcome='COMPLETE'))
test_web('untrusted touch',lambda d:d['touch'][-1].update(trusted=False))
test_web('reward without claim',lambda d:d['changes'][-1]['state']['counts'].update(items=1))
test_web('legacy mirror delta',lambda d:d['stores'][-1]['keys']['mirror'].update(size=24))
test_web('nonisolated key',lambda d:d['stores'][0]['keys']['slot'].update(key=key('windstars.save.2')))
def test_gate(label,stage,file,idx,edit,rehash=False):
 d=json.loads(moon);n=stage+'/'+file+'.jsonl'
 wire=d[n].splitlines(keepends=True)
 v=json.loads(wire[idx]);edit(v);wire[idx]=compact(v).decode()+'\n';d[n]=''.join(wire)
 if rehash:
  # Alter both saved digest references in memory so the trajectory checks must detect the bad step.
  assert file=='steps'
  end=stage+'/end.json'
  a=json.loads(d[end]);a['hash']=key(d[n]);d[end]=compact(a).decode()
  ident=json.loads(d['identity.json']);next(r for r in ident['runs']if r['stage']==stage)['steps']=a['hash']
  d['identity.json']=compact(ident).decode()
 denied(label,lambda:check(d))
test_gate('missing gate press','earn','orders',2,lambda e:e.update(enabled=False))
test_gate('no gate persistence','restart','journal',0,lambda e:e.update(stored=0))
test_gate('profile mismatch','restart','stores',0,lambda e:e['file'].update(sha256=key('different')))
test_gate('airborne at return crossing','restart','steps',167,lambda e:e.update(ground=False),True)
test_gate('jump over gate','earn','steps',280,lambda e:e['p'].__setitem__(2,-26),True)
