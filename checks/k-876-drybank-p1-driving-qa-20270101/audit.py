"""Read only the captured launcher smoke. Keep the earlier storage and motion checks separate."""
from pathlib import Path
import sys,hashlib,json,re
if not __debug__:raise SystemExit('enable assertions')
base=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def read(n):return (base/n).read_bytes()
def get(n):return json.loads(read(n))
if len(sys.argv)>1:
 work=Path(sys.argv[1])
 for n in ['lease.json','smoke.jsonl']:
  b=(work/n).read_bytes()
  assert b.endswith(b'\n')and not re.search(rb'(/(?:workspace|home|Users|tmp)/|libfile_|file://|https?://|-----BEGIN|"payload":|\.save\.2|Profile/|@\w+\.)',b)
  if (base/n).exists():assert read(n)==b
  else:
   with (base/n).open('xb')as f:f.write(b)
stamp=get('lease.json');build=get('build.json');before=get('match.json');offline=get('offline.json')
assert stamp['driver']==sha(read('smoke.mjs'))and stamp['build']==sha(read('build.json'))and stamp['candidate']==build['web']==before['candidate']
assert stamp['attempts']==1 and stamp['exclusive']and stamp['started']and stamp['exit']==0 and stamp['elapsedS']<675
assert get('zip.json')['source']==build['sourceAfter'] and get('zip.json')['effectiveWeb']==build['web']
returned=get('readback.json')
assert returned['sameContents'] and returned['independentCopy'] and returned['privateIdentityVerified']
assert returned['packageBytes']==get('zip.json')['bytes'] and returned['sha256']==get('zip.json')['sha256']
assert returned['effectiveFilesVerified']==101 and returned['untouchedOriginalFiles']==124 and not returned['createdProfile']
assert build['sourceBefore']=='c8a619c21827407fa3c4d51792795da5fc941d608651bffab60b87bb9d20f83b'
assert build['sourceAfter']=='906370fc1e32ea02dfb4cc3952fe2e159cd37da4e4099956779bed46de560c95'
assert build['web']=='61871e5a08240f0b2014306e0e886a54e9c8dc8874f5b91cf5b6464734653d3e'
assert build['p1']==before['p1Web'] and build['stockWeb']==before['stockWeb'] and build['art']==before['artSHA256']
assert build['guarded']['desktop-save.mjs']==before['bridge'] and before['repeatReadIdentical'] and not before['changedOnDisk']
assert len(build['added'])==3 and get('zip.json')['added']==build['added'] and not get('zip.json')['includesOriginalGame']
assert before['unchangedFromP1']==100 and before['unchangedGameJS']==30 and before['art']==70
assert before['matchedTestedFiles']==101 and before['changed']==[build['css']]and before['sameGameEntry']
assert {q['case']for q in offline['rejected'] if q['mode']=='high'}=={'already-applied','truncated-css'}
assert len({q['case']for q in offline['rejected']})==17
assert len(offline['rejected'])==17 and all(q['rejected']and not q['profileCreated']and q['exit']for q in offline['rejected'])
assert offline['rollbackRestored']==124 and offline['allOriginalsUnchanged']
data=read('smoke.jsonl');rows=list(map(json.loads,data.splitlines()))
assert [q['ms']for q in rows]==sorted(q['ms']for q in rows)
def tags(k):return [e for e in rows if e['tag']==k]
def one(k):q,=tags(k);return q
def good(k):return k and k['hit']and k['inView'] and not k['disabled']
def stable(v):
 return v['coarse'] and v['worldReady']=='1'and v['ground']and v['health']=='100%'and not v['unsafe'] and v['solver']==[v['n'],v['n'],0] and v['buffers']==[True,True] and v['guard']==[7784,5,2] and v['size']==[800,400,800,400]and v['hasWebGL'] and v['hasLabelCSS']and v['quality']==2 and not v['adaptive']
