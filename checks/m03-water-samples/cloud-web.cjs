// Reuse the pinned P0 harness on a fresh isolated origin. Never connect to a running browser.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const host=path.join(__dirname,'private/host'),tests=path.join(host,'tests');
assert.equal(fs.realpathSync(host),host);
const [browser,...locks]=process.argv.slice(2);
const executable=fs.realpathSync(browser),tag='water',mode='audit',cases=['paired/meadow/1'];
assert(locks.every(file=>/^(p0-browser|m02-browser|browser|edge)\.lock$/.test(path.basename(file))));
assert(!locks.some(file=>fs.existsSync(file)),'HOLD: another bench owns the browser');
const work=path.join(host,'checks/p0/work');
assert(!fs.existsSync(path.join(host,'checks/p0',tag+'.web.json')),'single run only');
const sha=s=>require('node:crypto').createHash('sha256').update(s).digest('hex');
assert.equal(sha(fs.readFileSync(executable)),'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121');
assert.equal(sha(fs.readFileSync(path.join(path.dirname(executable),'libvk_swiftshader.so'))),'a68cb7cfcd37c7afe5276885b0b70c90503f8c557b1f72143976e739538e4c82');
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
  .replace('Isolated Windows Edge','Isolated Dot Cloud Chromium SwiftShader')
  .replace('"C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"','process.env.M03_CLOUD_BROWSER')
  .replace('args:["--disable-background-networking"','args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage","--disable-background-networking"')
  .replace('timeout:60000','timeout:270000')
  .replace('let browser,seed;',`let browser,seed;
const extra=JSON.parse(process.env.M03_OTHER_LOCKS),p0Busy=()=>extra.some(f=>fs.existsSync(f));
const watch=setInterval(()=>{
 if(p0Busy()&&!report.p0Conflict){report.p0Conflict=true;report.status="HOLD";flush();browser?.close().catch(()=>{});}
},300);
watch.unref();`)
  .replace('  browser=await chromium.launch','  assert(!report.p0Conflict&&!p0Busy());\n  browser=await chromium.launch')
  .replace('  report.browser=browser.version();','  assert(!report.p0Conflict&&!p0Busy());\n  report.browser=browser.version();')
  .replace('  clearTimeout(timer);','  clearInterval(watch);clearTimeout(timer);')
  .replace('&&!report.timeout?', '&&!report.p0Conflict&&!report.timeout?');
assert(template.includes('p0Busy()')&&template.includes('watch.unref()'));
write('m03-water-check.mjs',template);
const res=cp.spawnSync(process.execPath,['tests/m03-water-check.mjs',tag,mode,...cases],{
  cwd:host,windowsHide:true,stdio:'inherit',env:{...process.env,M03_INPUTS:path.resolve('inputs'),TMPDIR:work,M03_CLOUD_BROWSER:executable,
  M03_OTHER_LOCKS:JSON.stringify(locks.map(f=>path.resolve(f))),GOMAXPROCS:'1',UV_THREADPOOL_SIZE:'1',RAYON_NUM_THREADS:'1'}});
if(res.error)throw res.error;
assert.equal(res.status,0);
const data=JSON.parse(fs.readFileSync(path.join(host,'checks/p0',tag+'.web.json')));
assert(data.status==='PASS'&&!data.p0Conflict);
const {frame:f}=data.cases[0];const p=f.points.paired;
console.log(JSON.stringify({step:f.sync.steps,draw:f.draw,tri:f.tri,diff:p.front.image,water:p.front.reflection,n:p.rows.length,
   omitted:p.front.on.omitted,shadow:p.front.shadow,turn:p.turn.image,back:p.back.image,gpu:f.gpu?.status}));
