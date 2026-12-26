// Optional, offline Windows/desktop A/B. The player launcher never imports this.
import assert from 'node:assert/strict';
import {readFileSync as read,copyFileSync,constants,mkdtempSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
process.umask(0o077);
const here=dirname(fileURLToPath(import.meta.url)),[quality='1',style='detail',old]=process.argv.slice(2);
assert(process.argv.length<=5&&['1','2'].includes(quality)&&['detail','prefix','rush','snap','clean'].includes(style),
 'node retest.mjs [1|2] [detail|prefix|rush|snap|clean] [original R8-61 directory]');
assert(!(quality==='2'&&['rush','snap'].includes(style)),'高画质需先经过原设置菜单');
const root=old?resolve(old):here;
const expected=old?'7728bddf72d9c5d562b7d6821b8f2e66db957d6bd34cd013c87d54be8eafe2ef':'dd10abf7ddd9e5bd7f415b66179b2e4ceb68a4da68f7ab8828eb7d86581e73c5';
const sha=buf=>createHash('sha256').update(buf).digest('hex');
assert.equal(sha(read(join(root,'play.mjs'))),expected,'请指向完整解压后的对应版本根目录');
const host=await import(pathToFileURL(join(root,'play.mjs')).href);
host.validate();
const temp=mkdtempSync(join(tmpdir(),'WindStars-R8-61-R-')),dir=join(temp,'test');
const env={...process.env};if(process.platform==='win32')delete env.CHROMIUM_BIN;
const label=old?'61':'61-R';
console.log('本地复测 R8-'+label+' · Q'+quality+' · '+style+'。不载入玩家存档，不请求浏览器实验功能。');
const run=spawnSync(process.execPath,[join(here,'probe.mjs'),root,dir,'native',quality,style,'0',
 style==='detail'?'2':'1','summary'],{stdio:'inherit',env});
if(run.error)throw run.error;
assert.equal(run.status,0,'复测未完成，不生成结论');
const source=join(dir,'summary.json'),d=JSON.parse(read(source));
assert(d.web===host.expected&&d.launcher===expected&&d.backend==='native'&&!existsSync(join(dir,'raw.json')));
const out=join(here,'turn-'+label+'-Q'+quality+'-'+style+'-'+Date.now()+'.json');
console.log('浏览器',d.version,d.engine,'KHR',d.khr,'队列',d.queue??'未启用');
console.log('页面到就绪 / 首次镜头完成 / 第三点后帧起点（毫秒）',d.timing.ready,d.timing.firstTurnEnd,d.timing.firstHotspotNext);
console.log('圈次 / 输入至该圈后帧起点 / 目标帧提交 / 后续间隔（毫秒）');
for(const s of d.summary){
 const m=d.moves[(s.lap-1)*d.moves.length/d.laps+(style==='snap'?0:2)];
 console.log(s.lap,s.elapsed,m[8],m[7]);
}
let saved=source;
try{copyFileSync(source,out,constants.COPYFILE_EXCL);saved=out}catch(e){
 console.error('当前目录无法新建报告，已保存至单独的临时目录。',e.code);
}
console.log('仅需保留此脱敏报告',saved);
