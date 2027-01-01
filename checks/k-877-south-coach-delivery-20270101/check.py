"""Public read-only audit. Optional --player and --delta verify private ZIPs without extracting or launching them."""
from release import *
import argparse
here=Path(__file__).resolve().parent
proof=here.parent/'k-877-south-coach-walk-20270101'
cmd=argparse.ArgumentParser()
cmd.add_argument('--player',type=Path)
cmd.add_argument('--delta',type=Path)
cmd.add_argument('--proof',type=Path,default=proof,help='prior walk evidence folder, when held separately')
args=cmd.parse_args()
proof=args.proof.resolve()
def verify_set(folder,locked=None):
 m=folder/'SHA256SUMS'
 if locked:assert h(m)==locked
 lines=m.read_text().splitlines()
 assert len(lines)==len(set(lines))
 for line in lines:
  digest,key=line.split('  ',1)
  assert Path(key).name==key and not key.startswith('.')and h(folder/key)==digest,key
 return len(lines)
count=verify_set(here)
assert verify_set(proof,'7afe58d8d1aeb0ee2b2e75c3dcc1fa85a4788e46614d1e734fa8702cec027634')==27
assert h(proof/'build.py')==BUILDER and h(proof/'walk.patch')==WALK and h(here/'packlib.py')==PACK
source=load(proof/'source.json');launch=load(proof/'launcher.json')
assert source['oldSource']==source['reverted']==SOURCE and source['source']==NEW and source['patch']==WALK
assert launch['web']==TARGET and launch['profile']==SELF and not launch['memoryOverlay']
pack,readback,compiled,check,transfer=(load(here/(f+'.json'))for f in ['package','readback','reproduction','compare','transfer'])
assert pack['accepted']==check['parent']==PARENT
for o in [pack,compiled,check]:
 assert o['source']==NEW and o['web']==TARGET
