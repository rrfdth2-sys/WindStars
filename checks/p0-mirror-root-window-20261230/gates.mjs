// Compile the exact browser gate under isolated build constants. Do not start the game or read any payload.
import {createRequire} from 'node:module'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const path=process.argv[2],ts=createRequire(join(path,'package.json'))('typescript')
const text=read(new URL('./window.ts',import.meta.url),'utf8')
const nature=read(join(path,'src/nature.ts'),'utf8')
assert(nature.endsWith(text))
const meta=JSON.parse(read(join(path,'types.json')))
const env={VITE_WS_PRIVATE_K_ROOT_WINDOW:'1',VITE_WS_PRIVATE_K_ROOT_PROFILE:meta.profile,VITE_WS_PRIVATE_K_ROOT_EPOCH:meta.epoch}
const tests=[]
for(const [mode,creek,settings,wanted]of [
 ['empty',true,{},false],['disabled',true,{...env,VITE_WS_PRIVATE_K_ROOT_WINDOW:'0'},false],
 ['wrong-map',true,{...env,VITE_WS_PRIVATE_K_ROOT_PROFILE:'x'},false],
 ['wrong-recipe',true,{...env,VITE_WS_PRIVATE_K_ROOT_EPOCH:'x'},false],
 ['wrong-build',false,env,false],['valid',true,env,true]]){
 const source=text.replaceAll('__WS_PRIVATE_CREEK__',String(creek)).replaceAll('import.meta.env','('+JSON.stringify(settings)+')')
 const res=ts.transpileModule(source,{reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}})
 assert(!res.diagnostics?.length)
 const {archiveFor}=await import('data:text/javascript;base64,'+Buffer.from(res.outputText).toString('base64'))
 const scene={},ref=archiveFor(scene)
 assert.equal(Boolean(ref),wanted)
 assert.equal(archiveFor(scene),ref)
 if(ref){assert.notEqual(archiveFor({}),ref);assert(!ref.current)}
 tests.push({mode,on:!!ref})
}
write(join(path,'gates.json'),JSON.stringify(tests)+'\n',{flag:'wx'})
console.log('Checked build gates',tests.length)
