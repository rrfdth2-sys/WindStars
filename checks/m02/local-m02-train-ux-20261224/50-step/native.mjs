// Start from the unchanged private M02-48 drive. The private directory owns all outputs.
import {readFileSync as read,writeFileSync as write,symlinkSync, mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';
process.umask(0o077);
const [old,base,subject,out]=process.argv.slice(2,6).map(p=>resolve(p)),lane=process.argv[6];
assert(['ride','spawn'].includes(lane));
const sha=b=>createHash('sha256').update(b).digest('hex');
function pinned(p,d){const b=read(p);assert.equal(sha(b),d,p);return b.toString()}
const dir=join(old,'path2');
let script=pinned(join(dir,'yard.mjs'),'1eb55834336e621bc181d5dce62794aa216981a98de5a04a57becbadb4f43879');
const host=pinned(join(dir,'host.ts'),'ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef');
const input=join(dir,'input.json');
pinned(input,'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6');
const recipe=JSON.parse(pinned(join(base,'recipe.json'),'ddb196216162d709f2f1c582aaf5440b42f73c7e8ad45ac09856a6d355d5d519'));
const manifest=JSON.parse(pinned(join(base,'source.manifest.json'),'d774f45de7612caf63c8d24f0504d4f0f597d2fe883bd5d9c9a75b3f1866068b'));
const changes={};
for(const [k,v] of Object.entries(manifest)){
 assert.equal(sha(read(join(base,'coach',k))),v,k);
 if(!/^(src|studio)\//.test(k))continue;
 const h=sha(read(join(subject,k)));if(h!==v)changes[k]=h;
}
assert.deepEqual(Object.keys(changes),['src/cartography/m02-transfer-native-fixture.ts']);
function sub(a,b){assert.equal(script.split(a).length,2,a);script=script.replace(a,()=>b)}
sub('67caf48aa6a07f92c6d3628ac1b773169acc1e5e340050d7a00a187f29ef151a','809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a');
sub('source:"02212c45830a701d04b14f91fe687ff3c17fef7a50afb5f34ec97ecef1093c29",','source:'+JSON.stringify(recipe.result.sha256)+',changes:'+JSON.stringify(changes)+',');
sub('R8 P0-55 + M02-48','R8-69 + M02-50');
sub('  root,\n  configFile: false,','  root,\n  cacheDir:new URL("./cache/",import.meta.url).pathname,\n  configFile: false,');
const active=Object.fromEntries(Object.entries(recipe.flags).filter(([k])=>k.startsWith('VITE_WS_')).map(([k,v])=>[k.slice(8),v]));
sub('const flags = {','const flags = {\n  ...'+JSON.stringify(active)+',');
if(lane==='spawn'){
 sub('const lane="ride";','const lane="spawn";');
 sub('assert(initial&&old.length===8);','assert(!initial&&old.length===0);');
}
sub('  observe=()=>{',[
 '  const sample=report.walk={sections:[],window:[],firstFailure:null,assist:0,wall:0,climb:0,air:0,firstFallback:null};',
 '  const board=scene.getObjectByName(site.map.id+".exit.6");assert(board);',
 '  const t={nx:outer.x,nz:outer.z},candidates=[];',
 '  phys.world.forEachCollider(c=>{if(board.position.distanceTo(c.translation())<.00005)candidates.push(c)});',
 '  assert.equal(candidates.length,1);const collider=candidates[0];',
 '  assert(collider.isEnabled()&&!collider.isSensor()&&!collider.parent());',
 '  const edge=(s)=>board.position.clone().add(new V(s*board.scale.x/2,board.scale.y/2,0).applyQuaternion(board.quaternion));',
 '  const A=edge(-1),B=edge(1),dir=B.clone().sub(A),ext=collider.halfExtents();',
 '  const error=board.scale.distanceTo(new V(ext.x,ext.y,ext.z).multiplyScalar(2)),align=Math.abs(board.quaternion.dot(new T.Quaternion().copy(collider.rotation())));',
 '  sample.tread={run:round(dir.dot(outer)),width:round(board.scale.z),drop:round(-dir.y),meshColliderError:round(error),rotationDot:round(align),solids:candidates.length};',
 '  assert(Math.abs(dir.dot(outer)-.365)<.00001&&Math.abs(dir.y+.125)<.00001&&error<.00001&&align>.99999);',
 '  let section=null;',
 '  observe=()=>{',
 '    const a0=canvas.__p0SealedRead();',
 '    if(a0.fallback&&!sample.firstFallback)sample.firstFallback={tick:report.ticks,reason:a0.fallback,active:a0.active};',
 '    if(section){',
 '      const n=report.ticks,dy=game.p.y-last.y,k=phys.controller,step=k.autostepMaxHeight();',
 '      section.ticks++;section.air+=+!phys.grounded;section.climb+=+game.climb;section.wall+=+phys.wall;',
 '      section.maxY=Math.max(section.maxY,Math.abs(round(dy)));section.maxUp=Math.max(section.maxUp,round(game.v.y));',
 '      sample.air+=+!phys.grounded;sample.wall+=+phys.wall;sample.climb+=+game.climb;',
 '      if((game.climb||!phys.grounded)&&!sample.firstFailure)sample.firstFailure={tick:n,label:section.label,climb:game.climb,ground:phys.grounded,vy:round(game.v.y)};',
 '      if(step>.33)sample.assist++;',
 '      if(section.label==="outside-ramp"&&sample.window.length<32){',
 '        const hits=[];for(let j=0;j<k.numComputedCollisions();j++){const h=k.computedCollision(j);if(h?.collider===collider)hits.push([round(h.normal1.y),round(h.witness1.y-last.y),round(h.normal1.x*t.nx+h.normal1.z*t.nz)])}',
 '        const row=[n,round(horizontal(game.p,deck)),round(game.p.y),round(dy),round(game.v.y),+phys.wall,+phys.grounded,+game.climb,round(step),hits];',
 '        sample.window.push(row);if(hits.length||Math.abs(dy)>.1)console.error("tread",JSON.stringify(row));',
 '      }',
 '    }'
].join('\n'));
sub('    const dist=()=>horizontal(to,game.p);','    section={label,ticks:0,air:0,climb:0,wall:0,maxY:0,maxUp:0};sample.sections.push(section);\n    const dist=()=>horizontal(to,game.p);');
sub('    mark(label,{error:round(dist())});','    mark(label,{error:round(dist())});console.error("walk",JSON.stringify(section));section=null;');
sub("        mark('ordinary-reload',{reopened:true,saves,legacy:keysOK()});",[
 "        mark('ordinary-reload',{reopened:true,saves,legacy:keysOK()});",
 "        const jumpY=game.p.y;tapKey('Space');tick(3);assert(game.air&&game.v.y>0);",
 "        stepUntil('jump landing',()=>phys.grounded&&!game.air,180);",
 "        mark('jump-landed',{backToGround:true,riseFromStart:round(game.p.y-jumpY)});"
].join('\n'));
sub('    const mineStart=status().mine;', '    assert(!sample.climb&&sample.assist===0,"unexpected climb or step override");\n    const mineStart=status().mine;');
write(join(out,'yard.mjs'),script,{flag:'wx'});
write(join(out,'host.ts'),host,{flag:'wx'});
symlinkSync(input,join(out,'input.json'));
console.log({lane,changes,test:sha(script+host)});
