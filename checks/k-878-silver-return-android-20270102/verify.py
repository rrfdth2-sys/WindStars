"""Read the receipts in this directory. Optional path to a fresh 878 source build."""
from pathlib import Path
import sys,hashlib,json
if not __debug__:raise SystemExit('checks required')
root=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def obj(name):return json.loads((root/(name+'.json')).read_bytes())
def compact(v):return json.dumps(v,separators=(',',':'),ensure_ascii=False).encode()
def digest(data):
 h=hashlib.sha256()
 for k,v in sorted(data.items()):h.update(k.encode()+b'\0'+v+b'\0')
 return h.hexdigest()
def files(path):return {p.relative_to(path).as_posix():p.read_bytes()for p in path.rglob('*') if p.is_file()}
def meta(data):return sha(compact([dict(name=k,bytes=len(v),sha256=sha(v))for k,v in sorted(data.items())]))
a,d,s,p,t,w,b,f,v=map(obj,('android','lineage','silver-web','project-files','trace-build','wire','bridge','compiled','verification'))
assert a['source']==v['game']==t['source']==d['source']==b['source']=='5cb5bdcd19431db0ccfe3d9c0e7ce5f7bf16382f828192f9c4afca26a22bb219'
assert a['desktopReference']==d['desktop']==t['raw']==v['desktop']==sha(compact(s))=='781bdc8e9b83e1d8d3b1b0cc7d8eeadac86451729c1a91cbcfea27db0089ac62'
assert a['androidWeb']==v['androidWeb']==t['observed']=='44ad28e8591236b51feea7f468daffc06e2367acaac33d43570771f21bd13b42'
assert len(s)==a['webFiles']==t['files']==v['referenceCount']==101 and a['fixedAssets']==v['artEqualInAllThree']==70
assert a['sourcePins']==105 and a['pinnedModules']==3234 and a['storageChecks']==30 and a['rejectedBeforeRead']==6
assert v['effective']==a['settings']==57 and a['sourceFiles']==878 and v['flags']==40
assert len(p)==107 and len(d['identityChanges'])==8 and len(d['sourceChanges'])==10
for sub,n,identity in [('AndroidProject',107,a['projectTree']),('inputs/coach',878,a['source']),('android-kit',12,d['kit']),('android-kit/reader',2,a['reader'])]:
 x=v['comparisons'][sub]
 assert x['independentInodes'] and x['files']==n and x['tree']==identity
for dir,name,pin in d['steps']:assert sha((root.parent/dir/name).read_bytes())==pin
assert v['appIdSame'] and a['app']==d['applicationId']==v['app'] and not d['namespaceChanged']
assert d['reverseHost'] and d['reverseSource'] and d['duplicateRejected'] and not v['desktopBridge']
assert v['defaultHigh'] and not v['defaultDynamic']and len(v['sameSaveCore'])==9
assert f['input']==b['input']==a['entrySHA']==p['app/src/main/assets/'+a['entry']]
assert f['matchingCases']==len(b['tests'])==28 and len(b['classes'])==16 and f['noticesEqual']
assert not any(b['whenIdle'].values()) and b['separatePorts'] and b['legacyA06ReaderRefused']
assert all(b['invalidHeader'].values())and len(b['invalidHeader'])==6 and b['readerExit']==2
assert 'test-fixture' in b['issues']and b['gameplayIntervals']is None
wire,=w['results'];sample,=f['samples']
assert wire['sha']==sample['sha256']==b['syntheticSample']['sha256'] and wire['bytes']==sample['bytes']==5691
assert wire['javaByteEqual']and wire['replies']==['next','picker','written'] and wire['streamFailuresChecked']==['null','write','flush','close']
assert not any((v['gradle'],v['newInstalled'],v['apk'],a['packageBuilt'],a['gradleRun']))and v['hardware']==b['device']==a['device']=='NOT RUN'
assert (root/'build.log').read_bytes()==(root/'independent.log').read_bytes()
if len(sys.argv)==2:
 folder=Path(sys.argv[1]).resolve()
 for name in ('android.json','lineage.json','project-files.json'):assert (folder/name).read_bytes()==(root/name).read_bytes()
 data=files(folder/'AndroidProject');assert {k:sha(v)for k,v in data.items()}==p
 assert digest(data)==a['projectTree'] and meta(files(folder/'AndroidProject/app/src/main/assets'))==a['androidWeb']
 assert digest(files(folder/'inputs/coach'))==a['source']
 assert digest(files(folder/'android-kit'))==d['kit'] and digest(files(folder/'android-kit/reader'))==a['reader']
 print('Offline source project, game, observer and paired reader verified')
print('Receipts matched. Hardware, Gradle, APK and system picker NOT RUN.')