def foot(v):return stable(v)and v['phase']=='walk'and v['avatar']=='true'and good(v['stick'])and good(v['attack'])and good(v['gear'])and not any(v['drive'])
boot=one('boot')
assert boot['launcher']==build['added']['driving.mjs']['sha256']and boot['web']==build['web']and boot['fresh']and boot['high']and boot['profile']==build['profile']
a=one('opened');m=one('meadow');closed=one('closed')
assert a['entry']and a['fresh']and a['css'] and a['browser']=='158.0.8127.0'
assert all(q['freshPath']and q['onlyExpected']and not q['exportsMade']for q in (a,closed) if q)
assert closed['closed']and closed['disconnected']and not tags('hold')
assert foot(m)and m['level'].startswith('L0')
touch=tags('touch')
assert all(q['trusted']and q['device']=='touch'and q['kind']!='pointercancel'and q['key']==q['hit']for q in touch)
assert not [e for e in touch if e['key']in ('importSave','exportSave','exportPrevious','saveFile')]
clicks=[e for e in touch if e['kind']=='click']
assert len(set(q['id']for q in clicks))==len(clicks)
actions=['settings','SUMMARY','close','map','L-2','chartIn','chartIn','atlas','ws-land','board','exit']
assert [e['key']for e in clicks]==actions
for i,q in enumerate(touch):
 assert q['kind']==['pointerdown','pointerup','click'][i%3]and q['key']==actions[i//3]
assert len(touch)==3*len(clicks)==33
for e in clicks:
 t=[q for q in touch if q['id']==e['id']]
 assert [q['kind']for q in t]==['pointerdown','pointerup','click']
 assert len({(q['key'],q['x'],q['y'])for q in t})==1
result=dict(rawSha256=sha(data),rows=len(rows),scope='isolated Linux Chromium, shipped openWorld test option with actual QA profile path',durationS=stamp['elapsedS'],
 entry=a,boot=boot,fresh=foot(m),tapKeys=[q['key']for q in clicks],trustedEvents=len(touch),noSaveActionInLog=True,closed=closed,partialEvents=len(touch)-3*len(clicks))
q=one('menu')
assert [k['tag']for k in rows if k['tag'] not in ('touch','tap')]==['boot','opened','meadow','menu','preview','berth','seat','off','complete','closed']
assert stable(q)and q['cart']==m['cart']and q['n']>=m['n']and q['gearOpen']and q['details']and good(q['export'])and good(q['import'])and not q['backup']
assert (q['export']['label'],q['import']['label'])==('导出存档','导入存档')
result['menu']=dict(exportButton=q['export'],importButton=q['import'],backupVisible=False)
assert 'menu'in result and not any(one('menu')[k]['hit'] for k in ('gear','stick','attack'))
result['entryAndSaveControls']='PASS'
assert one('preview')['preview']=='传送至 L-2 · X -90.2 / Z -198.3'
result['preview']=one('preview')
b=one('berth')
assert b['level'].startswith('L-2') and foot(b) and good(b['board']) and b['station']=='m02.tide-ledge.b'
assert b['cart']==m['cart'] and b['cart'][0]=='m02.ridge-tide' and abs(b['cart'][1]-1.8)<.0001 and b['cart'][2]==0
assert b['turn']=='main'and b['board']['label']=='上车'and clicks[8]['key']=='ws-land'
on=one('seat')
assert stable(on) and on['station']==b['station'] and on['cart']==b['cart'] and not on['board'] and on['turn']=='main'
assert on['phase']=='ride' and on['avatar']=='false' and not on['stick']and not on['attack']and good(on['gear'])
assert on['shaft']==[[True,True]]*2 and clicks[9]['key']=='board'
end=one('complete')
assert end['files']==89 and closed['ms']>=end['ms']
assert 'menu'in result and len(touch)==3*len(clicks)and not any(end[k]for k in ('filePicker','download','nav','errors'))
b,on,off=map(one,('berth','seat','off'))
assert m['n']<q['n']<b['n']<on['n']<off['n']and foot(b)and foot(off)and stable(on)and good(b['board'])and good(off['board'])
assert all(q['cart']==m['cart']and q['station']=='m02.tide-ledge.b'and q['turn']=='main' for q in (b,on,off))
assert all(good(t)for t in on['drive'])and [t['label'] for t in on['drive']]==['前进','后退','手动停靠','下车']
assert [t['x']for t in on['drive']]==[288,342,427,512]and all(t['y']==359 and t['h']>=44 for t in on['drive'])
assert on['drive'][2]['w']==112 and on['drive'][2]['h']==44
for btn,ev in [(m['gear'],clicks[0]),(b['board'],clicks[9]),(on['drive'][3],clicks[10])]:
 assert (btn['x'],btn['y'])==(ev['x'],ev['y'])
assert all(not y['gearOpen'] for y in [m,b,on,off])
assert all(x['active']for x in tags('tap'))and len(tags('tap'))==10
assert all((x['x'],x['y'])==(e['x'],e['y']) for x,e in zip(tags('tap'),(e for e in clicks if e['key']!='atlas'),strict=True))
assert (clicks[7]['x'],clicks[7]['y'])==(one('preview')['x'],one('preview')['y'])
assert off['level'].startswith('L-2') and off['board']['label']=='上车' and off['shaft']==[[True,True]]*2
result.update(status='PASS for entry, save buttons and parked control handoff only',sequence=[dict(n=q['n'],phase=q['phase'],cart=q['cart'],ground=q['ground'],position=q['position'])for q in (m,b,on,off)],
   controls=on['drive'],gear=on['gear'],walkRestored=foot(off),canReboard=good(off['board']),end=end)
result['notRun']=['Windows .cmd and headed browser','Android','storage transfer or restart in QA','motion, lift and combined route in QA','hardware FPS','map landing between displayed samples']
result['historicalLanding']='7617ec1 strict grounding FAIL (0.07317 m), f65e95d seven-step sample gap FAIL. Not retested.'
print(json.dumps(result,ensure_ascii=False,indent=1))
