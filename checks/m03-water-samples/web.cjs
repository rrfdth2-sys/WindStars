// Reuse the pinned P0 harness on a fresh isolated origin. Never connect to a running browser.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const host=path.join(__dirname,'private/host'),tests=path.join(host,'tests');
assert.equal(fs.realpathSync(host),host);
const [tag,mode,...cases]=process.argv.slice(2);
assert(/^[a-z][a-z0-9-]{0,20}$/.test(tag||'')&&mode==='audit');
assert(cases.length===1&&cases[0]==='paired/meadow/1');
const other=path.resolve('../P0-Performance/checks/p0/work/p0-browser.lock');
assert(fs.existsSync(path.dirname(other))&&!fs.existsSync(other),'HOLD: P0 uses the isolated Edge session');
const m02=path.resolve('../M02-Train-UX'),map=path.join(m02,'evidence');
assert(!fs.existsSync(path.join(host,'checks/p0',tag+'.web.json')),'choose a fresh tag');
const roots=fs.readdirSync(map).filter(n=>/^(core|map)-p[0-9]+$/i.test(n));
const extra=[m02,map,...roots.map(n=>path.join(map,n)),path.join(m02,'Map-E21-R20/evidence/work'),path.join(m02,'Map-E21-R20/checks/p0/work'),path.join(m02,'Unified-Core-7ee4e10-M02/checks/p0/work'),
  path.join(m02,'Unified-Map-7ee4e10-M02/checks/p0/work')].flatMap(dir=>
  ['p0-browser.lock','m02-browser.lock','edge.lock','browser.lock'].map(file=>path.join(dir,file)));
const folders=()=>roots.flatMap(root=>fs.readdirSync(path.join(map,root)).filter(n=>n.startsWith('edge-')).map(n=>root+'/'+n));
const known=folders();
for(const k of known){
 const dir=path.join(map,k),fp=path.join(dir,'receipt.json');
 if(!fs.existsSync(dir))continue;
 const recent=Date.now()-fs.statSync(fs.existsSync(fp)?fp:dir).mtimeMs<600000;
 if(!recent)continue;
 const report=fs.existsSync(fp)?JSON.parse(fs.readFileSync(fp)):{};
 assert(!(report.status!=='PASS'&&!report.cases?.some(c=>c.error)),'HOLD: recent M02 run still open');
 assert(!fs.readdirSync(dir).some(n=>/^playwright[_-]/.test(n)),'HOLD: M02 profile active');
}
assert(!extra.some(p=>fs.existsSync(p)),'HOLD: M02 browser lock');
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
const extra=JSON.parse(process.env.M03_OTHER_LOCKS),map=process.env.M03_M02_MAP,known=new Set(JSON.parse(process.env.M03_M02_FOLDERS));
const p0Busy=()=>fs.existsSync(process.env.M03_OTHER_LOCK)||extra.some(p=>fs.existsSync(p))||
  (fs.existsSync(map)&&fs.readdirSync(map).filter(n=>/^(core|map)-p[0-9]+$/i.test(n)).some(root=>
    fs.readdirSync(map+'/'+root).some(n=>n.startsWith('edge-')&&!known.has(root+'/'+n))));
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
  cwd:host,windowsHide:true,stdio:'inherit',env:{...process.env,M03_INPUTS:path.resolve('../../inputs'),
  M03_OTHER_LOCK:other,M03_OTHER_LOCKS:JSON.stringify(extra),M03_M02_MAP:map,M03_M02_FOLDERS:JSON.stringify(known),GOMAXPROCS:'1',UV_THREADPOOL_SIZE:'1',RAYON_NUM_THREADS:'1'}});
if(res.error)throw res.error;
assert.equal(res.status,0);
const data=JSON.parse(fs.readFileSync(path.join(host,'checks/p0',tag+'.web.json')));
assert(data.status==='PASS'&&!data.p0Conflict);
const {frame:f}=data.cases[0];const p=f.points.paired;
console.log(JSON.stringify({step:f.sync.steps,draw:f.draw,tri:f.tri,diff:p.front.image,water:p.front.reflection,n:p.rows.length,
   omitted:p.front.on.omitted,shadow:p.front.shadow,turn:p.turn.image,back:p.back.image,gpu:f.gpu?.status}));
