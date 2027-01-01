"""Offline audit of the two published receipts. ZIP arguments are optional and read only."""
from packlib import *
import argparse

here = Path(__file__).resolve().parent
cli = argparse.ArgumentParser(description=__doc__)
cli.add_argument('--upstream',type=Path,default=here.parent/'p0-877-journal-straight-20270101')
cli.add_argument('--player',type=Path)
cli.add_argument('--delta',type=Path)
args = cli.parse_args()
parent = args.upstream

def receipt(name):
    return load(here/(name+'.json'))

def evidence(name):
    return load(parent/(name+'.json'))

def gitblob(data):
    return hashlib.sha1(('blob '+str(len(data))+'\0').encode()+data).hexdigest()

def inspect_zip(path, record, label):
    assert h(path)==record['sha256'] and path.stat().st_size==record['bytes']
    with zipfile.ZipFile(path) as z:
        assert z.testzip() is None and len(z.namelist())==record['members']
        records={}
        for i in z.infolist():
            assert i.filename.startswith(label+'/') and stat.S_ISREG(i.external_attr>>16)
            key=i.filename[len(label)+1:]
            checkkey(key)
            assert key.casefold() not in {k.casefold() for k in records}
            records[key]=z.read(i)
        verified(records)
        assert sha(records['SHA256SUMS'])==record['manifestSHA']
        return records

assert h(parent/'SHA256SUMS')=='c37c3852f3c010f9aa71534d7d93388c0d214b37efe9de399b00e8d8221229d9'
for line in (parent/'SHA256SUMS').read_text().splitlines():
    digest,name=line.split('  ',1)
    assert Path(name).name==name and h(parent/name)==digest
origin=receipt('upstream')
assert len(origin)==14 and len({z['path'] for z in origin})==14
for z in origin[:-1]:
    assert z['commit']=='ef6683603b2cbdb4735676b3c1ef326716221b5d'
    assert gitblob((parent/Path(z['path']).name).read_bytes())==z['blob']
assert origin[-1]['commit']=='970cda691c8b9da40b3083dcbe68bb059f069c36'
pack,received,t,repro,cross=[receipt(n) for n in ('package','readback','transfer','reproduction','compare')]
source,build,wiring,launcher,index,manifest,web=[evidence(n) for n in ('source','build','wiring','launcher','files','manifest','web')]
assert pack['source']==repro['source']==cross['source']==source['source']==build['source']==wiring['newSource']==launcher['source']==SOURCE
assert pack['web']==repro['web']==cross['web']==launcher['web']==build['manifest']==web['web']==WEB
assert sha(json.dumps(manifest,separators=(',',':'),ensure_ascii=False).encode())==WEB
assert received['verify']==repro['verify']=='OK 101 '+WEB
assert h(parent/'files.json')==pack['files']==repro['files']==wiring['launcherTable']==INDEX
assert pack['profile']==launcher['profile']==received['profile']==PROFILE and not launcher['memoryOverlay']
assert index['play.mjs']==launcher['launcher'] and index['desktop-save.mjs']==launcher['port'] and index['Play-High.cmd']==launcher['cmd']
assert {v['name']:v['sha256'] for v in manifest}=={k[4:]:v for k,v in index.items() if k.startswith('web/')}
assert len(manifest)==101 and sum(v['bytes'] for v in manifest)==pack['webBytes']==28329216
assert len(index)==121 and sum(k.startswith('runtime/') for k in index)==17
assert len(wiring['menus'])==5 and wiring['retainedAssets']==build['identicalAssets']==70
assert build['flagsAdded']==[] and build['typecheck'] and build['pins']==103 and build['sourceFiles']==877
assert source['duplicateRefused'] and source['journalRuntimeCrossChecked'] and source['unchangedAgainstJournal']==875
assert repro['allThreeStages'] and repro['sourceRollback'] and repro['zipReproducible'] and repro['offline']
assert repro['dependencies']==cross['lockedDependencies']['files']==3234
assert repro['assets']==cross['unchangedOriginalResources']['files']==70
assert repro['allPlayerFiles']==cross['verifiedAllPlayerFiles']['files']==123
assert repro['runtime']==cross['directRuntimeVsRebuild']==121
assert not any(cross[k] for k in ('physicalDevice','browserOpened','gameProfileOpened','APK'))
assert not repro['gameOpened'] and not received['gameOpened']
assert pack['priorKept']==received['priorKept']==cross['oldPlayerSHA']
assert pack['recoveryBase']==received['groundRecoveryKept']==cross['oldRecoverySHA']==TERRAIN_SHA
assert cross['unmodifiedOldInputs'] and cross['verifyCount']==3
assert web['trustedEvents']==23 and web['receipt']['high'] and web['receipt']['trusted']
assert web['parked']['coach']['same'] and web['parked']['coach']['speed']==0
assert web['receipt']['parked']<web['receipt']['deployed']<web['receipt']['retracted']
for stage,identity,count in [('terrain',repro['terrain'],876),('journal',repro['journal'],877),('merged',SOURCE,877)]:
    b=cross['builds'][stage]
    assert b['source']['tree']==identity and b['source']['files']==count
    assert b['compilerTree']['files']==31 and b['runnerTree']['files']==120
    assert set(b['buildProofVariableFields'])<={'elapsedS','maxBuildChildKiB'}
    assert all(b[k]['differentInodes'] for k in ('source','compilerTree','runnerTree'))
