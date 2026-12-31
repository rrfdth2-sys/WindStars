"""Read-only trace of the private release and the precise callbacks used in the isolated CPU run."""
import json,hashlib,io,sys,zipfile,re
from pathlib import Path
from native import pin,player,canonical,startup,home,source,web,h,sha,read,enc,expected
assert __debug__
def inspect(archive):
 assert h(archive)==expected==pin['sha256']
 z=zipfile.ZipFile(archive)
 assert len(z.namelist())==len(set(z.namelist()))==pin['files']
 get=lambda k:z.read(pin['filename'][:-4]+'/'+k)
 assert sha(get('Recovery/inventory.json'))==pin['archiveManifest']
 inventory=json.loads(get('Recovery/inventory.json'))
 players={k:get(k)for k in inventory['player']}
 assert len(players)==120 and all(sha(v)==inventory['player'][k]for k,v in players.items())
 def fingerprint(entries):
  return sha(json.dumps([dict(name=k,bytes=len(v),sha256=sha(v))for k,v in sorted(entries.items())],ensure_ascii=False,separators=(',',':')).encode())
 app={k[4:]:v for k,v in players.items()if k.startswith('web/')}
 public={k:v for k,v in app.items()if not k.startswith('assets/')and k!='index.html'}
 assert len(app)==101 and fingerprint(app)==web and len(public)==70
 assert fingerprint(public)=='b2997732e85a4262860b20f54244222073d1f97d52fcbb3eb4178c9ba604e091'
 kit=zipfile.ZipFile(io.BytesIO(get('Recovery/DryBank-Inputs.zip')))
 src={k[16:]:kit.read(k)for k in kit.namelist()if k.startswith('candidate/coach/')}
 assert len(src)==876 and sha(b''.join(k.encode()+b'\0'+v+b'\0'for k,v in sorted(src.items())))==source
 getS=lambda k:src['src/'+k+'.ts'].decode()
 main=getS('main');world=getS('world/world');stairs=getS('world/timber');strata=getS('world/strata')
 controls=kit.read('template/bindings.ts').decode()
 host=kit.read('template/host.mjs').decode()
 inventoryFlags=json.loads(kit.read('candidate/flags.json'))
 flags=json.loads(next(l.split('=',1)[1].rstrip(';') for l in host.splitlines()if l.startswith('const flags=')))
 production=json.loads(kit.read('expected/production.json'))
 assert production['source']==source and production['manifest']==web and production['typecheck'] and production['pins']==102
 assert len(inventoryFlags)==40 and production['effective']==len(flags)==57 and flags['VITE_WS_M02_YARD_SAFE_RELOAD']=='1'
 assert all(flags[k]==inventoryFlags[k] for k in flags.keys()&inventoryFlags.keys())
 assert 'windstars.base.hearth' in strata and '{ x: 61, y: 6.5, z: 107 }' in strata
 assert '["hearth", "听风楼", "L0", 61, 6.5, 114]' in world
 assert 'STOREY = 3.6' in stairs and 'i < 18' in stairs
 assert 'questId: homeId + ".beacon"' in world and 'data.letter &&' in world
 assert 'Math.abs(y - STOREY) < 1.2' in world and 'Math.hypot(x + 2.4, z + 2.96) < 2.35' in world
 gate=world[world.index('  private collect('):world.index('  interact(p:')]
 sequence=['record(this.save.quests, place.point.region.questId)','record(this.save.items, place.point.region.questId + ".reward")','place.gem.visible = false;','this.persist();','chime();','this.announce(message);']
 positions=[gate.index(v) for v in sequence]
 assert sorted(positions)==positions
 assert 'if ('+sequence[0]+') {' in gate and '}\n    this.announce(message);' in gate
 assert 'gem.visible = !save.quests.includes(region.questId);' in world
 assert 'prompt: place.gem.visible ? "收取旅人的信" : "重读旅人的信"' in world
 assert 'action: () => this.collect(place, data.letter)' in world
 assert 'if (array.includes(id)) return false;' in getS('core/save')
 assert 'quests: list(value.quests),' in getS('core/save') and 'items: list(value.items),' in getS('core/save')
 assert 'this.store.setItem(SLOT, raw);' in getS('core/save')
 assert 'const use = world.interact(game.p);' in main and 'const use=world.interact(game.p);' in host and 'use.action();return true;' in host
 assert 'if (this.localUse?.()) return;' in getS('game')
 assert 'if (code === "F") {\n      this.interact();' in getS('game')
 hints=['推开木门','右侧木梯通往阁楼','收取旅人的信','重读旅人的信','穿过银月林的石门，沿铜轨而下。湖底石幕下有一条通往星泉的水道。']
 chunks=[k for k,v in app.items()if k.endswith('.js') and all(t.encode()in v for t in hints)]
 assert len(chunks)==1
 def part(start,stop):
  a=main.index(start);b=main.index(stop,a)
  return main[a:b]
 copies={
  'padButtons':part('  for (let code of ["E",','  onkeydown ='),
  'stick':part('  let stick = el("stick");','  for (const code of ["jump"'),
  'markers':part('      for (const marker of [...world.markers]','      if (stations.some'),
  'saveFlagResolved':part('  function save() {','  const points: (number[]').replace('import.meta.env.VITE_WS_M02_YARD_SAFE_RELOAD','"1"'),
  'jumpWithTourHook':part('  function jump(spot:','  function travel(point:').replace('    wayfinding.select();stopTracking();','    wayfinding.select();stopTracking();\n    m04tour.clear();')
 }
 assert "after('    wayfinding.select();stopTracking();','    m04tour.clear();');" in src['tools/m04-69.mjs'].decode()
 for name,v in copies.items():assert v in controls,name
 restore=part('  if (book.data.position) {','  if (trialStart && !book.data.position) {')
 confirm=next(x for x in main.splitlines()if 'copy?.confirm(packs.writable,' in x)
 canonicalHost=canonical(player(host,dict(disk='disk',flora='flora',web='web')))
 fileNames=['main','world/world','world/strata','world/timber','game','core/save','core/u01-v2-copy','core/m02-save-scope','perf-travel']
 lines={}
 for file,needle in [('main','const use = world.interact(game.p);'),('game','if (this.localUse?.()) return;'),('world/world','gem.visible = !save.quests'),('world/world','private collect('),('world/world','prompt: place.gem.visible'),('core/save','if (array.includes(id))'),('core/save','this.store.setItem(SLOT, raw);'),('main','const pos = world.restore(book.data.position);')]:
  t=getS(file)
  lines.setdefault(file,[]).append(t[:t.index(needle)].count('\n')+1)
 # This is a bounded static scan for direct property access and common Chinese UI labels.
 runtime={k:v.decode() for k,v in src.items() if k.startswith('src/') and k.endswith('.ts')}
 assert len(runtime)==290
 def find(regex):
  return {k:ls for k,code in sorted(runtime.items()) if (ls:=[i for i,line in enumerate(code.splitlines(),1)if re.search(regex,line)])}
 occurrence=find(r'\.(?:items|quests)\b|\[[\x27\x22](?:items|quests)[\x27\x22]\]')
 references=find(r'\b(?:save|book\.data|this\.save|this\.data|value)\.(?:items|quests)\b')
 titles=find(r'背包|行囊|物品栏|任务栏|道具栏')
 assert references=={'src/core/save.ts':[161,162,245],'src/world/world.ts':[186,401,402]} and not titles
 visibleScope=dict(files=len(runtime),itemsAndQuestsMemberAccess=occurrence,directSaveFields=references,
      commonInventoryLabels=titles,limits='Literal member access and label scan only. Does not rule out dynamic access, generated code or other content.')
 return dict(scopeScan=visibleScope,archive=expected,source=source,web=web,publicManifest=fingerprint(public),entries=len(app),players=len(players),public=len(public),sourceFiles=len(src),
  template=sha(host.encode()),canonicalHost=canonicalHost,bindings=sha(controls.encode()),restore=sha(restore.encode()),confirm=sha(confirm.encode()),
  flags=len(flags),inventoryFlags=len(inventoryFlags),pins=production['pins'],launcher=sha(players['play.mjs']),jsChunk=chunks[0],gameplayChunkDigest=sha(app[chunks[0]]),
  marker='windstars.base.strata.hearth',building='windstars.base.hearth',quest='windstars.base.hearth.beacon',item='windstars.base.hearth.beacon.reward',
  desk=[58.6,10.1,104.04],radiusXZ=2.35,verticalTolerance=1.2,stairSteps=18,letter=hints[-1],
  lines=lines,sourceDigests={k:sha(getS(k).encode())for k in fileNames},bindingsChecked={k:sha(v.encode())for k,v in copies.items()},
  scope='Sealed release and callback identity only. Does not claim browser execution or a usable inventory screen.')
if __name__=='__main__':
 assert len(sys.argv)==2
 sys.stdout.buffer.write(enc(inspect(Path(sys.argv[1]))))
