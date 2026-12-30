// Static incremental link of the three previews at one existing production call. No runtime hooks.
// Reuse the mobile build's Three, land, wayfinding and M04 art bindings.
const fs=require('node:fs'),assert=require('node:assert/strict'),{join,resolve}=require('node:path')
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex')
const [source,asset,work]=process.argv.slice(2).map(p=>resolve(p))
const req=require('node:module').createRequire(join(source,'package.json'))
const {parseAst}=req('rollup/parseAst'),esb=req('esbuild')
const input=fs.readFileSync(asset,'utf8')
assert.equal(sha(input),'3aa59758a681cef326f221303f15fd593bfdae4479bb9944243299fed61c00b5')
assert.equal(esb.version,'0.25.12')
const dir='src/preview/m04-tour/',read=n=>fs.readFileSync(join(work,'coach',dir+n),'utf8')
const tea=read('tea.ts')
const local=['roost','bower','windward']
const imports=tea.split('\n').filter(l=>local.some(n=>l.endsWith('from "./'+n+'"')))
const chain=tea.slice(tea.indexOf('  const forest=makeRoost'),tea.indexOf('\n  if(visual)dressQuay'))
assert.equal(imports.length,3)
assert.equal(chain,'  const forest=makeRoost(lake,layer,visual,collection)\n  const meadow=makeBower(forest,layer,visual,collection)\n  const original=makeWindward(meadow,layer,visual,collection)')
const attach=imports.join('\n')+'\nexport function attach(lake,layer,visual,collection){\n'+chain+'\nreturn original\n}'
const program=parseAst(input),body=program.body
const get=s=>input.slice(s.start,s.end)
const pick=(rows,test)=>{const found=rows.filter(test);assert.equal(found.length,1);return found[0]}
const fn=id=>pick(body,s=>s.type==='FunctionDeclaration'&&s.id.name===id)
const entry=pick(body,s=>s.type==='FunctionDeclaration'&&get(s).includes('dataset.m04Quay='))
const factory=get(entry)
assert.equal(entry.id.name,'Pa')
assert.equal(entry.params.length,7)
const old=entry.body.body[0].declarations[0].init
assert.equal(old.type,'CallExpression')
assert.equal(old.callee.name,fn('za').id.name)
assert(get(fn('za')).includes('dataset.m04Lake='))
assert(get(fn('ia')).includes('dataset.m04Prism='))
const args=entry.params.map(p=>p.name)
const [layer,view,guide,toast,star,visual,collection]=args
assert.equal(get(old),'za(ia('+[layer,view,guide,toast].join(',')+'),'+[layer,toast,visual].join(',')+')')
assert(factory.includes('u8.side.glyph'))
assert(get(fn('Ca')).includes('instanceof jl')&&get(fn('Ca')).includes('new v1(')&&get(fn('Ca')).includes('new h2')&&get(fn('Ca')).includes('new El('))
assert(get(fn('va')).includes('new ft')&&get(fn('va')).includes('A1('))
assert(input.includes('E7=(n,l)=>c4(vl,n,l)')&&get(fn('c4')).includes('Math.floor')&&fn('vl').params.length===3)
assert(input.includes('class ft{vertices=[];colors=[];fire=[];parts=[];')&&get(fn('A1')).includes('.cross('))
const three=pick(body,s=>s.type==='ImportDeclaration'&&s.source.value.startsWith('./three-'))
const names=Object.fromEntries(three.specifiers.map(s=>[s.imported.name,s.local.name]))
for(const [key,value] of Object.entries({V:'K',b:'jl',I:'v1',O:'h2',C:'El',ad:'qi'}))assert.equal(names[key],value)
const threeText=fs.readFileSync(join(require('node:path').dirname(asset),three.source.value),'utf8')
assert.equal(sha(threeText),'95998ba931b5eeeb8eb393d47f3ed414cd408f21d78d30cf77d6551aaeeb94aa')
assert(threeText.includes('Sphere:Zt')&&threeText.includes('om as ad'))
const deps={
 'three':{Vector3:'K',Mesh:'jl',InstancedMesh:'v1',Object3D:'h2',Color:'El',Sphere:'qi.Sphere',Box3:'qi.Box3',DynamicDrawUsage:'qi.DynamicDrawUsage',MathUtils:'qi.MathUtils'},
 '../m04-d/art':{Ink:'ft',tube:'A1'},
 '../../cartography/ravine-habitat':{terrainSurface:'c4'},
 '../../land':{height:'vl'},
 '../../cartography/wayfinding':{wayMarks:'u8'}
}
assert(!input.includes('__JoinedTour')&&!input.includes('m04Roost'))
assert(input.indexOf('u8={main:{glyph:')>0&&input.indexOf('u8={main:{glyph:')<entry.start)
;(async()=>{
 const result=await esb.build({absWorkingDir:join(work,'coach'),stdin:{contents:attach,resolveDir:join(work,'coach',dir),loader:'ts'},bundle:true,
  write:false,format:'iife',target:'es2022',minify:true,globalName:'__JoinedTourBuilt',platform:'browser',
  metafile:true,plugins:[{name:'m04-static-imports',setup(b){
    b.onResolve({filter:/.*/},a=>{if(Object.hasOwn(deps,a.path))return {path:a.path,namespace:'externalBinding'}})
    b.onLoad({filter:/.*/,namespace:'externalBinding'},a=>({
     contents:Object.keys(deps[a.path]).map(k=>'export const '+k+'=__JoinedTourImports.'+k).join(';\n')
    }))
  }}]})
 const sources=Object.keys(result.metafile.inputs).filter(k=>!k.startsWith('externalBinding:')&&k!=='<stdin>').sort()
 assert.deepEqual(sources,local.flatMap(n=>['-art.ts','-forge.json','.ts'].map(e=>dir+n+e)).sort())
 assert.equal(result.outputFiles.length,1)
 const compiled=result.outputFiles[0].text
 assert(!/\b(window|localStorage|globalThis|sessionStorage|fetch|performance|requestAnimationFrame|eval|Function|warp)\b/.test(compiled))
 const bindings=Object.values(deps).flatMap(p=>Object.entries(p).map(([a,b])=>a+':'+b))
 const mod='const __JoinedTourFactory=((__JoinedTourImports)=>{'+compiled+'\nreturn __JoinedTourBuilt.attach})({'+bindings.join(',')+'});'
 const next='__JoinedTourFactory('+get(old)+','+[layer,visual,collection].join(',')+')'
 const linked=input.slice(0,entry.start)+mod+input.slice(entry.start,old.start)+next+input.slice(old.end)
 assert.equal(linked.replace(mod,'').replace(next,get(old)),input)
 const after=parseAst(linked)
 assert.equal(after.body.length,body.length+1)
 for(const k of ['m04Roost','m04Bower','m04Windward'])assert.equal(linked.split(k).length,2,k)
 assert.equal(linked.split('ws-land').length,input.split('ws-land').length)
 const candidate=join(work,'runner/web/assets/index-hryKSARD.js')
 fs.writeFileSync(candidate,linked,{flag:'wx',mode:0o600})
 const receipt={method:'Static incremental bundle, no live state changes. Original factory call wrapped exactly once. Source checks in prepare.py.',
   compiler:esb.version,chain,three:sha(threeText),sources,dependencies:Object.fromEntries(Object.entries(deps).map(([m,v])=>[m,Object.keys(v)])),
   sourceAsset:sha(input),resultAsset:sha(linked),addedBytes:Buffer.byteLength(linked)-Buffer.byteLength(input),
   staticModule:sha(mod),unchangedPrefix:sha(input.slice(0,entry.start)),unchangedSuffix:sha(input.slice(old.end)),
   reverseSame:true,factoryCallsReplaced:1}
 fs.writeFileSync(join(work,'link.json'),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'})
})().catch(e=>{console.error(e);process.exitCode=1})
