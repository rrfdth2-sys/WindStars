"""Verify the release smoke from redacted records. No network or Profile required."""
import json,hashlib,sys,gzip,math
from pathlib import Path
if not __debug__:raise RuntimeError('assertions required')
here=Path(__file__).resolve().parent
source=Path(sys.argv[1]).resolve()if len(sys.argv)>1 else here
def h(b):return hashlib.sha256(b).hexdigest()
def pin(p):return h(p.read_bytes())
def read(p):return json.loads(p.read_bytes())
def find(rows,label):
 r=[q for q in rows if q['label']==label];assert len(r)==1,label
 return r[0]
p=read(here/'receipt.json');r=read(source/'run.json')
raw=gzip.decompress((here/'release.json.gz').read_bytes())if source==here else (source/'release.json').read_bytes()
x=json.loads(raw)
assert pin(here/'pack.py')==p['script']and pin(here/'launch.py')==r['script']and pin(here/'entry.patch')==r['patch']
assert p['sha256']==r['zip']=='ed2b86095ea021384b1e75c39026a236bfa10046b04ba3f6b9865bde0ef1455b'
assert p['fix']=='e6d14ae996077e52f823250ecfaa22d924ce08e5'and p['mirrorBase']=='e21d77a0cf5d27b505a34e89dc82e006e68f7d94'
assert p['previousTestSHA256']=='7bf9e858a6b20091a1284e0e78c515cc6dd2c33026d04dd28a269544a5d21d96'
assert p['earlierUnchanged']and not p['savedGameIncluded']
assert [p[k]for k in ['sameRunnerFiles','webFiles','originalAssets','runtimeFiles','zipFiles','checksums','guarded']]==[120,101,70,17,128,127,87]
assert p['highCommand']==x['cli']==r['entry']=='node play.mjs --high'
assert x['entry']=='https://appassets.androidplatform.net/index.html'and not x['testArgument']
assert r['manifest']==x['manifest']==p['webSHA256']=='41bd43c07a33c6ba583bd92fac18774ae8a87337bee21f25aa0d3a4fef0cdd16'
assert r['launcher']==x['launcher']==p['launcher']=='80bcf02b9efc87f0c4df355cbf7ce5002bdaf1606642bf27347db712ce0dbacf'
assert r['driver']==x['driver']=='d9f365200c22d0d6adef263fe19111f094c55dfb1b7227f27cef083ef5ed9bd0'
if source!=here:assert pin(source/'driver.mjs')==x['driver']
assert r['status']=='PASS'and r['exit']==0 and r['verifiedAfterExit']and r['archiveEntryIntact']and r['nonblocking']
assert not (r['windows']or r['android'])and r['softwareGraphics']and r['notSameBuildEndToEnd']and h(raw)==r['evidence']
assert x['fresh'] and x['nav']==[True,True]and x['pages']==1 and x['status']=='CLOSED'and x['contextClosed']and x['pageClosed']and x['durable']
assert not (x['crashes']or x['errors']or x['androidBridgeInjected']or x['storageWritesByDriver'])
assert x['files']==r['afterExit']==x['filesAtClose']and len(x['files'])==2
assert x['map']['open']and x['map']['navigation']=='步行导航'and x['map']['items']>0
assert all(q['trusted']for q in x['keys'])and [(q['type'],q['code'])for q in x['keys']]==[('keydown','KeyM'),('keyup','KeyM'),('keydown','KeyW'),('keyup','KeyW')]
assert x['keys'][2]['step']<x['keys'][3]['step']
clicks=[q for q in x['events']if q['trusted']and q['type']=='click']
assert all(q['device']=='mouse'for q in clicks)
actions=[q['id']for q in clicks if q['id']not in ('settings','content','close')]
assert actions==['wayNavigate','exportSave','importSave','confirm','exportPrevious','passenger','stop']
assert [q['doc']for q in clicks if q['id']in actions]==[1,1,1,1,2,2,2]
assert len([q for q in x['events']if q['type']=='change'and q.get('id')=='saveFile'and q['trusted']])==1
assert len(x['world'])==len(x['boot'])==len(x['menus'])==2
initial,landed=x['world']
assert initial['title']=='风语草原'and int(initial['stars'])==0 and math.hypot(initial['world'][0],initial['world'][2]-115)<.5
assert int(landed['stars'])==3 and landed['volume']==.37 and not landed['shake']and not landed['adaptive']
for i,w in enumerate(x['world']):
 assert w['ground']and not(w['busy']or w['lost']or w['controller']or w['active'])and w['offline']and w['main']and w['ready']=='1'
 assert w['quality']==2 and w['locked']and w['buffers']==[1,1]and w['step']==w['solve']==w['restored']and not w['bypass']and not w['fallback']
 assert x['menus'][i]['open']and x['menus'][i]['hasBackup']==x['menus'][i]['visible']==bool(i)
 assert x['boot'][i]['old']==[True]*9
