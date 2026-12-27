"""Partial or complete pairs are labelled per view. Never infer a count from unequal hashes."""
from analyze import *
import original
def one(header,frames,base):
 info,build=builds()
 assert header['expected']==build['on']['web'] and header['launcherHash']==build['on']['launcher']
 a=rows(unpack('initial'),'begin')[0]
 for k in ('browser','gpu','view','geometry','geometryId','fixed','materials','dynamic','offline','fresh','nodes','shaft','root','entry'):
  assert a[k]==header[k],k
 index={i:(m,b,long)for i,m,b,long in header['fixed']}
 reference={x['tag']:x for x in base}
 replay={(x['tag'],x['k']):x for x in read('replay.json')['rows']}
 output=[];mismatch=[];unconfirmed=[];ordered=0;uploaded=0
 for i,v in enumerate(frames):
  tag=v['tag'];t=v['trace'];f=reference.get(tag)
  assert t['steps']==t['solverCalls']==6 and t['active']==106 and t['pins'] and not t['fallback']
  assert t['serial']==i+1 and t['draw']==sum(v[k]['draw']for k in allpasses) and t['tri']==sum(v[k]['tri']for k in allpasses)
  if f:
   for k in ('actor','settings','input','pose','geometry','post'):
    if f[k]!=v[k]:mismatch.append([tag,k])
   if t['tri']!=f['trace']['tri']:mismatch.append([tag,'tri'])
  item=dict(tag=tag,Q=v['settings'][0],diagnostic=bool(v['pose']),drawB=t['draw'],triB=t['tri'],msB=t['render'],post=v['post'])
  if f:item.update(drawA=f['trace']['draw'],msA=f['trace']['render'],triA=f['trace']['tri'],saved=f['trace']['draw']-t['draw'])
  for k in lanes:
   x=v[k];z=f[k]if f else None
   if not x['draw'] and not (z and z['draw']):continue
   ids=[idx for run in x['runs'] for idx in run[-1]]
   try:validate_lane('B',x,index)
   except AssertionError as e:mismatch.append([tag,k,'gl or membership',str(e)[:95]])
   uploaded+=x['gl'][4]
   rec=dict(B=x['draw'],tri=x['tri'],tower=len(x['runs']),members=len(ids),batches=x['batches'],gl=x['gl'],moving=len(x['motion']),
     bands=sorted({index[j][1]for j in ids}),target=x.get('target'))
   if z:
    for key in ('camera','target','expanded','order','components','motion','state','shared','tri','fixedTri'):
     if x.get(key)!=z.get(key):mismatch.append([tag,k,key])
    if ids!=validate_lane('A',z,index):mismatch.append([tag,k,'visibility'])
    if [run[1:]for run in x['runs']]!=expected(z['runs'],index):mismatch.append([tag,k,'packing'])
    if z['draw']-x['draw']!=len(z['runs'])-len(x['runs']):mismatch.append([tag,k,'draw'])
    ordered+=1
    same=f['images'].get(k,{}).get('sha')==v['images'].get(k,{}).get('sha')
    rec.update(A=z['draw'],towerA=len(z['runs']),shaEqual=same,changedPixels=0 if same else None)
    if not same:unconfirmed.append([tag,k])
   elif (tag,k)in replay:
    d=replay[tag,k]
    rec.update(archiveTower=d['fixed'],archiveMatchesOrder=digest(compact(ids))==d['order'],archiveMatchesMatrices=x['components']==d['components'])
   item[k]=rec
  output.append(item)
 paired=[v for v in output if 'drawA'in v]
 report=dict(scope='Production Web. Only the original 11 frame prefix has paired hashes. Unequal hashes have unknown pixel count. Signed geometry/matrices and actual GL uploads separate from pixels.',
   decision='HOLD',frames=len(output),paired=len(paired),pairedTargets=ordered,verifiedComponents=uploaded,
   pairedDrawA=count('drawA',paired),pairedDrawB=count('drawB',paired),pairedTriA=count('triA',paired),pairedTriB=count('triB',paired),
   mismatches=mismatch,unknownDifferences=unconfirmed,views=output)
 if paired:
  report.update(renderMsA=meter([v['msA']for v in paired]),renderMsB=meter([v['msB']for v in paired]))
 return report
def audit(log):
 a=unpack('initial');original.original(a)
 r=one(rows(log,'begin')[0],rows(log,'frame'),rows(a,'frame'))
 r['ended']=bool(rows(log,'end'));r['errors']=len(rows(log,'end')[0]['errors'])if r['ended']else None
 return r
if __name__=='__main__':
 if len(sys.argv)>1:
  p=Path(sys.argv[1]);log=parse(p.read_bytes(),True)
 else:log=unpack('candidate')
 r=audit(log)
 print(json.dumps({k:v for k,v in r.items()if k!='views'}))
 if '--pack' in sys.argv:
  pack(p,'candidate');jsonout('quick-result.json',r,False)
 elif len(sys.argv)==1:jsonout('quick-result.json',r,True)
