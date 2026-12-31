// Read only: inspect the five actual TypeScript closures from the sealed archive, never execute the game or mutate a save.
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const sha=d=>createHash('sha256').update(d).digest('hex')
const bin=process.argv[2]
assert.equal(sha(fs.readFileSync(bin)),'3ae902c92cc44dace175c0e69e13a4b0899f6983c6121d76b9ab8dd5795e7675')
const ts=createRequire(import.meta.url)(bin)
const input=JSON.parse(fs.readFileSync(0,'utf8'))
const tree=(k)=>{const x=ts.createSourceFile(k+'.ts',input[k],ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);assert.equal(x.parseDiagnostics.length,0);return x}
const line=n=>1+n.getSourceFile().getLineAndCharacterOfPosition(n.getStart()).line
const visit=(n,cb)=>{cb(n);ts.forEachChild(n,k=>visit(k,cb))}
const tests=[
 ['roost','L0','seen','owls','月耳菌上的夜哨','沿林径看双鸮','再看林鸮','结束观鸮指引'],
 ['windward','L+1','recorded','windward','风写在松梢','沿金环看偃松','重访风栖坡','结束风栖坡指引'],
 ['cascade','L-2','stamped','dew','一滴过双檐','沿北壁寻露','再访双檐','结束寻露指引'],
 ['aerie','L+2','stamped','aerie','云环逐隼','看金隼穿环','重访云环','结束观隼指引'],
 ['brook','L0','recorded','brook','芦汀见鹿','去溪边观鹿','重访芦汀','结束观鹿指引']
]
const journal={}
const fields=['stars','visits','quests','unlocked','items','enabled']
const blocked=new Set([...fields,'book','save','saveBook','SaveBook','record','getItem','setItem','removeItem','indexedDB','localStorage','sessionStorage','persist','migrate','unlock','dispatchEvent','fetch','postMessage'])
for(const [key,level,flag,snapshot,title,start,again,cancel] of tests){
 const t=tree(key),text=input[key]
 const fn='make'+key[0].toUpperCase()+key.slice(1)
 const factory=t.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name.text===fn)
 assert(factory&&input.tea.includes(fn+'('))
 const version='已收录 · '+title
 const all=[version,start,again,cancel]
 for(const token of [...all,level])assert(text.includes(token),key+' '+token)
 const init=[],writes=[],hits=[],refs=[]
 let snap=false,when
 visit(t,n=>{
  if(ts.isIdentifier(n)&&blocked.has(n.text))hits.push({name:n.text,line:line(n)})
  if(ts.isVariableDeclaration(n)&&n.name.getText()===flag){
   assert(n.parent.parent.parent===factory.body&&n.initializer.kind===ts.SyntaxKind.FalseKeyword)
   init.push(line(n))
  }
  if(ts.isBinaryExpression(n)&&n.left.getText()===flag&&n.operatorToken.kind===ts.SyntaxKind.EqualsToken){
   assert(n.right.kind===ts.SyntaxKind.TrueKeyword)
   let cond=n.parent;while(cond&&!ts.isIfStatement(cond))cond=cond.parent
   assert(cond)
   let step=cond;while(step&&!ts.isFunctionDeclaration(step))step=step.parent
   assert(step.name.text==='step')
   when=cond.expression.getText()
   writes.push(line(n))
  }
  if(ts.isIdentifier(n)&&n.text===flag)refs.push(line(n))
  if(ts.isPropertyAssignment(n)&&n.name.getText()==='snapshot'){
   assert(n.initializer.getText().includes(flag+'?')&&n.initializer.getText().includes(snapshot+':true'))
   snap=true
  }
 })
 assert.equal(init.length,1);assert.equal(writes.length,1);assert.equal(hits.length,0,key+' direct state access')
 assert(snap&&when&&/(?:steady|still|rest)/.test(when))
 assert(/prior\.clear\(\)/.test(text)&&!factory.parameters.some(p=>blocked.has(p.name.getText())))
 journal[key]={level,stamp:version,start,again,cancel,flag,snapshot,declaredFalse:init[0],setTrue:writes[0],referenceLines:refs,
  completionConditionSHA:sha(when),factoryLocal:true,writesInsideStep:1,explicitRewardOrStorageIdentifiers:hits}
}
const save=tree('save'),type=save.statements.find(n=>ts.isTypeAliasDeclaration(n)&&n.name.text==='Save')
const schema=type.type.members.map(k=>k.name.getText())
assert.deepEqual(schema,['worldId','saveSchemaVersion','unlocked','stars','quests','visits','items','enabled','position','clock','prefs'])
const saveOp=save.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='record')
assert(saveOp.getText().includes('if (array.includes(id)) return false;')&&saveOp.getText().includes('array.push(id)'))
const world=tree('world')
let mark
visit(world,n=>{
 if(ts.isIfStatement(n)&&/record\(this\.save\.visits,\s*marker.id\)/.test(n.expression.getText())){
  assert(n.expression.getText().includes('this.layer(p) === marker.layer')&&n.thenStatement.getText().includes('this.persist()'))
  mark=line(n)
 }
})
assert(mark&&input.hooks.includes('m04tour.menu(')&&input.hooks.includes('m04tour.observe('))
assert(input.hooks.includes('m04tour.step(')&&input.hooks.includes('!rail?.busy()')&&input.hooks.includes('m04tour.pause()'))
console.log(JSON.stringify({scope:'Static per-file verification of five guide modules and separate v2 marker save call. Does not demonstrate device or browser execution.',
 typescript:ts.version,journal,save:{schema,uniqueRecordLine:line(saveOp),worldMarkerIfLine:mark,progress:fields},
 hooks:{step:true,observe:true,menu:true,pause:true},checkedIdentifiers:[...blocked].sort()}))
