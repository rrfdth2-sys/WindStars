// Non-timing diagnostic only, replay to tick 395, count the methods behind the two deltas.
import {readFileSync as read, writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import assert from 'node:assert/strict';
let s=read(new URL('station.mjs',import.meta.url),'utf8');
assert.equal(createHash('sha256').update(s).digest('hex'),'3dcc726a224b0bc6cfd6e263e2c9b96ac1959432a21650431ad6cd3a7ccf1eea');
const extra=`
assert.equal(mode,'station');
block("        stepUntil('empty call'", "      }\\n    }\\n  }\\n  report.state67=", "        tick(370,6);assert(report.ticks===395&&q().phase==='calling');\\n");
edit("      name: 'pinned-r8-world',",\`      name: 'pinned-r8-world',
      transform(source,id){
       if(!id.endsWith('/cartography/m02-transfer-native-fixture.ts'))return;
       const tag='    const l=ray(p.clone().addScaledVector(I.f,-.014))';
       assert.equal(source.split(tag).length,2);
       return source.replace(tag,'    globalThis.trace78?.();'+tag);
      },\`);
edit(' const w=phys.world,p=w.physicsPipeline,q=w.queryPipeline;',\` const w=phys.world,p=w.physicsPipeline,q=w.queryPipeline;
 const counts=report.trace78={};
 const add78=name=>{
    const tick=report.ticks+1;if(tick<389||tick>392)return;
    const row=counts[tick]??={};row[name]=(row[name]??0)+1;
 };
 globalThis.trace78=()=>add78('secondPass');\`);
edit("     if(k==='query')readDepth++;","     if(k==='query'){readDepth++;add78(name)}");
`;
assert.equal(s.split('mkdirSync(out);').length,2);
write(join(process.argv[2],'trace.mjs'),s.replace('mkdirSync(out);',()=>extra+'mkdirSync(out);'),{flag:'wx'});
