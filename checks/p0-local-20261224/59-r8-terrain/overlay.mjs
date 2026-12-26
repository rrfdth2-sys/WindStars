// Produce a single reversible patch. Never writes to the original source directory.
import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const read=file=>readFileSync(file,'utf8');
const main=read(join(resolve(process.argv[2]),'src/main.ts'));
assert.equal(createHash('sha256').update(main).digest('hex'),'50b3562e9223358257691873bc781b1cdf47454336d475c750f7d5ac579c55a7','wrong R8-57.1 host');
const anchor='  requestAnimationFrame(animate);\n  if (import.meta.env.DEV)';
assert.equal(main.split(anchor).length,2);
const hook='  if(import.meta.env.VITE_WS_PRIVATE_P0_TERRAIN59==="1") (await import("./world/p0-terrain59")).installTerrain59(renderer,scene,camera);';
const i=main.slice(0,main.indexOf(anchor)).split('\n').length-1;
const lines=main.split('\n');
const out=['diff --git a/src/main.ts b/src/main.ts','--- a/src/main.ts','+++ b/src/main.ts',
 '@@ -'+i+',3 +'+i+',4 @@',' '+lines[i-1],'+'+hook,' '+lines[i],' '+lines[i+1]];
for(const file of ['p0-return59.ts','p0-terrain59.ts']){
 const dest='src/world/'+file,body=read(new URL(file,import.meta.url));
 assert(body.endsWith('\n'));const rows=body.slice(0,-1).split('\n');
 out.push('diff --git a/'+dest+' b/'+dest,'new file mode 100644','--- /dev/null','+++ b/'+dest,
  '@@ -0,0 +1,'+rows.length+' @@',...rows.map(x=>'+'+x));
}
process.stdout.write(out.join('\n')+'\n');
