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
assert.equal(hash(old),'146eb26a0792e392f69900dc202acbcd9479891db1453f606d20ef9bfc30bdbf');
const before=await import(pathToFileURL(join(base,'play.mjs')));before.validate();
const v=JSON.parse(read(join(build,'verification.json')));
assert(v.on76&&!v.on72&&v.on67&&v.flags===35&&v.sameFixed===70&&v.sourceCount===849&&v.mode==='on');
assert.equal(v.strictSHA,'a286cd7c7817aaa39425ba5ac8a6ff6c1a58e2c11eb5ee54dd2e3187a69f9f8d');
assert.equal(v.patch,'fb6c9e1dd4db6d0b587b8cf86257dba850dc3c5ab68e2cf5d10941de67aced4a');
const id='WindStars-R8-76',root=join(out,id);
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
const play=old.replaceAll('R8-69','R8-76').replace(before.expected,v.manifest.sha256);
write(join(root,'play.mjs'),play,{flag:'wx'});
const host=await import(pathToFileURL(join(root,'play.mjs')));
assert.equal(host.entry,before.entry);host.validate();before.validate();
const meta={build:host.expected,launcherSHA:hash(play),source:v.strictSHA,baseLauncher:hash(old),release:'HOLD'};
write(join(out,'package-proof.json'),JSON.stringify(meta),{flag:'wx'});console.log(meta);
