// Reuse the pinned P0 harness on a fresh isolated origin. Never connect to a running browser.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const host=path.join(__dirname,'private/host'),tests=path.join(host,'tests');
assert.equal(fs.realpathSync(host),host);
const [tag,mode,...cases]=process.argv.slice(2);
assert(/^[a-z][a-z0-9-]{0,20}$/.test(tag||'')&&['audit','timing'].includes(mode));
assert(cases.length>0&&cases.length<=2&&cases.every(s=>/^[a-z][a-z0-9-]{0,18}\/meadow\/[01]$/.test(s)));
const other=path.resolve('../P0-Performance/checks/p0/work/p0-browser.lock');
assert(fs.existsSync(path.dirname(other))&&!fs.existsSync(other),'HOLD: P0 uses the isolated Edge session');
const read=f=>fs.readFileSync(path.join(tests,f),'utf8');
const write=(name,data)=>{
  if(!fs.existsSync(path.join(tests,name)))fs.writeFileSync(path.join(tests,name),data,{flag:'wx'});
  assert.equal(read(name),data);
};
const fx=read('p0-fixture.mjs').replace('resolve("../../inputs/field-habitat-v1/districts.json")',
  'resolve(process.env.M03_INPUTS,"field-habitat-v1/districts.json")');
assert(fx.includes('M03_INPUTS'));
write('m03-score-fixture.mjs',fx);
const template=read('p0-web.mjs').replaceAll('./p0-fixture.mjs','./m03-score-fixture.mjs')
  .replace('let browser,seed;',`let browser,seed;
const p0Busy=()=>fs.existsSync(process.env.M03_OTHER_LOCK);
const watch=setInterval(()=>{
 if(p0Busy()&&!report.p0Conflict){report.p0Conflict=true;report.status="HOLD";flush();browser?.close().catch(()=>{});}
},150);
watch.unref();`)
  .replace('  browser=await chromium.launch','  assert(!report.p0Conflict&&!p0Busy());\n  browser=await chromium.launch')
  .replace('  report.browser=browser.version();','  assert(!report.p0Conflict&&!p0Busy());\n  report.browser=browser.version();')
  .replace('  clearTimeout(timer);','  clearInterval(watch);clearTimeout(timer);')
  .replace('&&!report.timeout?', '&&!report.p0Conflict&&!report.timeout?');
assert(template.includes('p0Busy()')&&template.includes('watch.unref()'));
write('m03-submit-check.mjs',template);
const res=cp.spawnSync(process.execPath,['tests/m03-submit-check.mjs',tag,mode,...cases],{
  cwd:host,windowsHide:true,stdio:'inherit',env:{...process.env,M03_INPUTS:path.resolve('../../inputs'),
  M03_OTHER_LOCK:other,GOMAXPROCS:'1',UV_THREADPOOL_SIZE:'1',RAYON_NUM_THREADS:'1'}});
if(res.error)throw res.error;
assert.equal(res.status,0);
const data=JSON.parse(fs.readFileSync(path.join(host,'checks/p0',tag+'.web.json')));
assert(data.status==='PASS'&&!data.p0Conflict);
for(const row of data.cases){
 const f=row.frame;
 if(f)console.log(JSON.stringify({entry:row.entry,draw:f.draw,tri:f.tri,step:f.sync.steps,
    p014:f.points.p014,repeat:f.points.repeated,diff:f.points.actualVsP014,repeatDiff:f.points.actualVsRepeat,viewport:f.viewport}));
}
