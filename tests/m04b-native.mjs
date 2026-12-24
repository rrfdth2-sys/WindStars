import {boot} from './m04b-host.mjs'
import {writeFileSync as write,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const [root,out,mode='off',atlas]=process.argv.slice(2)
assert(root&&out&&!existsSync(out)&&['off','atrium','paired'].includes(mode),'need RECOVERY FRESH_OUTPUT off|atrium|paired [ATLAS_DATA]')
const result=await boot(root,'tests/m04b-native.ts')
write(out,JSON.stringify(result,null,2)+'\n',{flag:'wx'})
console.log(JSON.stringify({mode,host:result.host,walk:result.walk,views:result.views?.poses?.length},null,2))
