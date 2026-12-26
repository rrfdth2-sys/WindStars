// Receipt verifier. Reads a 69/on directory, a private patched subject and a production delta.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,existsSync,writeFileSync as write,mkdirSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
process.umask(0o077);
const [on,subject,pkg,temp]=process.argv.slice(2).map(k=>resolve(k));
assert(temp&&!existsSync(temp),'audit.mjs ON69 SUBJECT BUNDLE50 NEW_TEMP');
const home=dirname(fileURLToPath(import.meta.url)),rel='src/cartography/m02-transfer-native-fixture.ts';
const sha=b=>createHash('sha256').update(b).digest('hex');
const pinned=(p,h)=>{const b=read(p);assert.equal(sha(b),h,p);return b};
const files=JSON.parse(pinned(join(on,'source.manifest.json'),'d774f45de7612caf63c8d24f0504d4f0f597d2fe883bd5d9c9a75b3f1866068b'));
const p69=join(on,'coach'),a=createHash('sha256'),b=createHash('sha256'),changes=[];
for(const k of Object.keys(files).sort()){
 const old=pinned(join(p69,k),files[k]),next=existsSync(join(subject,k))?read(join(subject,k)):old;
 if(!old.equals(next))changes.push(k);
 a.update(k+'\0').update(old).update('\0');b.update(k+'\0').update(next).update('\0');
}
const original=a.digest('hex'),candidate=b.digest('hex');
assert.equal(original,'87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f');
assert.equal(candidate,'ec9cd1212311b901a64de151d3adae6f7c98ff59582d939efcbc5b17d9d75119');
assert.deepEqual(changes,[rel]);
const focus=pinned(join(home,'../49-input/49-focus.patch'),'17d8af58e15cf7badb1bbc7ebd64ca57caddebea5b19f576ae90f8546bf857fd');
const added=focus.toString().split('\n').filter(s=>s.startsWith('+')&&!s.startsWith('+++')).map(s=>s.slice(1));
assert.equal(added.length,12);assert(read(join(subject,'src/cartography/m02-coach-service.local.ts'),'utf8').includes(added.join('\n')));
const patch=join(home,'50-entry.patch'),file=join(temp,rel);
mkdirSync(dirname(file),{recursive:true});
write(file,read(join(p69,rel)),{flag:'wx'});
for(const reverse of [false,true]){
 const cmd=['apply','--whitespace=error-all',...(reverse?['--reverse']:[])];
 execFileSync('git',[...cmd,'--check',patch],{cwd:temp});execFileSync('git',[...cmd,patch],{cwd:temp});
 assert(read(file).equals(read(join(reverse?p69:subject,rel))));
}
const scope=JSON.parse(execFileSync(process.execPath,['tests/u01-v2-scope.mjs'],{cwd:subject}));
assert(scope.status==='PASS'&&scope.cases.length===30);
const req=createRequire(join(subject,'package.json'));
const bundle=req('esbuild').buildSync({entryPoints:[join(subject,'src/core/u01-v2-copy.ts')],bundle:true,write:false,format:'esm',platform:'node',
 define:{'import.meta.env':JSON.stringify({VITE_WS_M02_UNIFIED:'1',VITE_WS_PRIVATE_M02_R8_COACH:'1'})}});
const {prepareV2Copy,copyPrefix}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
assert.equal(copyPrefix,'windstars.u01-g-m02-unified-copy-v2.');
const reads=[],storage={length:0,getItem:k=>{reads.push(k);return null},setItem:()=>assert.fail('premature write')};
const origin='https://appassets.androidplatform.net',reject=['http://127.0.0.1:4747/','http://127.0.0.1:4848/',origin+'/',origin+'/index.html?x=1',origin+'/index.html#x',origin+'/preview.html'];
for(const url of reject)assert.throws(()=>prepareV2Copy(storage,url),/存档保护/);
assert.equal(reads.length,0);assert(prepareV2Copy(storage,origin+'/index.html').book.writable);
const launcher=join(pkg,'play.mjs');
pinned(launcher,'11c6d12218c56e7f099212fec4e8a83f5a68027f91b05cb335af961a727a3f33');
const host=await import(pathToFileURL(launcher));
const next=host.validate(),old=host.inventory(join(on,'web-coach'));
assert.equal(sha(JSON.stringify(old)),'809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a');
assert.equal(host.expected,'9a43a5d74df3535466b55ed3c8d663097bfe1a7f68b3aedd538aaba24b545c10');
const same=old.filter(f=>next.some(g=>g.name===f.name&&g.sha256===f.sha256));
const fixed=same.filter(f=>!f.name.startsWith('assets/')&&f.name!=='index.html');
assert.equal(same.length,86);assert.equal(fixed.length,70);
const modules=rows=>new Map(rows.filter(f=>f.name.startsWith('assets/')&&f.name.endsWith('.js')||f.name==='index.html')
 .map(f=>[f.name.replace(/-[\w-]{8}\.js$/,'.js'),f.name]));
const prevNames=modules(old),newNames=modules(next),runtimeChanges=[];
assert.equal(prevNames.size,29);assert.equal(newNames.size,prevNames.size);
for(const [k,f] of prevNames){
 const prev=read(join(on,'web-coach',f),'utf8');
 let updated=read(join(pkg,'web',newNames.get(k)),'utf8');
 for(const [name,v] of newNames)updated=updated.replaceAll(v.slice(7),prevNames.get(name).slice(7));
 if(prev!==updated)runtimeChanges.push({module:k,byteDelta:Buffer.byteLength(updated)-Buffer.byteLength(prev)});
}
assert.deepEqual(runtimeChanges,[{module:'assets/m02-unified-yard.local.js',byteDelta:447}]);
const proof={original,candidate,sourceFiles:Object.keys(files).length,changes,targetBefore:files[rel],targetAfter:sha(read(join(subject,rel))),
 focus:sha(focus),focusLines:added.length,patch:sha(read(patch)),roundTrip:true,scope:scope.cases.length,rejectedBeforeRead:reject.length,
 originalWeb:sha(JSON.stringify(old)),candidateWeb:host.expected,entry:host.entry,webFiles:next.length,identical:same.length,
 staticFiles:fixed.length,normalizedJSAndHTML:prevNames.size,runtimeChanges,runtimeFiles:host.inventory(join(pkg,'runtime')).length};
console.log(JSON.stringify(proof,null,2));
