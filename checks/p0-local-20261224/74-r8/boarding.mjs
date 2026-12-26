import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
process.umask(0o077);
const [ref,bundle,n65,out]=process.argv.slice(2).map(s=>resolve(s));
const sha=b=>createHash('sha256').update(b).digest('hex');
function pin(p,h){const b=read(p);assert.equal(sha(b),h,p);return b.toString()}
let station=pin(join(ref,'station.mjs'),'4fcd2a27d98a71e8ffaaec7f3cb3a7fccaaab4b77db3ae53175bf35611f019cb');
const ride=pin(join(ref,'ride.mjs'),'f45e7a423a77b80f510ddfd0778f10358f88e3312d762c13449bdb516756fa74');
const proof=JSON.parse(read(join(bundle,'../package-proof.json')));
assert.equal(proof.build,'ba6c4e6a1a4d994852d76faacaa1f4b32c944d1bada472ce795e64340bfb315c');
assert.equal(proof.launcherSHA,'49641f2719a9f3c34bcdbc29180e4288cb04074155b9298ad5813f82166e26f3');
station=station.replace("version:'69'","version:'74'");
mkdirSync(out);
for(const [name,data] of [['station.mjs',station],['ride.mjs',ride],['package-proof.json',JSON.stringify(proof)]])
 write(join(out,name),data,{flag:'wx'});
const c=spawnSync(process.execPath,[join(out,'station.mjs'),bundle,n65,join(out,'check')],{stdio:'inherit'});
assert.equal(c.status,0);
