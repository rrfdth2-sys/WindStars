// Generate test adapters only. Never read or apply a previous game patch.
import {readFileSync as read,writeFileSync as write,copyFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
process.umask(0o077);
const [archive,to]=process.argv.slice(2).map(x=>resolve(x)),here=dirname(fileURLToPath(import.meta.url));
const digest=v=>createHash('sha256').update(v).digest('hex');
const hashes={build:'de3c67cdab31ec21867ec6a1ac29a3390cc3a7938b2108434bd9352143b9ee80',stage:'73db2cfbb0bac59338369f4ece934eae64aa4e95432a6df4167b37e8a761d4f3',web:'9e4d73369091d8fdad51d152cafc572be436523bb420906041a4d1a5946c318e',short:'11c1b661f4a5664f8de7a02e78743834e8e3613eb7a7652cf17aa34dfe62134e'};
const paths=['src/cartography/m02-coach-service.local.ts','src/cartography/m02-transfer-desk.ts','src/cartography/m02-transfer-travel.ts','src/world/p0-dock55.ts'];
const patch=read(join(here,'empty-on-69.patch')),source='a48817d642e0a1992dfaadc36877c35ab1d5ecc86c179ddbe04b6b251c1d77a6';
assert.equal(digest(patch),'58946e9d9ef69d8bfcf300282fee3b1226867bcab29d83f22e7bdf983ee1725d');
mkdirSync(to);
write(join(to,'empty-on-69.patch'),patch,{flag:'wx'});
for(const [name,h] of Object.entries(hashes)){
 const data=read(join(archive,name+'.mjs'),'utf8');assert.equal(digest(data),h);
 const adapted=data.replaceAll('a286cd7c7817aaa39425ba5ac8a6ff6c1a58e2c11eb5ee54dd2e3187a69f9f8d',source)
  .replaceAll('fb6c9e1dd4db6d0b587b8cf86257dba850dc3c5ab68e2cf5d10941de67aced4a',digest(patch))
  .replace('patch.length,5409','patch.length,'+patch.length)
  .replace('["src/cartography/m02-transfer-native-fixture.ts"]',JSON.stringify(paths))
  .replace('occupancy-on-69.patch','empty-on-69.patch').replace('OCCUPY_76','EMPTY_77')
  .replace(",'P0-75',",",'P0-75','P0-76',").replaceAll('on76','on77').replaceAll('R8-76','R8-77')
  .replaceAll('run76','run77').replaceAll('76-empty-stock','77-empty-motion').replaceAll("const v='76'","const v='77'")
  .replace('a.frames.length>=32','a.frames.length>=22');
 write(join(to,name+'.mjs'),adapted,{flag:'wx'});
}
