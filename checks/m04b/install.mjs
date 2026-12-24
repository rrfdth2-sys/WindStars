// Copy only into a new private project; never update a live work tree.
import {cpSync,existsSync,mkdirSync,readFileSync as read,realpathSync,symlinkSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve,join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const [recovery,output]=process.argv.slice(2)
assert(recovery&&output&&!existsSync(output),'node checks/m04b/install.mjs PINNED_RECOVERY NEW_PRIVATE_DIRECTORY')
const root=fileURLToPath(new URL('../../',import.meta.url)),source=join(recovery,'review/source-c03-region-r8-yard-occupancy')
const check=join(root,'checks/m04b'),manifest=JSON.parse(read(join(check,'install.json'))),patch=join(check,'hooks.patch')
const digest=p=>createHash('sha256').update(read(p)).digest('hex')
assert.equal(digest(patch),manifest.patchSHA256)
for(const [p,h] of Object.entries(manifest.baselinePins))assert.equal(digest(join(source,p)),h,p)
for(const [p,h] of Object.entries(manifest.overlay)){
 assert.match(p,/^(?:src\/cartography|studio\/(?:examples|forge)|tests|tools)\/m04b-[a-z0-9.-]+$/)
 assert(!existsSync(join(source,p)));assert.equal(digest(join(root,p)),h,p)
}
mkdirSync(output,{mode:0o700})
const clone=(from,to)=>cpSync(from,to,{recursive:true,force:false,errorOnExist:true})
for(const name of ['src','studio','tools','tests','checks','AGENTS.md','README.md','index.html','package.json','package-lock.json',
 'tsconfig.json','vite.config.ts','vite.m02-world.config.ts'])clone(join(source,name),join(output,name))
for(const p of Object.keys(manifest.overlay))clone(join(root,p),join(output,p))
for(const op of [['--check'],[]])execFileSync('git',['apply',...op,patch],{cwd:resolve(output)})
symlinkSync(realpathSync(join(source,'node_modules')),join(output,'node_modules'),'dir')
console.log('Isolated copy prepared. Set the source root and run the checks from the new directory.')
