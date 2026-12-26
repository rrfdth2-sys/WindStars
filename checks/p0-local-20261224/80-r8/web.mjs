// Use the unchanged 69 DOM walk and 72 timed production click harness.
// B has the same 69 threshold fallback. There is no local-trip patch here.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {resolve,join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
process.umask(0o077);
const [arm,archive,ref,root,n65,out]=process.argv.slice(2);
assert(['A','B'].includes(arm)&&out);
const hash=b=>createHash('sha256').update(b).digest('hex');
let s=read(join(archive,'web.mjs'),'utf8');
assert.equal(hash(s),'aaec1c77da49460b144bb2fea65e9dffc012f1deaaac3bf4eeb37080a51eeb72');
function sub(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b)}
if(arm==='B'){
 const proof=JSON.parse(read(join(root,'../package-proof.json')));
 assert.equal(proof.source,'90d8134e0ecc71eba87a2dd17c8280c43bda49f778f3a7ec76533af762268537');
 assert.equal(proof.release,'HOLD');
 sub("const v=arm==='A'?'69':'72';","const v='80';");
 sub('bde0e6f569601be6164cf39578c14a5366b01a53299fc12ac4786003ea210332',proof.build);
 sub('d4e764f5a3451bd9ef401a6660bc1c15f36f73ed24decb47bb51f522eacda62e',proof.launcherSHA);
 sub("arm==='A'?s.active===7784&&s.fallback==='new-attachment':s.active<7784&&!s.fallback","s.active===7784&&s.fallback==='new-attachment'&&!s.r72");
}
if(arm==='B')sub('heads:q.travel.headChecks','analytic:q.travel.analytical80??0,heads:q.travel.headChecks');
const script=resolve(out+'.web.mjs');write(script,s,{flag:'wx'});
const run=spawnSync(process.execPath,[script,arm,'brake',ref,root,n65,out],{stdio:'inherit'});
assert.equal(run.status,0);
