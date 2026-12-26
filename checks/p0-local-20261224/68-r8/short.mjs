// Run the original Q2 launcher prefix at 1280x720 high, in an empty profile.
// Shorten only the external observation window. No instrumentation in the game or GL.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
process.umask(0o077);
assert.equal(process.argv.length,5,'node short.mjs PRIVATE_STAGE68 NEW_DIR BROWSER');
const [root,dir,browser]=process.argv.slice(2).map(a=>resolve(a));
const hash=b=>createHash('sha256').update(b).digest('hex');
let code=read(join(root,'dash.mjs'),'utf8');
assert.equal(hash(code),'e253229c2cc20225bb1e651a0e5582b572c1a173d64e446ab8c4aff0f51a9ea2');
function sub(a,b){assert.equal(code.split(a).length,2);code=code.replace(a,()=>b)}
function part(a,b){
 const i=code.indexOf(a),j=code.indexOf(b,i+1);assert(i>=0&&j>i);return code.slice(i,j);
}
sub("for(const label of ['first','repeat'])","for(const label of ['first'])");
sub('const s=await capture(label,smoke?8:20);','const s=await capture(label,6);');
sub(part("    if(label==='first'){","   await capture('after',1);"),'   }\n');
sub(part("  const summary=['first','repeat'].map(label=>","  return {version,web,launcher,compare,entry:"),
 '  const summary=[],compare={prefixOnly:true};\n');
mkdirSync(dir);
const driver=join(dir,'short-driver.mjs');
write(driver,code,{flag:'wx'});
const {check}=await import(pathToFileURL(driver));
const result=await check(root,'68',{directory:dir,browser,viewport:{width:1280,height:720},
 args:['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-audio-output']});
assert.equal(result.rows.length,15);
assert(result.offline&&result.quality===2&&result.dpr===1&&result.terrain&&result.legacyAbsent&&result.errors.length===0);
assert(result.rows.every(x=>x.steps===6&&x.scan===232*6&&x.reused===1182*6&&x.draw>0&&x.tri>0));
assert.deepEqual(result.rows.slice(8,11).map(x=>x.active),[106,1181,2119]);
assert(result.rows.slice(0,8).every(x=>x.reads===2267&&x.ground&&x.active===106));
assert(result.rows.slice(8,11).every(x=>x.ground&&x.anim==='lunge'));
assert(result.segments[1].metres>2&&result.forge===52211&&result.pins===2);
const proof={...result,prefixDriver:hash(code)};
write(join(dir,'prefix.json'),JSON.stringify(proof,null,1)+'\n',{flag:'wx'});
console.log('PASS',result.engine,result.browser,result.rows.length,result.segments[1]);
