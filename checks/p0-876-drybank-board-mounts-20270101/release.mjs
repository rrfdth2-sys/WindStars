// Original delivered 876. Bind the exact source tree and the full private offline Web manifest at preparation.
import {readFileSync as read,readdirSync,lstatSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {digest,source,bind} from './bind.mjs'
export const original='0bfea5e22adc5f3ae0429e7d987c87ab01e35a744fb36b76ba938ec8852dc639'
export const manifest='574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee'
export function closure(tree,dir){
 const names=[]
 const walk=sub=>{
  for(const name of readdirSync(join(tree,sub))){
   if(sub===''&&name==='node_modules')continue
   const file=join(sub,name),stat=lstatSync(join(tree,file))
   assert(!stat.isSymbolicLink())
   if(stat.isDirectory())walk(file)
   else {assert(stat.isFile());names.push(file)}
  }
 }
 walk('');assert.equal(names.length,876)
 const h=createHash('sha256')
 for(const n of names.sort())h.update(n+'\0').update(read(join(tree,n))).update('\0')
 assert.equal(h.digest('hex'),source)
 const web=join(dir,'web')
 assert.equal(digest(read(join(dir,'play.mjs'))),'24ac29280b68077f01d4e621daecaa17e1d00527f40514b65349ecbab313cb50')
 const files=readdirSync(web,{recursive:true}).sort().flatMap(name=>{
  const p=join(web,name),s=lstatSync(p);assert(!s.isSymbolicLink())
  return s.isFile()?[{name,bytes:s.size,sha256:digest(read(p))}]:[]
 })
 assert.equal(files.length,101)
 assert.equal(digest(JSON.stringify(files)),manifest)
 assert.equal(files.find(k=>/^assets\/index-.*\.js$/.test(k.name)).sha256,original)
 const contract=digest(JSON.stringify([bind(tree),original,manifest,'876-local-1']))
 return {contract,original,manifest}
}
