// Private desktop launcher for the exact R8-57.1 production Web directory.
// No listener, public server, game script injection or imported saves.
import assert from 'node:assert/strict';
import {readFileSync as read,readdirSync,lstatSync,existsSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import {dirname,extname,join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

export const root=dirname(fileURLToPath(import.meta.url));
export const entry='https://appassets.androidplatform.net/index.html';
export const expected='115666963551236a7ffcf549cc7da03f54802e892ca47fbf45fcd213817fca9a';
const hash=b=>createHash('sha256').update(b).digest('hex');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
 '.png':'image/png','.jpg':'image/jpeg','.json':'application/json','.glb':'model/gltf-binary','.wasm':'application/wasm',
 '.ktx2':'image/ktx2','.txt':'text/plain; charset=utf-8'};
export function inventory(folder){
  assert(lstatSync(folder).isDirectory());
  const files=[];
  function visit(prefix){
    for(const k of readdirSync(join(folder,prefix))){
      const name=prefix+k,p=join(folder,name),s=lstatSync(p);
      if(s.isDirectory())visit(name+'/');
      else {
        assert(s.isFile()&&!s.isSymbolicLink(),name);
        files.push({name,bytes:s.size,sha256:hash(read(p))});
      }
    }
  }
  visit('');return files.sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);
}
export function validate(){
  const web=inventory(join(root,'web'));
  assert.equal(web.length,97,'请先完整解压游戏目录');
  assert.equal(hash(JSON.stringify(web)),expected,'游戏文件不完整或来自不同版本');
  const runtime=inventory(join(root,'runtime'));
  assert.equal(hash(JSON.stringify(runtime)),RUNTIME_HASH,'本地浏览器启动组件校验失败');
  return web;
}
const RUNTIME_HASH='a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99';
function desktopBrowser(){
  const env=process.env;
  const paths=process.platform==='win32'?
    [env['ProgramFiles(x86)'],env.ProgramFiles,env.LOCALAPPDATA].filter(Boolean).flatMap(p=>
      [join(p,'Microsoft','Edge','Application','msedge.exe'),join(p,'Google','Chrome','Application','chrome.exe')]):
    process.platform==='darwin'?['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge']:
    ['/usr/bin/chromium','/usr/bin/google-chrome','/usr/bin/chromium-browser','/opt/google/chrome/chrome'];
  const path=paths.find(p=>existsSync(p));
  if(!path)throw Error('未找到 Edge、Chrome 或 Chromium，请使用已安装浏览器的电脑。');
  return path;
}
function profileDir(){
  const parent=process.platform==='win32'?(process.env.LOCALAPPDATA||join(homedir(),'AppData','Local')):
    process.platform==='darwin'?join(homedir(),'Library','Application Support'):join(homedir(),'.local','share');
  return join(parent,'WindStars','R8-57.1','Profile');
}
export async function openWorld({high=false,test=null}={}){
  const files=validate(),web=join(root,'web');
  const byPath=new Map(files.map(f=>['/'+f.name,f]));
  const require=createRequire(import.meta.url);
  const {chromium}=require('./runtime/index.js');
  const profile=test?join(test.directory,'Profile'):profileDir();
  const fresh=!existsSync(join(profile,'Default'));
  mkdirSync(profile,{recursive:true,mode:0o700});
  assert(lstatSync(profile).isDirectory(),'请使用本版专用浏览器目录');
  const executablePath=test?.browser??desktopBrowser(),errors=[],seen=new Set();
  console.log('WindStars R8-57.1 · 正在加载本地世界。请保持此窗口打开。');
  const ctx=await chromium.launchPersistentContext(profile,{
    executablePath,headless:!!test,chromiumSandbox:!test,serviceWorkers:'block',offline:true,
    viewport:test?.viewport??null,deviceScaleFactor:test?1:undefined,
    args:test?test.args:
      ['--start-maximized','--disable-background-networking']
  });
  try{
    const page=ctx.pages()[0]??await ctx.newPage();
    const fail=message=>{errors.push(String(message).slice(0,420));console.error(errors.at(-1))};
    page.on('pageerror',e=>fail(e.message));
    page.on('crash',()=>fail('浏览器渲染异常'));
    if(test)page.on('console',m=>{if(m.type()==='error')fail(m.text())});
    await ctx.route('**/*',async route=>{
      try{
        const req=route.request(),url=new URL(req.url());
        if(url.origin!==new URL(entry).origin||req.method()!=='GET'||url.username||url.password||
           (req.isNavigationRequest()&&url.href!==entry))return route.abort();
        if(url.pathname==='/favicon.ico'||url.pathname==='/__windstars_installed_build.json')return route.fulfill({status:204});
        const f=byPath.get(decodeURIComponent(url.pathname));
        if(!f){fail('缺少游戏文件 '+url.pathname);return route.abort()}
        const body=read(join(web,f.name));
        assert.equal(hash(body),f.sha256,f.name);seen.add(f.name);
        return route.fulfill({status:200,body,contentType:mime[extname(f.name)]??'application/octet-stream'});
      }catch(e){fail(e.message);await route.abort().catch(()=>{})}
    });
    page.setDefaultTimeout(240000);
    if(test)console.log('Opening the production entry');
    await page.goto(entry,{waitUntil:'domcontentloaded',timeout:240000});
    await page.waitForFunction(()=>document.body?.dataset.ready==='1'||
      document.querySelector('#loading')?.textContent?.includes('失败'),null,{timeout:720000});
    if(test)console.log('Game ready. Local files loaded',seen.size);
    assert.equal(page.url(),entry);
    if(await page.locator('#loading').count())throw Error(await page.locator('#loading').innerText());
    if(fresh&&high){
      // Use only the bundled game's own settings controls, in one UI turn.
      await page.evaluate(()=>{
        const menu=document.querySelector('dialog'),quality=document.querySelector('#quality');
        if(!menu||menu.open||!quality||quality.options[2]?.text!=='高')throw Error('画质菜单不可用');
        document.querySelector('#settings').click();
        if(!menu.open)throw Error('设置未打开');
        quality.selectedIndex=2;
        quality.dispatchEvent(new Event('change',{bubbles:true}));
        document.querySelector('#close').click();
      });
      await page.waitForFunction(()=>!document.querySelector('dialog').open&&
        document.querySelector('#quality').selectedIndex===2);
    }
    console.log('世界已就绪。按 Esc 打开设置，按 M 查看星图。退出时先关闭游戏窗口。');
    return {page,ctx,errors,seen,fresh};
  }catch(e){await ctx.close().catch(()=>{});throw e}
}
export async function play(){
  const arg=process.argv.slice(2);
  assert(arg.length===0||(arg.length===1&&['--high','--verify'].includes(arg[0])));
  if(arg[0]==='--verify'){console.log('OK',validate().length,expected);return}
  const {ctx,page}=await openWorld({high:arg[0]==='--high'});
  if(!page.isClosed())await new Promise(done=>page.once('close',done));
  await ctx.close().catch(()=>{});
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  play().catch(e=>{console.error('启动未完成，请确认文件已完全解压，且没有另一个 R8-57.1 在运行。',e.message);process.exitCode=1});
}
