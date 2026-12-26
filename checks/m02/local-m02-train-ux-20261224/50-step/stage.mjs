// Private source overlay. Only link immutable, hash-matched 49 inputs. Never patch shared files.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync,linkSync,symlinkSync,existsSync,readdirSync,realpathSync,statSync} from 'node:fs';
import {join,dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
process.umask(0o077);
const [base,old,out]=process.argv.slice(2).map(x=>resolve(x));
assert(out&&!existsSync(out),'stage.mjs ON69 SUBJECT49 NEW_SUBJECT');
const root=join(base,'coach'),h=b=>createHash('sha256').update(b).digest('hex');
const manifest=read(join(base,'source.manifest.json'));
assert.equal(h(manifest),'d774f45de7612caf63c8d24f0504d4f0f597d2fe883bd5d9c9a75b3f1866068b');
const files=JSON.parse(manifest),rel='src/cartography/m02-transfer-native-fixture.ts';
const patch=fileURLToPath(new URL('./50-entry.patch',import.meta.url));
assert.equal(h(read(patch)),'15dbb9b3218ac6e1f7219746253faf88be3fbc0a32005cca4303732557304445');
assert.equal(Object.keys(files).length,849);
for(const [k,d] of Object.entries(files))assert.equal(h(read(join(root,k))),d,k);
assert.equal(statSync(old).dev,statSync(dirname(out)).dev,'keep the small overlay on the same filesystem as 49');
mkdirSync(out);let written=0,linked=0,bytes=0;
for(const [k,d] of Object.entries(files)){
 if(/^(tools|tests|checks)\//.test(k))continue;
 const p=join(out,k),q=join(old,k);
 mkdirSync(dirname(p),{recursive:true});
 if(k!==rel&&/^(src|studio)\//.test(k)&&existsSync(q)&&h(read(q))===d){
   linkSync(q,p);linked++;
 }else{
   const data=read(join(root,k));write(p,data,{flag:'wx'});written++;bytes+=data.length;
 }
}
for(const name of ['tools','tests','checks'])symlinkSync(join(root,name),join(out,name),'dir');
mkdirSync(join(out,'node_modules'));
for(const k of readdirSync(join(old,'node_modules')))if(!k.startsWith('.'))
 symlinkSync(realpathSync(join(old,'node_modules',k)),join(out,'node_modules',k),'dir');
assert.equal(statSync(join(out,rel)).nlink,1);
for(const check of [true,false])execFileSync('git',['apply','--whitespace=error-all',...(check?['--check']:[]),patch],{cwd:out});
assert.equal(h(read(join(out,rel))),'aa7648b68f85be6c4f73900d97a6563f7e3a53c7e2bf969fe81a4c98b4784685');
console.log({written,bytes,linked});
