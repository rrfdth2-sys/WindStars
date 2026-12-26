// Keep the original controls, pace, headroom, station and grounded assertions.
// The inherited ramp event intentionally leaves that final strict gate red.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write,existsSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
let s=read(new URL('walk.mjs',import.meta.url),'utf8');
assert.equal(createHash('sha256').update(s).digest('hex'),'54cc0cc73f07ac6b11a8c71860550b63e7e362dd01cff363daf7d0a3475dcc12');
function sub(a,b){assert.equal(s.split(a).length,2);s=s.replace(a,b)}
sub('m03-jade-link-host.local.mjs','m03-vault-host-on.mjs');
sub('maxCrossM:0','minBoxM:1e3,minSpurM:1e3');
sub('const recorded=[]',`const root=scene.getObjectByName(m.vaultVeinName);
 assert(root?.isLOD);
 root.updateWorldMatrix(true,true);
 const box=new T.Box3().setFromObject(root.levels[0].object,true);
 const bounds=[box.min.toArray(),box.max.toArray()],half=phys.capsule.halfHeight();
 const recorded=[]`);
sub('metres+=delta;',`metres+=delta;
   // The capsule is vertical. Distance between its axis interval and the
   // outcrop's AABB minus the physical radius is a conservative lower bound.
   const c=phys.capsule.translation();
   const dist=Math.hypot(Math.max(0,box.min.x-c.x,c.x-box.max.x),
      Math.max(0,box.min.y-(c.y+half),c.y-half-box.max.y),
      Math.max(0,box.min.z-c.z,c.z-box.max.z))-radius;
   metrics.minBoxM=Math.min(metrics.minBoxM,dist);
   if(x<=-105)metrics.minSpurM=Math.min(metrics.minSpurM,dist);`);
sub('const data={scope:',`const data={candidate:sha(read('src/cartography/m03-vault-vein.local.ts')),bounds,half,scope:`);
sub('Isolated original R20','ON addition to isolated R20');
sub('assert.equal(faults.length,0);',`assert(metrics.minBoxM>0&&metrics.minSpurM>0);
 const off=JSON.parse(read('../private/route-original.json','utf8'));
 assert.equal(data.trace,off.trace);
 for(const key of ['snapshots','start','endCounts','air','stops','regions','roster'])assert.deepEqual(JSON.parse(JSON.stringify(data[key])),off[key]);
 console.log('identical controls, trace, stops, roster, inherited events and snapshots',data.trace);
 assert.equal(faults.length,0);`);
const file=resolve('tests/m03-vault-replay.generated.mjs');
if(existsSync(file))assert.equal(read(file,'utf8'),s);else write(file,s,{flag:'wx'});
if(process.argv[2]!=='--prepare-only')await import(pathToFileURL(file).href);
