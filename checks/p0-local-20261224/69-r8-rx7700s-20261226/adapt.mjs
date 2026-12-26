// Build only the private input adapter and the original relative walk from pinned scripts.
// Neither the generated adapter nor a private input belongs in a public result directory.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
function fixed(name,digest){
 const src=readFileSync(name);
 assert.equal(createHash('sha256').update(src).digest('hex'),digest,name);
 return src.toString();
}
const station=fixed('station.mjs','4fcd2a27d98a71e8ffaaec7f3cb3a7fccaaab4b77db3ae53175bf35611f019cb');
const ride=fixed('ride.mjs','f45e7a423a77b80f510ddfd0778f10358f88e3312d762c13449bdb516756fa74');
function take(s,a,b){
 const i=s.indexOf(a),j=s.indexOf(b,i);
 assert(i!==-1&&j>i);
 return s.slice(i,j);
}
const code=[
 take(station,'import assert','process.umask'),
 take(station,'const sha=','const launcher='),
 "export function fromNative(filename){const old=JSON.parse(read(filename));",
 take(station,'const seed=','const {chromium}'),
 "return fixtures}",
 "export async function inject(ctx,host,fixtures){",
 take(station,'await ctx.addInitScript','return ctx;'),
 "}",
 "export async function movement(page,target){",
 take(ride,'const move=await page.evaluate','console.log(\'walk\''),
 "return move}",
 "export function dispatch(){",
 take(ride,'const key=','window.__station69QA='),
 "return {key,next}}"
].join('\n');
writeFileSync('adapter.local.mjs',code,{flag:'wx'});