assert all(q['old']==[None]*9 for q in x['storage'])
assert not x['boot'][0]['current']and not x['boot'][0]['backup']
assert len(x['imports'])==1
for key in ['passenger','stop']:
 gesture=[q for q in x['events']if q.get('id')==key]
 assert [q['type']for q in gesture]==['pointerdown','pointerup','click']
 assert all(q['doc']==2 and q['trusted']and q['device']=='mouse'for q in gesture)
assert find(x['storage'],'menu-station-live')['data']['count'][:3]==[2,3,1]
incoming=x['imports'][0];fresh,backup=x['exports']
assert incoming['file']==r['syntheticInput']=='5352230252e643abde802e809c8e4cf5f7283f45b119d62b5b40932d0ddbe6eb'
assert incoming['action']=='restore'and incoming['unchangedAtPreview']and incoming['delta']<=.25 and incoming['worldDelta']<=.25
assert all(t in incoming['preview'] for t in ('2 个观景点','3 枚星光','当前进度将先备份','恢复并重启'))
assert incoming['offered']==incoming['initial']==x['boot'][1]['current']=='3e82339f18d81fe68e0f8a8e0014c9f8c53f87dd7b9e34091ed30ab72156b375'
assert incoming['previous']==fresh['payloadHash']==backup['payloadHash']==x['boot'][1]['backup']
before=find(x['storage'],'menu-station-before');preview=find(x['storage'],'menu-station-preview')
for k in ['old','current','backup','compat']:assert before[k]==preview[k]
assert before['current']==fresh['payloadHash']and not before['backup']
assert all(q['backup']==fresh['payloadHash']for q in x['storage']if q['doc']==2)
assert backup['file']==fresh['file']and backup['data']==fresh['data']and backup['nameTag']!=fresh['nameTag']
assert [q['target']for q in x['exports']]==['exportSave','exportPrevious']
assert [q['reply']for q in x['responses']]==['ticket','written']*2
assert all(q['status']==204 for q in x['responses'])
assert len(x['requests'])==4 and all(q['same']and q['method']=='GET'and not q['body']for q in x['requests'])
assert len(x['downloads'])==2 and all(q['blob']and q['kind']=='ticket'for q in x['downloads'])
for i,q in enumerate(x['exports']):
 assert 0<q['bytes']<=1048576 and q['artifact']==q['file'] and q['sameOriginBlob']and q['mode']==0o600
 assert q['newFile']and q['unchangedSiblings']==i and dict(name=q['nameTag'],file=q['file'])in r['afterExit']
 assert q['confirmed']=='存档已保存到用户主目录的 Downloads/WindStars 文件夹'
 box=q.get('afterScroll',q['box'])
 assert box['visible']and box['within']and box['role']=='status'
