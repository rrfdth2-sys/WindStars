// Produce the exact strict gate exit code separately. No change to the gate.
import {spawnSync} from 'node:child_process';
import {writeFileSync as write} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const target=fileURLToPath(new URL('strict.mjs',import.meta.url));
const r=spawnSync(process.execPath,[target],{encoding:'utf8'});
assert.equal(r.signal,null);assert.equal(r.status,1);assert(!r.error);
const messages=r.stderr.trim().split('\n');
assert(messages.length===4&&messages.every(s=>s.includes('HOLD')));
const record={scope:'Native station sweep and contact gates. A matching trace does not release the route.',
  command:'node checks/m03-moon-walk/strict.mjs',exit:r.status,messages,owner:'M02',release:'HOLD'};
write(new URL('strict-exit.json',import.meta.url),JSON.stringify(record,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(record));
