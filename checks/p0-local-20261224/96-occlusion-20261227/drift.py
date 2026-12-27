"""Independent 69 vs 69 first-frame drift, separate from same-build instrumentation differences."""
import base64,hashlib,json,statistics,sys,zlib
from pathlib import Path
from records import here,read,write,unpack
from verify import entries,split,LANES
PRIOR='9a8f5c241759f1c6398e76f536cbdc8de3444dc2'
BLOB='6e877ae13eaf9ff1774e14722e699ab875611b16'
FILE='checks/p0-local-20261224/91-render-20261227/A.raw.json'
def extract(path):
 b=path.read_bytes()
 assert hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==BLOB
 data=json.loads(b)
 raw=zlib.decompress(base64.b64decode(data['zlibBase64'],validate=True))
 assert len(raw)==data['bytes'] and hashlib.sha256(raw).hexdigest()==data['sha256']
 rows=[json.loads(x) for x in raw.splitlines()]
 begin=entries(rows,'begin')[0];f=entries(rows,'frame')[0]
 assert f['tag']=='meadow' and begin['pools']==0 and not begin.get('depth',False)
 return dict(commit=PRIOR,blob=BLOB,path=FILE,rawSha256=data['sha256'],expected=begin['expected'],launcher=begin['launcherHash'],
  version=begin['browser'],entry=begin['entry'],actor=[f['actor'][i] for i in [0,4,3,5,6,7,8]],settings=f['settings'],input=f['input'],
  values={k:f['trace'][k] for k in ['serial','steps','solverCalls','draw','tri','active','fallback','ownerSteps','pins']},
  passes={k:dict(camera=f[k]['camera'],draw=f[k]['draw'],tri=f[k]['tri'],image=f['images'][k]) for k in LANES})
def comparison(prior):
 assert prior['commit']==PRIOR and prior['blob']==BLOB and prior['path']==FILE
 m,arm=split(unpack('instrumented'));b,control=split(unpack('control'))
 f=control[0]
 assert b['depth']==False and b['expected']==prior['expected'] and b['launcherHash']==prior['launcher']
 assert b['browser']==prior['version'] and b['entry']==prior['entry']
 for key in ('actor','settings','input'):assert prior[key]==f[key]
 assert all(f['trace'][k]==v for k,v in prior['values'].items())
 out={}
 for k in LANES:
  a=prior['passes'][k];c=f[k];im=f['images'][k]
  assert a['camera']==c['camera'][:33] and a['draw']==c['draw'] and a['tri']==c['tri']
  assert all(a['image'][i]==im[i] for i in ('width','height'))
  out[k]=dict(previous=a['image']['sha'],control=im['sha'],probe=arm[0]['images'][k]['sha'],sameOriginal=a['image']['sha']==im['sha'])
 assert [out[k]['sameOriginal'] for k in LANES]==[True,False,True]
 assert len({out['mirror'][k] for k in ('previous','control','probe')})==3
 time={}
 for name,seq in [('instrumented',arm),('control',control)]:
  ms=[v['trace']['render'] for v in seq]
  time[name]=dict(mean=round(statistics.mean(ms),3),median=round(statistics.median(ms),3),serialMax=ms.index(max(ms))+1,maximum=round(max(ms),3),
   samples=[[v['tag'],round(t,3)] for v,t in zip(seq,ms)])
 return dict(priorVsControl=out,priorDifferentPixels=None,reason='Earlier pixels not retained, hashes only. Observers differ.',
  probeVsControl=read('result.json')['sameBuild']['images'],softwareRenderMs=time,productionAB=None)
if __name__=='__main__':
 if len(sys.argv)==3 and sys.argv[1]=='--extract':
  write('original-first.json',extract(Path(sys.argv[2])))
 report=comparison(read('original-first.json'))
 if len(sys.argv)==3 and sys.argv[1]=='--extract':write('drift.json',report)
 elif len(sys.argv)==2:assert read('original-first.json')==extract(Path(sys.argv[1]))
 assert report==read('drift.json')
 print('prior 69 / original 69 first frame', {k:q['sameOriginal'] for k,q in report['priorVsControl'].items()})
 print('probe / control median ms', [q['median'] for q in report['softwareRenderMs'].values()])
