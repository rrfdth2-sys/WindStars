// Private throwaway runtime for Playwright only. No archive or install.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync,linkSync,readdirSync,lstatSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
process.umask(0o077);
const [base,build,out]=process.argv.slice(2).map(x=>resolve(x));
const hash=b=>createHash('sha256').update(b).digest('hex');
const old=read(join(base,'play.mjs'),'utf8');
assert.equal(hash(old),'cc910f7a4ddcfb309dc9e33370ec793102057cbf6a648fa16e1fba5c45c0c090');
const before=await import(pathToFileURL(join(base,'play.mjs')));before.validate();
const v=JSON.parse(read(join(build,'verification.json')));
assert(v.on85&&v.on83&&!v.on72&&v.on67&&v.flags===36&&v.sameFixed===70&&v.sourceCount===850&&v.mode==='on');
assert.equal(v.strictSHA,'f756510e662f79334c4574245ee3b8e339555c117328c50d3c8499848f257a2f');
assert.equal(v.patch,'e68809593b3605faccb21384f4b31e066444aadf44c9afdf3a2a4012abacb8fa');
const id='WindStars-R8-85',root=join(out,id);
mkdirSync(out);mkdirSync(root);
function share(from,to){
 for(const k of readdirSync(from,{recursive:true})){
   const f=join(from,k),s=lstatSync(f);
   if(s.isDirectory())continue;
   assert(s.isFile()&&!s.isSymbolicLink());
   const p=join(to,k);mkdirSync(dirname(p),{recursive:true});linkSync(f,p);
 }
}
share(join(build,'web-coach'),join(root,'web'));share(join(base,'runtime'),join(root,'runtime'));
const play=old.replaceAll('R8-83','R8-85').replace(before.expected,v.manifest.sha256);
write(join(root,'play.mjs'),play,{flag:'wx'});
const host=await import(pathToFileURL(join(root,'play.mjs')));
assert.equal(host.entry,before.entry);host.validate();before.validate();
const meta={build:host.expected,launcherSHA:hash(play),source:v.strictSHA,baseLauncher:hash(old),release:'HOLD'};
write(join(out,'package-proof.json'),JSON.stringify(meta),{flag:'wx'});console.log(meta);
