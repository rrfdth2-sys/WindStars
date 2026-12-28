"""Summarize call sites after checking against the uninstrumented traces."""
import collections,sys,json,re
from pathlib import Path
import driver
from verify import sha,j,short
assert __debug__
def export(dest,src,matrix):
 r=short(src)[0]
 data=j(src/'calls.local.json')
 total=data['total']
 assert total=={'tree':r['builds'],'scene':r['queries']}
 linked=[]
 for ref in j(matrix)['runs']:
  if ref['source']!=r['source']:continue
  keys='source actions inputs queries cause builds direct support quality protected states phaseHash braking oldSetterCaught'.split()
  assert all(ref[k]==r[k]for k in keys)
  linked.append(ref['lane'])
 assert len(linked)==2
 parent=collections.defaultdict(collections.Counter)
 by=collections.defaultdict(collections.Counter)
 groups=collections.defaultdict(collections.Counter)
 for stage,scope,method,frames,n in data['data']:
  assert scope in ['request','pose','simulate','ui','observe']and n>0
  assert stage in ['before','depart','throw','run','stop']
  frame=frames[0]if frames else '(unresolved)'
  assert not frames or re.fullmatch(r'[a-zA-Z0-9.]+ \((cartography/)?[a-z0-9.\-]+\.ts:\d+:\d+\)',frame)
  k='tree'if method=='tree'else'scene'
  parent[k][method+' @ '+frame]+=n
  by[k][scope]+=n
  source='index'if k=='tree'else'measured head'if'm02-s43-carrier'in frame else'clearance'if'm02-transfer-desk'in frame else'other'
  groups[source][scope]+=n
 for k in total:assert total[k]==sum(by[k].values())==sum(parent[k].values())
 assert [by['scene'][i]for i in ['simulate','ui']]==r['all']['work'][0:4:3]
 assert [by['tree'][i]for i in ['simulate','ui']]==r['all']['work'][2:6:3]
 assert sum(groups['measured head'].values())==66072 and sum(groups['clearance'].values())==34207
 out={k:r[k]for k in 'source driver states inputs support phaseHash builds cause queries direct rawHash'.split()}
 out.update(checked=linked,trace=sha((src/'calls.local.json').read_bytes()),total=total,scope=by,groups=groups,
            firstGameFrame={k:dict(v.most_common())for k,v in parent.items()})
 dest.write_text(json.dumps(out,ensure_ascii=False,indent=1)+'\n')
 print(linked,total,by)
if __name__=='__main__':export(*map(Path,sys.argv[1:]))