for name in ('source.json','files.json','build.json','launcher.json','production/manifest.json'):
    assert h(parent/Path(name).name)==cross['builds']['merged']['metadata'][name]
assert len(t['revisions'])==2
for i,(label,scope) in enumerate([(GAME,'player'),(DELTA,'developerDelta')]):
    item=pack[scope]
    transfer=t['revisions'][i]
    assert transfer['name']==item['name']==label+'.zip'
    assert transfer['writeStatus']=='succeeded' and transfer['version']==received[scope]['version']==0
    assert transfer['expectedSHA256']==item['sha256']==cross['savedArchiveRechecks'][i]
    assert all(received[scope][k]==v for k,v in item.items())
    assert all(transfer[k] for k in ('independentPathReceived','transferIDsMatch','transferVersionMatches','bytesMatch'))
    assert all(received[scope][k] for k in ('separateInode','byteMatch','bothIdentities','allMembers'))
assert repro['rebuiltZipSHA']==pack['player']['sha256'] and repro['rebuiltZipBytes']==pack['player']['bytes']
assert repro['manifest']==pack['player']['manifestSHA']
playerHashes={**index,'README.zh-CN.txt':h(here/'START.zh-CN.txt')}
playerSums=''.join(v+'  '+k+'\n' for k,v in sorted(playerHashes.items())).encode()
assert sha(playerSums)==repro['manifest']
print('OK public records: 877 source, 101 web, 121 runtime, 123 player files')
if args.player:
    game=inspect_zip(args.player,pack['player'],GAME)
    assert game.pop('SHA256SUMS')==playerSums and hashes(game)==playerHashes
    assert PROFILE.encode() in game['play.mjs'] and b'node play.mjs --high' in game['Play-High.cmd']
    assert sum(len(game[k]) for k in index)==pack['launchBytes']==36168082
    print('OK player ZIP and exact runtime identity',h(args.player))
if args.delta:
    kit=inspect_zip(args.delta,pack['developerDelta'],DELTA)
    assert kit['PLAYER-SHA256SUMS']==playerSums and json.loads(kit['player.json'])==pack['player']
    for name in ('journal.patch','straight.patch','build.py','wiring.py','source.json','manifest.json','files.json','wiring.json','build.json','launcher.json'):
        assert kit[name]==(parent/name).read_bytes()
    for name in ('START.zh-CN.txt','DEVELOPER.zh-CN.txt','packlib.py','rebuild.py'):
        assert kit[name]==(here/name).read_bytes()
    assert gitblob(kit['journal-build.py'])==origin[-1]['blob']
    inp=json.loads(kit['inputs.json'])
    assert inp['terrainSHA']==TERRAIN_SHA and inp['files']==INDEX and inp['source']==SOURCE
    assert inp['order']==['journal.patch','straight.patch'] and inp['revert']==inp['order'][::-1]
    assert len(inp['art'])==70 and all(index['web/'+k]==v for k,v in inp['art'].items())
    print('OK private developer delta and all 70 original resources',h(args.delta))