assert compiled['files']==NEW_FILES and compiled['previous']['files']==INDEX
assert compiled['reverseStack']==check['reverseStack']==[NEW,SOURCE,compiled['previous']['journal'],compiled['previous']['terrain']]
assert compiled['previous']['rebuiltZipSHA']==pack['priorKept']==readback['previousSHA']==PREVIEW
assert compiled['previous']['zipReproducible']and compiled['previousInputUntouched']and compiled['emptyDestination']
assert pack['terrain']==TERRAIN_SHA and pack['priorDelta']==OLD_DELTA
assert compiled['previous']['terrain']=='e1974c08bdba785d4a2599d4f8e4ab5016b7f95a7024aced96cec6887e9bc947'
assert compiled['previous']['journal']=='2c70af1782e3f8b29d75767b9ff8cb3a83ae0d2c189b2fd5dc6d90936ab0e38e'
assert pack['art']==readback['art']==compiled['art']==check['assetsEqual']==70
assert pack['runtime']==compiled['runtime']==check['runtimeFiles']==17
assert pack['launchFiles']==readback['launchFiles']==compiled['launch']==check['launchFiles']==121
assert pack['launchBytes']==compiled['launchBytes']==check['launchBytes']==36169508
assert pack['webFiles']==readback['webEntries']==compiled['webItems']==check['webFiles']==101
assert compiled['sourceFiles']==check['candidateSourceIndependent']==check['previousSourceIndependent']==877
assert compiled['dependencies']==3234 and compiled['pins']==103 and compiled['identicalSourceFiles']==875
assert compiled['repeatedApplyRefused'] and compiled['offline'] and check['offline']
assert readback['allFiles']==compiled['allPlayerFiles']==check['separatePlayerFiles']==123
assert readback['verify']==compiled['verify']==check['command']==check['checkedDirectFromReadback']=='OK 101 '+TARGET
assert check['missingSaveBridge']==check['oldPageWithNewLauncher']=='refused'and check['newProfile']!=check['priorProfile']
assert check['newTrackM']==0 and not check['apk']and check['phoneAndHardwareFPS']=='NOT RUN'and not check['activeGameLaunched']
assert check['fullWebJourney']==pack['webFull']=='NOT RUN'
assert compiled['gameOpened']==readback['gameOpened']==False
assert compiled['playerManifest']==pack['player']['manifestSHA']
assert len(transfer['revisions'])==2
for i,(key,name,amount,file)in enumerate([('player',PLAYER,123,args.player),('developerDelta',EXTRA,len(EXT_FILES),args.delta)]):
 rec=pack[key];checkRow=readback[key];sent=transfer['revisions'][i]
 assert all(checkRow[k]==v for k,v in rec.items())
 assert rec['name']==sent['name']==name+'.zip'and rec['members']==amount==check['allArchiveMembersEqual'][name]
 assert checkRow['identityMatched']and checkRow['equalBytes']and checkRow['separateInode']and checkRow['checkedEveryMember']
 assert sent['transferIDsMatch']and sent['bytesMatch']and sent['transferVersionMatches']and sent['independentPathReceived']
 assert checkRow['version']==sent['version']==0 and sent['expectedSHA256']==rec['sha256']and sent['writeStatus']=='succeeded'
 if file is None:continue
 assert h(file)==rec['sha256']and file.stat().st_size==rec['bytes']
 with zipfile.ZipFile(file)as z:
  assert z.testzip()is None and len(z.infolist())==amount
  assert all(k.startswith(name+'/')for k in z.namelist())
  files={k[len(name)+1:]:z.read(k)for k in z.namelist()}
  assert len(files)==len({k.casefold()for k in files})==amount
  for k in files:checkkey(k)
  verified(files)
  assert sha(files['SHA256SUMS'])==rec['manifestSHA']
  if key=='player':
   assert files['README.zh-CN.txt']==(here/'START.zh-CN.txt').read_bytes()
   assert sha(files['Play-High.cmd'])==launch['cmd']and sha(files['desktop-save.mjs'])==launch['port']
   assert sha(files['play.mjs'])==launch['launcher']
   web=[dict(name=k[4:],bytes=len(v),sha256=sha(v))for k,v in sorted(files.items())if k.startswith('web/')]
   assert len(web)==101 and sha(json.dumps(web,ensure_ascii=False,separators=(',',':')).encode())==TARGET
   assert sha(text(hashes({k:v for k,v in files.items()if k not in ('SHA256SUMS','README.zh-CN.txt')})))==NEW_FILES
  else:
   pins=json.loads(files['inputs.json'])
   assert pins['terrain']==TERRAIN_SHA and pins['originalDelta']==OLD_DELTA and pins['originalPlayer']==PREVIEW
   assert set(files)==set(EXT_FILES) and sha(files['files.json'])==NEW_FILES and sha(files['manifest.json'])==NEW_MANIFEST
   for k in ['release.py','restore.py','packlib.py','DEVELOPER.zh-CN.txt','START.zh-CN.txt']:assert files[k]==(here/k).read_bytes()
   for k in ['walk.patch','build.py','source.json','build.json','launcher.json']:assert files[k]==(proof/k).read_bytes()
   assert json.loads(files['player.json'])==pack['player']
   assert sha(files['PLAYER-SHA256SUMS'])==pack['player']['manifestSHA']
 print('archive',name,amount,rec['sha256'])
for program,log in [('audit.py','cpu.json'),('touch-audit.py','touch.json')]:
 assert subprocess.check_output([sys.executable,'-B',proof/program])==(proof/log).read_bytes()
cpu=load(proof/'cpu.json')['candidate'];touch=load(proof/'touch.json')
assert pack['cpuMetres']==cpu['metresXZ']and cpu['strictGround']=='FAIL'and cpu['missing']==[1,2,3,431]
assert touch['onGuideNetXZ']==pack['chromeOnGuide']and touch['toStationNetXZ']==pack['chromeApproach']
assert touch['web']==TARGET and touch['fullWebWalk']=='NOT RUN'
print('verified',count,'release proof files, previous route evidence, offline reconstruction and readback metadata')
