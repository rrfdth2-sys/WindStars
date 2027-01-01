"""Package the already tested runtime once. The immutable zip helper is inherited from the preceding 878 branch."""
from pathlib import Path
import sys,os,hashlib,subprocess,json,zipfile,shutil
if not __debug__:raise SystemExit('enable assertions')
os.umask(0o077)
here=Path(__file__).resolve().parent
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p):return json.loads(p.read_bytes())
def package(mode,checks,candidate,independent,art,original,dst,work):
 assert mode in ('create','readback')
 assert not work.exists()and work.parent.is_dir()and work.is_relative_to(here)==False
 assert dst.is_dir()and not dst.is_relative_to(here)and not dst.is_symlink()
 assert shutil.disk_usage(work.parent).free>100*1024*1024
 def check(k):
  first=k.split('/')[0]
  folder=checks/first
  return folder/'checks'/k if (folder/'checks'/first).is_dir()else checks/k
 old=check('k-878-south-foothill-20270101')
 helper=old/'packlib.py'
 assert digest(helper)=='8a52c287900a5d461c8f27f6e1d3b1f155601428133bf6d2b825ab502b86a6fa'
 sys.path.insert(0,str(old))
 import packlib as lib
 assert Path(lib.__file__).resolve()==helper
 label='WindStars-Silver-Return-20270101'
 source='5cb5bdcd19431db0ccfe3d9c0e7ce5f7bf16382f828192f9c4afca26a22bb219'
 web='781bdc8e9b83e1d8d3b1b0cc7d8eeadac86451729c1a91cbcfea27db0089ac62'
 profile='R8-63-127K-878-Silver-Return-Candidate-20270101'
 seals={'launcher.json':'8edd1add7dcbe9adb7d87946b31bdc5ad394c21bbb024ab50ae3ea2b3bfef58f','files.json':'78086dd9d88a842eef246a715835821ae2eaf5af1429c847b31d16a8941e67fe','source.json':'8858d87c43a5809940ddcf784d34d9f17ed612441308af9e91f05a885bf2f164','build.json':'ecc03de16b9224f793e69c9482395f5d501f286897fa79625af27aa181268ac2','production/manifest.json':'451ed00f884b871cbc9fcda5e951d6af5c127a0f224ea89358ced8b45985feb6'}
 assert not candidate.samefile(independent)
 for root in (candidate,independent):
  for k,v in seals.items():assert digest(root/k)==v,k
 proofs={'k-878-silver-return-b2-20270101/summary.json':'6d335f881bcb3a753a963bd95becc370f9c9468ba7319468121d6e9b34602949',
 'k-878-silver-return-touch-20270101/summary.json':'3067c73d6a9de474bc63d57597fe7e86e150859212fd68a7492e7308f393fd38',
 'k-878-slope-cold-save-20270101/summary.json':'c3b6c1f2088d8d6890fd8bc9d064aa49d142a24d5d328ee9f2af296ce133615b',
 'k-878-silver-return-touch-20270101/recovery.json':'5640d622c6811bae5cb528b80cde163cf7df050098ed0dfbf92aa223a6a0a412'}
 for k,v in proofs.items():assert digest(check(k))==v,k
 cpu,browser,cold,rebuild=[read(check(k))for k in proofs]
 for receipt in (cpu,browser,cold):
  assert receipt['source']==source and receipt['web']==web
 assert cpu['chain']=='PASS' and cpu['records']['physics']==26593 and cpu['strictGround']=='FAIL'
 assert cpu['bufferCount']==2 and cpu['addedRailM']==0 and round(cpu['lengths']['down'],3)==-58.435
 assert browser['routeCoverage']['legsInPriorModuleRecord']==14 and browser['routeCoverage']['webCompletedLegs']==2
 assert cold['firstResume']['terminalDistanceXZ']==0 and round(1000*cold['secondResume']['fromStopXZ'],2)==1.44
 assert rebuild['independentMatch']['files.json']==seals['files.json']and rebuild['matchedFiles']==121
 lock=read(candidate/'launcher.json')
 assert (lock['web'],lock['source'],lock['profile'])==(web,source,profile)and not lock['memoryOverlay']
 runtime=candidate/'local-preview'
 files=lib.directory(runtime)
 inventory=read(candidate/'files.json')
 assert lib.hashes(files)==inventory==lib.hashes(lib.directory(independent/'local-preview'))
 assert len(files)==121 and sum(map(len,files.values()))==36173965
 assert {k for k in files if not k.startswith(('runtime/','web/'))}=={'play.mjs','Play-High.cmd','desktop-save.mjs'}
 assert not any(any(x in k.lower()for x in ('radar-drain','w02','play-trace','profile','receipt-','node_modules'))for k in files)
 assert sum(k.startswith('runtime/') for k in files)==17
 manifest=read(candidate/'production/manifest.json')
 paths=[k for k in files if k.startswith('web/')]
 assert len(manifest)==len(paths)==101
 assert sorted('web/'+row['name'] for row in manifest)==sorted(paths)
 for row in manifest:
  data=files['web/'+row['name']]
  assert len(data)==row['bytes']and lib.sha(data)==row['sha256']
 boot=files['play.mjs'].decode()
 assert profile in boot and web in boot and 'node play.mjs --high' in files['Play-High.cmd'].decode()
 assert inventory['play.mjs']==lock['launcher']==cold['launcher']
 assert inventory['Play-High.cmd']==lock['cmd']and inventory['desktop-save.mjs']==lock['port']
 assert inventory['web/liora.glb']=='cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'
 idx=files['web/'+lock['index']].decode()
 for item in ['换乘银岭客车','返回松岭南站','沿站台走向外坡','向东下坡，勿穿轨','向东北接上东坡','windstars.base.journal.']:
  assert item in idx
 assert digest(old/'package.json')=='de514b68f8979c4a0c0d53c7545dfa4227254e63e9f65f60048a15424b270289'
 oldReceipt=read(old/'package.json')
 oldName=oldReceipt['player']['name'][:-4];oldSHA=oldReceipt['player']['sha256']
 assert original.name==oldName+'.zip'and digest(original)==oldSHA=='9f78efdfd1883367e07d41b8003871ede28438dc034e4817d6bee4854d60ec1f'
 assert oldReceipt['profile']!=profile and oldReceipt['profile']not in boot
 fixed=lib.directory(art)
 assert len(fixed)==70 and sum(map(len,fixed.values()))==22782773
 with zipfile.ZipFile(original)as prior:
  assert prior.testzip()is None and len(prior.infolist())==123
  assert all(oldName+'/'+k in prior.namelist()and prior.read(oldName+'/'+k)==files[k]for k in ['Play-High.cmd','desktop-save.mjs','web/'+lock['css']])
  assert all(prior.read(oldName+'/web/'+k)==files['web/'+k]==v for k,v in fixed.items())
  assert all(prior.read(oldName+'/'+k)==v for k,v in files.items()if k.startswith('runtime/'))
 doc=(here/'START.zh-CN.txt').read_text('utf-8-sig')
 for k in [label,profile,web,'Play-High.cmd','14 段','58.435','1.44','按住「后退」','先关游戏窗口','直接结束进程','模拟秒','两段','导入存档','导出存档','恢复并重启','上次备份','硬件帧率','Android','无','完整地图','生命规则','双击','120 米','Desktop-DryBank-P1']:
  assert k in doc,k
 assert all(v not in doc for v in ['libfile_',oldReceipt['profile'],oldReceipt['web']])
 player={**files,'README.zh-CN.txt':b'\xef\xbb\xbf'+doc.replace('\n','\r\n').encode()}
 player['SHA256SUMS']=lib.sums(player)
 assert len(player)==123 and len(player['SHA256SUMS'].splitlines())==122
 lib.verified(player)
 z=dst/(label+'.zip')
 if mode=='create':
  assert not any(dst.iterdir())and shutil.disk_usage(dst).free>65*1024*1024
  receipt=lib.writezip(dst,label,player)
 else:
  receipt=read(here/'package.json')['zip']
  origin=dst.parent/'archives'/(label+'.zip')
  assert not z.is_symlink()and not origin.is_symlink()and not z.samefile(origin)
  assert z.read_bytes()==origin.read_bytes()
  for key in ['user.library-file-id','user.library-file-version']:
   assert os.getxattr(z,key)==os.getxattr(origin,key)and os.getxattr(z,key)
  assert os.getxattr(z,'user.library-file-version')==b'0'
 assert z.name==receipt['name']and digest(z)==receipt['sha256']and z.stat().st_size==receipt['bytes']
 assert receipt['members']==123 and receipt['manifestSHA']==lib.sha(player['SHA256SUMS'])
 work.mkdir()
 extracted=lib.unpack(z,work,label,123)
 assert lib.directory(extracted)==player
 assert all(not (runtime/k).samefile(extracted/k)for k in files)
 subprocess.run(['sha256sum','--check','--quiet','--strict','SHA256SUMS'],check=True,cwd=extracted)
 verify=subprocess.check_output(['node','play.mjs','--verify'],cwd=extracted,env=dict(PATH=os.environ['PATH'],HOME=str(work),LANG='C.UTF-8'),text=True).strip()
 assert verify=='OK 101 '+web and lib.directory(extracted)==player
 assert digest(original)==oldSHA and lib.hashes(lib.directory(runtime))==inventory
 out=dict(zip=receipt,source=source,web=web,profile=profile,verify=verify,launchSHA=lock['launcher'],cmdSHA=lock['cmd'],savePortSHA=lock['port'],runtimeCount=121,launchBytes=sum(map(len,files.values())),playerCount=len(player),expandedBytes=sum(map(len,player.values())),webCount=len(paths),webBytes=sum(len(files[k])for k in paths),runtimeModules=17,artCount=len(fixed),artBytes=sum(map(len,fixed.values())),artUnchanged=True,oldZipSHA=oldSHA,buildChecks=seals,priors=proofs,packHelper=digest(helper),node=subprocess.check_output(['node','--version'],text=True).strip(),integrated=True,noOverlay=True,noProfileIncluded=True,extraBrowserRuns=0,testHostIncluded=False,APK=False)
 if mode=='create':
  with (here/'PLAYER-SHA256SUMS').open('xb')as f:f.write(player['SHA256SUMS'])
 else:
  assert out==read(here/'package.json')and player['SHA256SUMS']==(here/'PLAYER-SHA256SUMS').read_bytes()
  out=dict(zip=receipt,source=source,web=web,independentFile=True,libraryVersion=0,libraryIdentityEqual=True,byteIdentical=True,fullExtraction=True,allFilesVerified=True,manifestLines=122,verify=verify,priorIntact=True)
 print(json.dumps(out,ensure_ascii=False,indent=1))
if __name__=='__main__':package(sys.argv[1],*[Path(k).resolve()for k in sys.argv[2:]])