walk=x['walk'];a,b,platform,grant,moving,stopped,held=[find(x['checkpoints'],k)for k in ('meadow','explored','platform','calling','in-motion','stopped','held')]
assert a['ground']and b['ground']and not b['busy']and a['doc']==b['doc']==1
assert a['p']==walk['from']and b['p']==walk['to']and b['n']-a['n']==walk['steps']
distance=math.hypot(a['p'][0]-b['p'][0],a['p'][2]-b['p'][2])
assert distance>2 and abs(distance-walk['horizontal'])<1e-6
assert math.dist([v+u for v,u in zip(fresh['data']['xyz'],[0,18.279682575062147,115])],b['p'])<.25
def available(s,key,title):return any(q['key']==key and q['title']==title and q['enabled']and q['hit']for q in s['buttons'])
assert platform['ground']and not platform['coach']and not platform['busy']and available(platform,'passenger','召唤客车')
assert math.dist(platform['p'],[-61.76425,31.24690,-202.82183])<.25
assert grant['coach']['phase']==moving['coach']['phase']=='calling'and available(moving,'stop','紧急停车')
assert grant['coach']['metres']<moving['coach']['metres']<=stopped['coach']['metres']==held['coach']['metres']
for movingSample in [grant,moving]:
 assert [q['key']for q in movingSample['buttons']if q['hit']and q['enabled']]==['stop']
assert abs(moving['coach']['v'])>0 and held['n']-stopped['n']>=24
for q in [grant,moving,stopped,held]:
 k=q['coach']
 assert q['doc']==2 and q['quality']==2 and k['handles']==grant['coach']['handles']and k['same']and k['receiver']
 assert not(k['door']or k['donor']or k['shaft'])
for q in [stopped,held]:assert q['coach']['phase']=='hold'and q['coach']['hold']=='user-stop'and q['coach']['v']==0
samples=x['frames'];assert len(samples)>10
for z in samples:
 assert z['sealed']and z['buffers']==[1,1]and z['stock']==[5,2]and z['diag']and z['quality']==2
 assert z['n']==z['restore']==z['solve'] and not(z['bypass']or z['fallback']or z['lost']or z['online'])
 k=z['coach']
 if k:assert z['doc']==2 and z['old']is None and k['same']and k['receiver']and not(k['door']or k['donor']or k['shaft'])
 else:assert z['old']
assert x['station']==dict(calling=grant['n'],moving=moving['n'],braked=stopped['n'],stable=held['n'],
 metres=held['coach']['metres'],beforeBrake=abs(moving['coach']['v']),sameHandles=True)
assert all(any(z['coach']and z['coach']['phase']==p for z in samples)for p in ('hold','calling'))
observed=[]
for i in [1,2]:
 rows=[z for z in samples if z['doc']==i]
 ns=[z['n']for z in rows]
 assert ns==sorted(set(ns))
 observed.append(dict(doc=i,first=ns[0],last=ns[-1],samples=len(ns),airborneSamples=sum(not z['ground']for z in rows)))
print(json.dumps(dict(status='PASS extracted Linux Chromium smoke',browser=x['engine'],zip=p['sha256'],manifest=r['manifest'],driver=r['driver'],record=h(raw),
 maps=x['map'],stepsObserved=observed,mouseClicks=len(clicks),naturalWalkXZMetres=distance,naturalSteps=walk['steps'],
 filesAfterExit=len(r['afterExit']),preImportExportAndBackupSHA256=fresh['file'],actualImportedStationFile=incoming['file'],
 menuReload=True,importedSitesStarsQuests=[2,3,1],onlyEmergencyDuringCall=True,emptyOldKeys=9,platformDeltaMetres=incoming['worldDelta'],coach=x['station'],heldSteps=held['n']-stopped['n'],
 fenceSamples=len(samples),priorRoundTripIsSeparate=True,notSameBuildEndToEnd=True,
 notRunHere=['manual Windows CMD','Android','hardware FPS','whole surface and underground journey','lift','dynamic clearance','real user migration']),indent=2,ensure_ascii=False))
