// Local-only rebind of the 65 launcher and high-quality check.
// Does not copy player profiles, modify either input or publish a bundle.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync,linkSync,realpathSync,statSync,
 readdirSync,lstatSync} from 'node:fs';
import {join,resolve,dirname,relative} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
process.umask(0o077);
const [c57,base,work,out]=process.argv.slice(2).map(p=>resolve(p));
assert.equal(process.argv.length,6,'node stage.mjs CHECKS57 PRIVATE_BUNDLE65 WORK71 NEW_SIBLING');
const hash=b=>createHash('sha256').update(b).digest('hex');
function pin(p,h){const b=read(p);assert.equal(hash(b),h,p);return b.toString()}
const inp=join(c57,'inputs.mjs');
pin(inp,'a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262');
const {source,webInventory,baseEnv,sub}=await import(pathToFileURL(inp));
const oldWeb='d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406';
const oldPlay='78b9ad4ab19c476942c7f3f77e6e0d4daf6fa5ff7978bb62a35db7ace4f185be';
const game=join(work,'web-coach'),next=webInventory(game);
const web=next.manifest.sha256,off=web==='37bd23641601c5c4cd5c2dee8a7d9dd5258fa7bdd0d528f27c34fc20eb5296a8';
const label=off?'R8-71-OFF':'R8-71';
if(!off)assert.equal(web,'d221ee78ed3483e9cba980346d959f4461156b84961cd6ee19b84c8335daceec');
const proof=JSON.parse(pin(join(work,'web-coach.json'),off?'e22b1ca3c2db6f57a0c48db601e097f0316a17d6bdf43283dd8c7ea46a1f73a9':'8b84028f4671604847de8c58ad159b8c1e558f066f198b3079c6c1d9862fc3bd'));
assert.equal(source(join(work,'coach')).sha256,proof.source);assert.equal(proof.receipt,next.receipt);
assert.deepEqual(next.manifest,proof.manifest);assert.equal(proof.source,'47df79c25f425658053f3ead3c4a69aac9dbc2b1fa4a3073314c726875bf5f85');assert.equal(Object.keys(proof.allowList).length,off?33:34);
assert.equal(proof.allowList.VITE_WS_PRIVATE_P0_GRID71,off?undefined:'1');
const old=webInventory(join(base,'web'));assert.equal(old.manifest.sha256,oldWeb);assert.deepEqual(old.fixed,next.fixed);
const parent=realpathSync(dirname(out));
for(const folder of [c57,base,work]){
 const rel=relative(realpathSync(folder),parent);
 assert(rel==='..'||rel.startsWith('../'),'use a new sibling outside all inputs');
}
const runtime=join(base,'runtime');
const dist=dir=>readdirSync(dir,{recursive:true}).sort().flatMap(k=>{
 const f=join(dir,k),s=lstatSync(f);
 if(s.isDirectory())return [];
 assert(s.isFile()&&!s.isSymbolicLink());
 return [{name:k.replaceAll('\\','/'),bytes:s.size,sha256:hash(read(f))}];
});
const files=dist(runtime);
assert.equal(hash(JSON.stringify(files)),'a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99');
assert.equal(files.length,17);
mkdirSync(out);
for(const [folder,dir,items] of [[runtime,'runtime',files],[game,'web',next.files]]){
 assert.equal(statSync(folder).dev,statSync(out).dev);
 for(const {name} of items){
   const target=join(out,dir,name);
   mkdirSync(dirname(target),{recursive:true});linkSync(join(folder,name),target);
 }
}
const put=(k,b)=>write(join(out,k),b,{flag:'wx'});
const play=sub(pin(join(base,'play.mjs'),oldPlay).replaceAll('R8-65',label),oldWeb,web).replace("web.length,100","web.length,101");
put('play.mjs',play);
const start=pin(join(base,'Start-WindStars.cmd'),'bbd436127da838684af7f771176dee7417f65f6a06edd35b4d33b9708e225fb7');
put('Start-WindStars.cmd',sub(start,'R8-65',label));
put('Check-Q2.cmd',pin(join(base,'Check-Q2.cmd'),'5bba53a82cc165903b7d7b13cb0aba40bb826ef37f23187b7d36da1c87f23cfa'));
let dash=pin(join(base,'dash.mjs'),'188075aea6557b4e916cd6aaabcc0b15cf7fe151bd791cd40548dec0212c8878');
dash=sub(dash," '65':['"+oldPlay+"','"+oldWeb+"']",
 " '65':['"+oldPlay+"','"+oldWeb+"'],\n '71':['"+hash(play)+"','"+web+"']");
dash=sub(dash,"version=old?'62':'65'","version=old?'65':'71'");
dash=sub(dash,'[original R8-62 directory]','[original R8-65 directory]');
put('dash.mjs',dash);
for(const ext of ['.json','.receipt.json'])put('web'+ext,read(game+ext));
put('web.manifest.json',pin(join(work,'web.manifest.json'),web));
put('START-HERE.txt','WindStars '+label+' — private experiment, HOLD.\r\n'+
 'Use Node.js 22 or 24 with Edge or Chrome. Start-WindStars.cmd opens the high-quality game in its own '+label+' profile.\r\n'+
 'Check-Q2.cmd uses a separate temporary profile. Drag the complete original R8-65 folder onto Check-Q2.cmd to test the original instead.\r\n'+
 'Close the window and wait for the command to exit before launching another version. Roll back by opening the original R8-65 folder.\r\n');
const run=(p,args)=>execFileSync(process.execPath,[p,...args],{env:baseEnv(),cwd:out,encoding:'utf8'}).trim();
assert.equal(run(join(out,'play.mjs'),['--verify']),'OK 101 '+web);
assert.equal(run(join(base,'play.mjs'),['--verify']),'OK 100 '+oldWeb);
execFileSync(process.execPath,['--check',join(out,'dash.mjs')],{env:baseEnv()});
assert.deepEqual(webInventory(join(out,'web')),next);
const summary={web,launcher:hash(play),dash:hash(dash),start:hash(read(join(out,'Start-WindStars.cmd'))),
 oldWeb,oldPlay,unchangedRuntime:files.length,items:next.files.length,verified:true,profile:label,checkReference:'R8-65'};
console.log(JSON.stringify(summary,null,2));
