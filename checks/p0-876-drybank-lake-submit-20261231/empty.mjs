// QA-only construction guard. The Vite adapter is OFF unless explicitly enabled.
// Never changes tile membership, IDs, RNG, positions, indices or per-frame draw ranges.
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const input={
 'nature.ts':['5ce21918696aca8422e0d498dc2676e6870dda8907fb4727cb5fea0c511c7e86','mesh','material',['position','tint','sway'],false],
 'eco.ts':['1d28d433fb2a6cb27328d5bee877c16f45e47a5f626b7cdd6fb379b482ab0c62','m','shader',['position','shade','softness'],true]
}
export function installEmptyGuard(original,enabled=false){
 if(enabled!==true)return original
 const base=original.probe,seen=new Set()
 return {probe:{...base,transform(code,id,...etc){
  const name=Object.keys(input).find(n=>resolve('src',n)===id)
  if(!name)return base.transform.call(this,code,id,...etc)
  assert(!seen.has(name));seen.add(name)
  const [hash,key,material,attrs,indexed]=input[name]
  assert.equal(createHash('sha256').update(code).digest('hex'),hash,name)
  const needle='    let '+key+' = new T.Mesh(g, '+material+');'
  assert.equal(code.split(needle).length,2)
  const empty=attrs.map(x=>'g.attributes.'+x+'.count === 0').join(' && ')
  const index=indexed?'g.index !== null && g.index.count === 0':'g.index === null'
  return code.replace(needle,needle+'\n    if ('+empty+' && '+index+') '+key+'.visible = false;')
 }},verify(){original.verify();assert.equal(seen.size,2)}}
}
