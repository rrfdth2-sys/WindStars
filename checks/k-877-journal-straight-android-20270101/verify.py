"""Cross-check sanitized A06 receipts. Optional argument: independently reconstructed output directory."""
from build import *
if len(sys.argv)>3:raise SystemExit('python3 -B verify.py [new-build-dir [simulated-json-dir]]')
def get(n):return load(HERE/(n+'.json'))
info,delta,old,web,back,pkg,comp=[get(n)for n in ('android','rollback','upstream','trace-build','readback','package','compare')]
assert len(old)==14 and len({r['path'] for r in old})==14
assert SOURCE==info['source']==web['source']==comp['game']==pkg['source']
assert WEB==web['raw']==info['desktopReference']==comp['desktopWeb']
assert info['androidWeb']==web['observed']==back['androidWeb']==pkg['androidWeb']==comp['traceWeb']!=WEB
assert info['androidWeb']=='e18163093d8ee760eafa37cfe89a64433ff81f04ef4cf89e20bf94e839327c0f'
assert info['app']==APP and info['version']==VER and info['recorder']==REC
assert info['art']==ART==comp['originalAssetsDigest'] and web['proof']==info['observer']==OBS
assert comp['sourceInodesIndependent'] and comp['sameFilesAndBytes']==info['sourceFiles']==877
assert comp['frameTransferUnchangedExceptIdentity']and comp['hostUnchangedExceptVersion']
assert comp['driverStyle']==info['css'] and not comp['gameplayOverlayInDesktop']
assert delta['restored'] and delta['duplicateRefused'] and delta['noGuide'] and delta['portUnchanged']
assert delta['patch']==h(HERE/'a04-to-a06.patch')==PATCH and len(delta['changed'])==10 and delta['sourceSteps']==[BASE,LAND,NOTES,SOURCE]
assert pkg['sha256']==back['sha256']=='1324610094427d940231054aca139cc5b3a73173341cb589a763843e9cfd32fc'
assert pkg['bytes']==back['bytes']==31887 and back['members']==pkg['members']==11
assert back['version']==0 and back['versionMatched'] and back['archiveIndependent'] and back['secondBuildFromReceivedFiles'] and back['originalInputsUntouched']
assert back['archiveBody']==pkg['body'] and back['device']==info['device']=='NOT RUN'
g=back['allBytesMatched']
assert all(i['differentInodes']for i in g.values())
assert g['inputs/coach']['tree']==SOURCE and g['android-kit']['tree']==delta['a06']
assert g['AndroidProject']['tree']==info['projectTree']and g['AndroidProject']['manifest']==info['projectManifest']
assert g['AndroidProject']['count']==len(get('project-files'))==107
assert g['inputs/kit/node_modules']['count']==info['pinnedModules']==3234
assert g['inputs/public']['count']==web['fixed']==70 and g['inputs/public']['manifest']==ART
assert g['compilation/build/web']['count']+web['fixed']==web['files']==back['androidFiles']==101
assert info['settings']==web['flags']==57 and info['storageChecks']==30 and info['rejectedBeforeRead']==6
compiled,menu,java,wire,refuse,windows=map(get,('compiled','menu','java','wire','refused','windows'))
assert menu['entry']==info['entrySHA']==compiled['input']
assert len(menu['checks'])==23 and menu['protectedKeys']==48 and menu['priorValueReads']==menu['oldKeyWrites']==menu['desktopOffers']==0
assert menu['androidSaveRequests']==2 and all(k.startswith('windstars.drybank877.trace6.')for k in menu['slots'])
assert menu['preJournalA04']['fixture']and menu['preJournalA04']['notes']==0 and menu['sourceReadOnly']
assert menu['sourceBytes']==782 and menu['sourceFileSHA']==menu['reexportSHA']=='c8babfa6363f5ac2ac3183551a1942b28aa9512bf9e63fe372a0412d3c1c47af'
assert menu['payloadSHA']==menu['restoredPayloadSHA'] and menu['importToExportOrder']==['backup','main','mirror']
assert len(menu['allRestoredFields'])==11 and menu['visitIDs']==['windstars.base.trail.summit','windstars.base.journal.windward']
assert not compiled['deviceEvidence'] and compiled['matchingCases']==len(compiled['testCases'])==28
pr=compiled['probe']
assert pr['allValuesSynthetic']and pr['whenIdle']==0 and pr['perWindow']==2 and not pr['rawUserAgentKept']
assert java['classOnly']and java['classes']==16 and not any((java['apk'],java['gradle'],info['packageBuilt'],info['gradleRun']))
assert len(refuse)==6 and all(refuse.values())and windows['fixtureExcluded']and windows['noDeviceFPS']
assert len(windows['holds'])==18 and len(windows['errors'])==7
assert len(back['readers'])==len(compiled['samples'])==len(wire['results'])==2
for row,sample,r,count in zip(wire['results'],compiled['samples'],back['readers'],(5,1)):
 assert row['javaByteEqual']and row['sha']==sample['sha256']==r['sha256'] and row['bytes']==sample['bytes']
 assert row['replies'][-2:]==['picker','written'] and len(row['commands'])==count+1
 assert row['streamFailuresChecked']==['null','write','flush','close']
 assert r['exit']==2 and r['gameplayIntervals']is None and 'test-fixture'in r['issues']
