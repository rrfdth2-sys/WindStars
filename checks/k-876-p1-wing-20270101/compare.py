"""Narrow comparison only. Verify original inputs offline; do not load a browser, package, edit or apply a patch."""
from pathlib import Path
import hashlib,io,json,re,subprocess,sys,zipfile
if not __debug__:raise SystemExit('enable assertions')
def sha(b):return hashlib.sha256(b).hexdigest()
def git(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def data(p):return sys.stdin.buffer.read() if p=='-'else Path(p).read_bytes()
mode,*args=sys.argv[1:]
if mode=='old':
 raw=data(args[0]);metric=data(args[1])
 assert git(raw)=='e1cad1f538c00b8455f9456e7e037944c06e5d61'
 assert git(metric)=='b6530c0bdb198e3101f47f785452c1a9da398f17'
 old=json.loads(raw);rollup=json.loads(metric)
 w,=[v for v in old['windows']if v['id']=='k571flight']
 m,=[v for v in rollup['runs']if v['id']==w['id']]
 rows=[dict(zip(old['columns'],row,strict=True)) for row in w['rows']]
 assert w['task']==m['task']=='flight'and m['scene']=='meadow'and m['quality']==1
 assert len(rows)==m['n']==34 and sum(v['steps']for v in rows)==m['steps']==204
 assert m['fallback']==['out-of-domain-or-motion'] and m['fallbackFrames']==23
 assert [v['fallbackFlag']for v in rows]==[0]*11+[1]*23
 assert [v['active']for v in rows]==[106]*11+[7784]*23
 assert [v['ownerSteps']for v in rows[10:12]]==[414,420]
 assert m['transition']['firstObservedStep']==420 and m['transition']['ownerStepsBefore']==414
 result=dict(commit='80c3859943f4cb6718c011e088c966b19fa95d28',directory='checks/p0-local-20261224/57.1-r8-rx7700s-20261226',
   samplesBlob=git(raw),metricsBlob=git(metric),sampleSHA256=sha(raw),metricSHA256=sha(metric),
   run=w['id'],scene=m['scene'],quality=m['quality'],samples=len(rows),steps=m['steps'],fallbackFrames=m['fallbackFrames'],
   fallback=m['fallback'],transition=[{k:v[k] for k in ['serial','ownerSteps','active','fullIndexes','fallbackFlag']} for v in rows[10:12]])
elif mode=='current':
 patch=data(args[0]);dry,app=map(Path,args[1:])
 assert git(patch)=='efa1a55f45b7805e6613322ebcb6524c20c18225'
 assert sha(dry.read_bytes())=='45ecc5a4fc16d823e3a4f71c67a9f10356fd06cd56e97d6656484553a489b7ef'
 with zipfile.ZipFile(dry)as z:
  with zipfile.ZipFile(io.BytesIO(z.read(next(n for n in z.namelist()if n.endswith('/Recovery/DryBank-Inputs.zip')))))as src:
   files={n[16:]:src.read(n)for n in src.namelist()if n.startswith('candidate/coach/')}
   raw=src.read('candidate/flags.json')
 agg=hashlib.sha256()
 for p in sorted(files):agg.update(p.encode()+b'\0'+files[p]+b'\0')
 assert len(files)==876 and agg.hexdigest()=='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
 assert sha(raw)=='c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1'
 switches=json.loads(raw)
 names=['FORGE_55','FORGE_56','FORGE_58','SOLVER_REGIONS','LOCAL_INDEX','SEALED_CELLS']
 assert all(switches['VITE_WS_PRIVATE_P0_'+k]=='1'for k in names)
 counts={}
 for seg in re.split(r'^\+\+\+ b/',patch.decode(),flags=re.M)[1:]:
  path=seg.splitlines()[0]
  body=files[path].decode()
  sites=[];last=-1
  for block in re.split('^@@ ',seg,flags=re.M)[1:]:
   lines=block.splitlines()
   length=int(re.search(r'\+[0-9]+,([0-9]+) ',lines[0]).group(1))
   resultLines=[x[1:]for x in lines[1:]if x.startswith((' ','+'))]
   assert len(resultLines)==length
   post='\n'.join(resultLines)+'\n'
   assert body.count(post)==1
   begin=body.index(post)
   assert begin>last and (begin==0 or body[begin-1]=='\n')
   last=begin;sites.append(1+body.count('\n',0,begin))
  counts[path]=dict(sha256=sha(files[path]),hunks=len(sites),lineStarts=sites)
 assert [v['hunks']for v in counts.values()]==[6,5,1,3]
 web='61871e5a08240f0b2014306e0e886a54e9c8dc8874f5b91cf5b6464734653d3e'
 assert subprocess.check_output(['node','P1-Driving-QA/driving.mjs','--verify'],cwd=app,text=True).strip()=='OK 101 '+web
 name='assets/p0-owner53-DwjTtmW_.js'
 chunk=(app/'web'/name).read_bytes()
 assert sha(chunk)=='1c1043e4c4b1c4dc6d4754e49eaf0a702cf8cee82301abaeaf585499fd2595d3'
 assert chunk.count(b'playerPath58')==3 and b'playerPath58:()=>E' in chunk and b'playerPath58?.()'in chunk
 assert all(word in chunk for word in (b'<.8&&A<48',b'out-of-domain-or-motion',b'__p0Guard53',b'__p0SolverRead',b'8192',b'4096'))
 result=dict(commit='50eec4443fdb20dc5e750f44ab891354a488a820',patch='checks/p0-local-20261224/58-r8/player58.1.patch',
   patchBlob=git(patch),patchSHA256=sha(patch),uniquePostimages=counts,matchingHunks=15,
   drySource=agg.hexdigest(),web=web,flagsSHA=sha(raw),enabled=['VITE_WS_PRIVATE_P0_'+n for n in names],chunk=name,chunkSHA=sha(chunk),
   limitation='Exact context and additions in four source files, switches and emitted guard. No path-selection telemetry or equivalence to long forward flight implied.')
else:raise ValueError('old or current')
print(json.dumps(result,indent=1))
