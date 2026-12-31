// Standalone checks on the two source deltas, with no boot, saves, or writes to the game.
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {trial} from './trial.mjs'
const [src,out]=process.argv.slice(2)
process.chdir(src)
const require=createRequire(resolve('package.json')),ts=require('typescript')
assert.equal(ts.version,'5.9.3')
const cfg=ts.readConfigFile('tsconfig.json',ts.sys.readFile)
const parsed=ts.parseJsonConfigFileContent(cfg.config,ts.sys,process.cwd())
assert(!cfg.error&&!parsed.errors.length)
const list=['src/cartography/m02-s43-install.ts','src/cartography/m02-s43-carrier.ts']
const digest=x=>createHash('sha256').update(x).digest('hex')
const hash={},patch={}
for(const f of list){
 const a=readFileSync(f,'utf8'),b=trial(a,resolve(f))
 assert(a!==b)
 hash[f]=[digest(a),digest(b)]
 patch[resolve(f)]=b
}
function check(apply){
 const host=ts.createCompilerHost(parsed.options),read=host.readFile.bind(host)
 if(apply)host.readFile=(filename,...args)=>patch[resolve(filename)]??read(filename,...args)
 const program=ts.createProgram(parsed.fileNames,parsed.options,host)
 const status={}
 for(const relative of list){
  const file=program.getSourceFile(resolve(relative))
  assert.equal(digest(file.text),hash[relative][+apply])
  status[relative]=[...program.getSyntacticDiagnostics(file),...program.getSemanticDiagnostics(file)].map(q=>[q.code,ts.flattenDiagnosticMessageText(q.messageText,' ').slice(0,220)])
 }
 return status
}
const a=check(false),b=check(true)
const results={version:ts.version,sha:hash,stock:a,trial:b}
console.log(JSON.stringify(results))
assert.deepEqual(a,b)
writeFileSync(out,JSON.stringify(results,null,1)+'\n',{flag:'wx'})
