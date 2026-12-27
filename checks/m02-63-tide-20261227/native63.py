"""Construct an isolated observer from 62's pinned full native host. No game code edits."""
from build import *
from shutil import copyfile
src,c,d=map(Path,sys.argv[1:4]); lane=sys.argv[4]
assert lane in ['positive','leave','estop','weather']
b=j(c/'result.json')
assert tree(inventory(c/'coach'))==b['source'] and tree(runtime(c))==b['current120']
assert webhash(inventory(c/'runner/web'))==b['web']
d.mkdir()
for k,expect in [('host.ts','ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef'),('input.json','490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6')]:put(d/k,pin(src/k,expect))
s=pin(src/'yard.mjs','34b6f34d7acf69b4a51f159d074a204261f47c9037374cb4a00797c34ad8064b').decode()
def one(a,v):
 global s
 s=swap(s,a,v)
one('a82849a4eb75cba38844d927b3016443fd21ef51ba24597cb2a134079646041b',b['web'])
one('dae404fb46332d5bc6025a53b8fa8ed04de2668ab01f07e32246f91724aa2e0f',b['source'])
one('  await mountM02Landscape();','')
one('  const originStation="tide";','''  await mountM02Landscape();
  const originStation="high";
  const destination=[-94.5,29.068896,-194.057755];
  const datum=[-144,(await mod("land")).ground(-144,-12),-12];
  seedData.position={region:"windstars.base.site.silver",layer:"L0",xyz:destination.map((x,i)=>x-datum[i]),yaw:0};
  report.seedPosition=seedData.position;report.changes=JSON.parse(read(join(root,"../result.json"))).sourceDiff;
  report.scope="M02-63 native game and Rapier, high platform seed, simulated DOM, no browser or device.";
  report.caseName='''+json.dumps(lane)+''';
  const messages=[];let goodWeather=true;''')
one('    dryRail: () => true,','    dryRail: () => goodWeather,')
one('    toast: noop,','    toast: text=>messages.push([report.ticks,text]),')
one('    assert(!rail.calling?.());','    assert.equal(s.active,106);')
one('  before() {}','  before(b) {this.prev??=[];this.prev.push(b)}')
one('assert.equal(report.source,JSON.parse(here(\'identity.json\')).source);','assert.equal(report.source,JSON.parse(read(join(root,"../result.json"))).source);')
one('  const d=canvas.dataset,st=shaft,down=new V(0,-1,0),up=new V(0,1,0);','  const d=canvas.dataset,st=shaft,down=new V(0,-1,0),up=new V(0,1,0);')
s=s[:s.index('  report.trip={originStation')]+Path(__file__).with_name('high.js').read_text()+'\n}\n\n'+s[s.rindex('} catch (e) {'):]
put(d/'yard.mjs',s.encode())
print('driver',lane,sha(s.encode()),b['source'],b['web'],flush=True)

