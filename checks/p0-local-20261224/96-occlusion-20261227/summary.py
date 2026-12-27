"""Recompute actual pass totals and same-callback WebGL availability."""
from collections import defaultdict
from records import read,write,unpack
def census(d):
 pin=read('inputs.json')
 assert d['entry']['expected']==pin['original'] and d['entry']['launcherHash']==pin['launcher69']
 assert d['entry']['fresh'] and not d['entry']['errors'] and d['entry']['web']==100
 assert d['entry']['entry']=='https://appassets.androidplatform.net/index.html'
 assert d['nodes']==14663 and d['roots']==2595 and d['settings0']==[1,1] and d['settings']['q']==1
 assert d['missing']==sum(a[10] is None for key in ('main','mirror','shadow') for a in d[key])==3771 and d['trace']['active']==106 and not d['trace']['fallback']
 assert d['trace']['serial']==1 and d['layer']=='L0' and 'SwiftShader' in d['gpu']
 result={'passes':{},'frameEndAvailable':d['readyAtFrameEnd'],'trace':d['trace'],'eye':d['eye'],'gpu':d['gpu']}
 for lane in ('main','mirror','shadow'):
  rows=d[lane];counts=defaultdict(lambda:[0]*7)
  assert d['totals'][lane]==[sum(x[i] or 0 for x in rows) for i in (7,6,10,11)]
  for x in rows:
   i,rt,name,kind,mat,geo,tri,n,flags,count,hit,sync=x
   assert hit in (0,1,None) and sync in (0,1) and n==1 and tri>=0
   a=counts[d['labels'][name]];a[0]+=1;a[1]+=tri;a[2]+=int(hit==1);a[3]+=int(hit==0);a[6]+=int(hit is None)
   a[4]+=count if flags&1 else 0;a[5]+=bool(flags&4)
  result['passes'][lane]=dict(target=d['targets'][lane],draw=len(rows),tri=d['totals'][lane][1],
    hits=d['totals'][lane][2],zero=sum(x[10]==0 for x in rows),unknown=sum(x[10] is None for x in rows),immediate=d['totals'][lane][3],
    fields=['draw','triangles','anySamples','zeroSamples','instancedCount','castShadow','unknown'],
    families=dict(sorted(counts.items(),key=lambda t:-t[1][0])))
 for k in ('draw','tri'):assert sum(p[k] for p in result['passes'].values())==d['trace'][k]
 assert d['trace']['draw']==4519 and d['trace']['tri']==5598671
 for k in ('main','mirror'):
  a=result['passes'][k]['families']['mine-lanterns']
  assert a[:2]==[96,20700] and a[4:6]==[1150,0]
 assert 'mine-lanterns' not in result['passes']['shadow']['families']
 return result
if __name__=='__main__':
 result=census(unpack('census'));write('census.json',result)
 for name,v in result['passes'].items():print(name,v['draw'],v['tri'],v['hits'],v['zero'],v['unknown'],v['immediate'],v['target'],list(v['families'].items())[:9])
