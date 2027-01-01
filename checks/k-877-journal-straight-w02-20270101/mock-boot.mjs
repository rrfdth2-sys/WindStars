// Executes the emitted --high entry through a Playwright launch double. No game, user data, UI approval or browser.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {readFileSync as read,lstatSync,existsSync,writeFileSync} from 'node:fs'
import {homedir} from 'node:os'
import {join,resolve,dirname} from 'node:path'
import {pathToFileURL} from 'node:url'
import vm from 'node:vm'
const argv=process.argv.slice(2),side=resolve(argv[0]),sandbox=resolve(argv[1])
assert(sandbox===homedir()&&sandbox.endsWith('/cold-home')&&!existsSync(join(sandbox,'.local/share/WindStars')))
const {inventory,root,entry,play}=await import(pathToFileURL(join(side,'trace.mjs')))
const {pins}=inventory()
const {chromium}=createRequire(pathToFileURL(join(root,'play.mjs')))('./runtime/index.js')
const normal=chromium.launchPersistentContext
const hash=b=>createHash('sha256').update(b).digest('hex')
const text=read(join(side,'trace.mjs'),'utf8')
assert(text.includes('const {ctx,page}=await openWorld()')&&text.includes('chromium.launchPersistentContext(profile,'))
const expected=join(sandbox,'.local/share/WindStars',pins.profile,'Profile')
const receipts=[],denied=[],qualityCalls=[]
let onRoute,opened=0,closed=0,quit=0,download
const controls={
 dialog:{open:false},
 '#quality':{selectedIndex:0,options:[{},{},{text:'高'}],dispatchEvent(e){qualityCalls.push(e.type)}},
 '#adaptive':{checked:true,click(){this.checked=!this.checked;qualityCalls.push('adaptive')}},
 '#settings':{click(){controls.dialog.open=true;qualityCalls.push('settings')}},
 '#close':{click(){controls.dialog.open=false;qualityCalls.push('close')}}
}
const document={querySelector:k=>controls[k],body:{dataset:{ready:'1'}}}
const evaluate=fn=>vm.runInNewContext('('+fn.toString()+')()',{document,Event},{timeout:1500})
function dispatch(raw,navigation=false,method='GET'){
 const query={url:()=>raw,isNavigationRequest:()=>navigation,method:()=>method}
 return onRoute({request:()=>query,fulfill:async r=>r,abort:async()=>{denied.push([new URL(raw).pathname,navigation,method]);return null}})
}
const page={
 on(kind,fn){if(kind==='download')download=fn},
 setDefaultTimeout(t){assert.equal(t,240000)},
 async goto(uri){
  assert.equal(uri,entry)
  for(const item of pins.target){
   const reply=await dispatch(new URL(item.name,uri).href,item.name==='index.html')
   assert.equal(reply.status,200);assert.equal(reply.body.length,item.bytes);assert.equal(hash(reply.body),item.sha256)
   receipts.push({name:item.name,bytes:reply.body.length,sha256:hash(reply.body)})
   if(item.name==='index.html'){
    const html=reply.body.toString()
    assert(html.includes(pins.traceEntry)&&!html.includes(pins.sourceEntry))
   }
  }
  for(const meta of ['/favicon.ico','/__windstars_installed_build.json']){
   const r=await dispatch(new URL(meta,uri).href)
   assert.deepEqual(r,{status:204})
  }
  for(const args of [[entry+'?qa=1'],[entry+'#q'],[entry,false,'POST'],['https://wrong.invalid/index.html'],
     [new URL(pins.traceEntry,entry).href,true],[entry.replace('https://','https://other@')]]){
    assert.equal(await dispatch(...args),null)
  }
 },
 waitForFunction(fn){assert(evaluate(fn))},url:()=>entry,
 locator(which){assert.equal(which,'#loading');return {count(){return 0}}},
 evaluate,isClosed(){return false},
 once(evt,fn){assert.equal(evt,'close');quit++;fn()}
}
const fake=async (path,opt)=>{
 assert.equal(path,expected);assert(lstatSync(path).isDirectory())
 assert(opt.offline&&opt.chromiumSandbox&&opt.serviceWorkers==='block'&&opt.acceptDownloads)
 assert.equal(opt.viewport,null);assert.equal(opt.headless,false)
 assert.equal(opt.args.join(' '),'--start-maximized --disable-background-networking')
 opened++
 return {route(p,fn){assert.equal(p,'**/*');onRoute=fn},pages(){return[page]},close:async()=>{closed++}}
}
chromium.launchPersistentContext=fake
assert.equal(chromium.launchPersistentContext,fake)
const saved=process.argv
try{
 process.argv=[process.execPath,join(side,'trace.mjs'),'--high']
 await play()
}finally{chromium.launchPersistentContext=normal;process.argv=saved}
assert.equal(opened,1);assert.equal(quit,1);assert.equal(closed,1)
assert.equal(typeof download,'function')
assert.equal(receipts.length,101);assert.equal(denied.length,6)
assert.deepEqual(qualityCalls,['settings','change','adaptive','close'])
assert.equal(controls['#quality'].selectedIndex,2);assert(!controls['#adaptive'].checked&&!controls.dialog.open)
const report={scope:'Unchanged W02 Node play entry with chromium.launchPersistentContext and menu DOM doubled. All 101 local responses from actual routes. No device or gameplay.',entry,opened,quit,closed,
 profile:pins.profile,isolated:true,offline:true,chromiumSandbox:true,high:2,adaptive:false,qualityCalls,
 accepted:receipts.length,web:hash(JSON.stringify(receipts)),refused:denied.length,noSaveHeader:true,downloadBound:true}
assert.equal(report.web,pins.output)
writeFileSync(join(sandbox,'mock.json'),JSON.stringify(report,null,1)+'\n',{flag:'wx'})
