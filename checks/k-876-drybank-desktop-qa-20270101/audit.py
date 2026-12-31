"""Offline audit of sanitized launch and menu receipts. Optional input is the pinned tiny QA overlay only."""
import hashlib,json,sys,zipfile
from pathlib import Path
if not __debug__:raise RuntimeError('enable assertions')
root=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
i=json.loads((root/'identity.json').read_bytes())
p=json.loads((root/'probe.json').read_bytes())
assert i['readback']==dict(distinctPath=True,sameBytes=True,versionMatched=True,checkedContents=7,noFixture=True)
assert p['result']=='PASS DOM ONLY' and p['survivedClose'] and p['restore'].startswith('NOT RUN')
assert i['art']=='b2997732e85a4262860b20f54244222073d1f97d52fcbb3eb4178c9ba604e091'
assert len(i['sharedModules'])==7 and i['sameMain']=='e703aadceaf4cae5f5b46180b0dfe7c5c79038eeea714f23bbcb111ded304289'
assert i['launch']['Seat']['web']=='029368e6c0c4ef63d3b366165e71f172850523d2460c030b5e493103d23f4917'
assert i['launch']['DryBank']['web']=='574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee'
a,b=p['runs']
for r,who in [(a,'Seat'),(b,'DryBank')]:
 spec=i['launch'][who]
 assert r['side']==who and r['closed'] and spec['standaloneProfile']=='R8-63-K-SaveQA-20270101-'+who
 assert spec['verifyBoth'] and spec['unchangedStockFiles']==120
 assert spec['overlay']['save-qa.mjs']==r['launcher']!=r['adapter'] and r['version']
 assert spec['overlay']['save-port.mjs']==sha((root/'channel.mjs').read_bytes())
 assert not r['unexpectedRequests'] and r['before']==r['after']
 assert [k['role'] for k in r['before']]==['mirror','main']
assert a['before']!=b['before'] and a['before'][0]['size']==24 and b['before'][0]['size']==23
assert a['unrequested']==a['consumed']==a['diagnostic']==a['reuseClick']=='unavailable'
assert a['noClobber'] and '未确认文件保存'in a['collision'] and '请直接点按存档导出' in a['scriptClick']
assert '存档已保存' in a['saved'] and a['exportEvents']==2 and b['exportEvents']==0
assert a['events']==[['SUMMARY',True],['exportSave',False],['exportSave',True],['exportSave',True]]
assert a['http']==['request','other','request','receipt','receipt','request','request','receipt']
assert b['events']==[['SUMMARY',True],['importSave',True],['cancel',True]] and b['http']==[]
d=p['download']
assert d['kind']=='windstars-save' and d['schema']==2 and d['stars']==d['unlocked']==1
assert d['payloadSha256']==a['before'][1]['sha256'] and 0<d['bytes']<=1048576
assert b['preview']=='导入存档 · 1 个观景点 / 1 枚星光。当前进度将先备份。'
assert b['confirmLabel']=='恢复并重启' and b['cancel']=='未变更'
if len(sys.argv)==2:
 payload=Path(sys.argv[1])
 assert payload.stat().st_size==i['delta']['bytes'] and sha(payload.read_bytes())==i['delta']['sha256']
 with zipfile.ZipFile(payload)as z:
  expect={s+'/'+k:v for s,v0 in i['launch'].items()for k,v in v0['overlay'].items()}
  expect['START.zh-CN.txt']=sha(('\ufeff'+(root/'START.zh-CN.txt').read_text().replace('\n','\r\n')).encode())
  expect['SHA256SUMS']=i['delta']['manifest']
  assert len(z.namelist())==len(expect)==8 and not z.testzip()
  assert all(sha(z.read('WindStars-Desktop-Save-QA/'+n))==v for n,v in expect.items())
else:assert len(sys.argv)==1
print('Verified two isolated DOM receipts',d['bytes'],'bytes, SHA-256',d['sha256'])
