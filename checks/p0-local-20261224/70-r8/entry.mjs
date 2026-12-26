// External observer for stock play.mjs. No time override, GL override or game edits.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
process.umask(0o077);
const [item,...args]=process.argv.slice(2);
assert(/^[AB][12]$/.test(item)&&args.length===3,'node entry.mjs A1|B1|B2|A2 BUNDLE DIR CHROME');
const [root,dir,browser]=args.map(a=>resolve(a)),version=item[0]==='A'?'65':'70';
const hash=b=>createHash('sha256').update(b).digest('hex');
let code=read(join(root,'dash.mjs'),'utf8');
const driverSource=hash(code);
assert.equal(driverSource,version==='65'?'188075aea6557b4e916cd6aaabcc0b15cf7fe151bd791cd40548dec0212c8878':'5c9fca6d2a7acdb2245172187704d533c96b303a5de381882e5cae9e82e53285');
function sub(a,b){assert.equal(code.split(a).length,2,a);code=code.replace(a,()=>b)}
function part(a,b){
 const i=code.indexOf(a),j=code.indexOf(b,i+1);assert(i>=0&&j>i);return code.slice(i,j);
}
sub('   const next=()=>','   let inputAt=null,observedAt=0,originAt=0; const next=()=>');
sub('   let prev=state(),','   originAt=observedAt=performance.now();let prev=state(),');
sub('     const f=rows[0],now=state();i++;',`     const f=rows[0],now=state(),stamp=performance.now(),z=e.__p0SolverRead();i++;`);
sub('result.rows.push({label,i,serial:f.serial,',`result.rows.push({label,i,serial:f.serial,
       responseMs:inputAt===null?null:round(stamp-inputAt),wall:round(stamp-observedAt),elapsed:round(stamp-originAt),
       simulated:round((now.step-start.step)*1000/60),delta:round(1000*f.steps/60),solves:f.solverCalls,
       masked:z.masked,untiered:z.original70??z.masked,tier:z.extra70??0,rejected:z.reject70??'',`);
sub('     prev=now;last=f;', '     observedAt=stamp;inputAt=null;prev=now;last=f;');
sub("for(const label of ['first','repeat'])","for(const label of ['first'])");
sub("    tap('KeyQ');","    inputAt=performance.now();tap('KeyQ');");
sub('const s=await capture(label,smoke?8:20);','const s=await capture(label,6);');
sub(part("    if(label==='first'){","   await capture('after',1);"),`   }
   inputAt=performance.now();key('KeyW',true);
   try{a=await capture('walk',5)}finally{key('KeyW',false)}
   ensure(a.metres>.25&&a.ground,'walk');
`);
sub(part("  const summary=['first','repeat'].map(label=>","  return {version,web,launcher,compare,entry:"),
 '  const summary=[],compare={prefixOnly:true};\n');
mkdirSync(dir);
const driver=join(dir,'short-driver.mjs');
write(driver,code,{flag:'wx'});
const {check}=await import(pathToFileURL(driver));
const start=new Date().toISOString();
const result=await check(root,version,{directory:dir,browser,viewport:{width:1280,height:720},
 args:['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-audio-output']});
const proof={item,start,finish:new Date().toISOString(),...result,driverSource,prefixDriver:hash(code)};
write(join(dir,'entry.json'),JSON.stringify(proof,null,1)+'\n',{flag:'wx'});
assert.equal(result.rows.length,20);
assert(result.offline&&result.quality===2&&result.dpr===1&&result.terrain&&result.legacyAbsent&&result.errors.length===0);
assert(result.rows.every(x=>x.steps===6&&x.scan===232*6&&x.reused===1182*6&&x.draw>0&&x.tri>0&&x.solves===x.steps));
assert.deepEqual(result.rows.slice(8,11).map(x=>x.active),[106,1181,2119]);
assert(result.rows.slice(0,8).every(x=>x.reads===2267&&x.ground&&x.active===106));
assert(result.rows.slice(8,11).every(x=>x.ground&&x.anim==='lunge'));
assert(result.segments[1].metres>2&&result.forge===52211&&result.pins===2);
console.log('PASS',item,result.engine,result.browser,result.rows.length,result.segments);
