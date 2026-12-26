// Reuse the sealed R8-69 world and input through the archived 72 A driver.
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
process.umask(0o077);
const [arm,lane,h,k,n,b,src,r,seed,out]=process.argv.slice(2);
assert(['A','B'].includes(arm)&&['timed','probe','fault','oracle','attribution'].includes(lane)&&out);
const hash=a=>createHash('sha256').update(a).digest('hex');
let s=read(join(h,'native.mjs'),'utf8');
assert.equal(hash(s),'004562c49186d194f17acc42dbde6441f4cede6b26ce9a3c7389d719255a7574');
const sub=(a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b)};
sub('c00e9c8e2dae55065ae75fa74569572ba42495416d79825c020c863b0a35baf0','a286cd7c7817aaa39425ba5ac8a6ff6c1a58e2c11eb5ee54dd2e3187a69f9f8d');
sub("PRIVATE_P0_TRIP_72: \"'+(arm==='B'?1:0)+'\",","PRIVATE_P0_OCCUPY_76: \"'+(arm==='B'?1:0)+'\",");
sub('r.arm72=arm;r.lane72=lane;', 'r.arm76=arm;r.lane76='+JSON.stringify(lane)+';');
const inject=`
edit('      const t62=performance.now();','      const cpu76=process.cpuUsage(),t62=performance.now();');
edit('meter.end(performance.now()-t62);','meter.end(performance.now()-t62);const spent=process.cpuUsage(cpu76);report.samples.at(-1).cpu76=(spent.user+spent.system)/1000;');
`;
const url=new URL(lane==='probe'?'inspect.mjs':lane==='attribution'?'attribution.mjs':'audit-queries.mjs',import.meta.url).href;
sub('mkdirSync(out);',inject+(lane==='timed'?'':'code=(await import('+JSON.stringify(url)+')).adapt(code,arm,'+JSON.stringify(lane)+');\n')+'mkdirSync(out);');
const file=resolve(out+'.driver.mjs');write(file,s,{flag:'wx'});
const result=spawnSync(process.execPath,[file,arm,'brake',k,n,b,src,r,seed,out],{stdio:'inherit'});
assert.equal(result.status,0);