print('Receipts matched: direct + independent; source, storage, v2 menu, API 35 classes, wire and offline reader. No hardware rates.')
if len(sys.argv)>=2:
 root=Path(sys.argv[1]).resolve()
 host=tree(root/'AndroidProject')
 assert digest(host)==info['projectTree'] and {k:sha(v)for k,v in host.items()}==get('project-files')
 app=host[JAVA+'Game.java'].decode()
 assert 'game.loadUrl(ROOT+"index.html")'in app and 'ROOT="https://appassets.androidplatform.net/"'in app
 assert 'connectExport(view);connectFrame(view);'in app and 'Intent.ACTION_OPEN_DOCUMENT'in app
 assert 'path.equals("/__windstars_installed_build.json")'in app and 'X-WindStars-Save'not in app
 assert '204,'not in app and 'addJavascriptInterface'not in app
 assert 'android.permission.'not in host['app/src/main/AndroidManifest.xml'].decode()
 assets=tree(root/'AndroidProject'/ASSETS)
 assert manifest(assets)==info['androidWeb'] and digest(tree(root/'inputs/coach'))==SOURCE
 js=assets[info['entry']].decode()
 assert sha(js.encode())==info['entrySHA']
 for x in ('prefs:{quality:-1,','u.quality<0?2:Math.min(3,u.quality),c=1','"adaptive"&&u.quality<0?!1:u[V]',
           'Math.min(devicePixelRatio,[.86,1.25,1.8,2.2][h],h===0?1050/Math.max(innerWidth,innerHeight):2)*c',
           'windstars-frame-v1','windstars-export-v1','drawingBufferWidth','drawingBufferHeight',
           'l.status===204','GPU 计时关','support.chromiumMajor','support.targetStart','support.targetEnd'):
  assert x in js,x
 assert 'desktop-save.mjs'not in js and not any(k.endswith(('.cmd','.exe','.mjs','.apk','.aab','.jks'))for k in host)
 assert digest(tree(root/'android-kit/reader'))==info['reader']
 print('Private build matched: static entry, separate ports, high defaults, pixel capture, project files and reader. No device launch.')
if len(sys.argv)==3:
 def unique(pairs):
  assert len(dict(pairs))==len(pairs)
  return dict(pairs)
 for marker in ('names.size()>24','++count>3200','count>0&&count==declared','j.peek()==android.util.JsonToken.END_DOCUMENT'):
  assert marker in app
 for sample in compiled['samples']:
  raw=Path(sys.argv[2])/(sample['kind']+'.json')
  assert h(raw)==sample['sha256']
  value=json.loads(raw.read_text(encoding='utf-8'),object_pairs_hook=unique)
  assert len(value)==19<=24 and 1<=len(value['frames'])==value['stats']['frames']==sample['frames']<=3200
  assert all(isinstance(x,dict)for x in value['frames'])
  print(sample['kind'],len(value),'keys',len(value['frames']),'objects; shape only. Android JsonReader NOT RUN.')
