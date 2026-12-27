// Read the four pinned sources. No writes to inputs, no shared source inodes.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,existsSync,mkdirSync,symlinkSync,readdirSync,realpathSync,lstatSync} from 'node:fs'
import {join,dirname,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {execFileSync as exec} from 'node:child_process'
process.umask(0o077)
const [k,on,m,c,d,t,rec,out]=process.argv.slice(2,10).map(x=>resolve(x)),mode=process.argv[10]??'off'
assert(out&&['off','unified'].includes(mode)&&!existsSync(out),'CHECKS57 ON69 M04_07 AR3_CHECKS PRIVATE_D M02_50 REC NEW [unified]')
const digest=b=>createHash('sha256').update(b).digest('hex')
function pinned(f,h){const b=read(f);assert.equal(digest(b),h,f);return b}
pinned(join(k,'inputs.mjs'),'a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262')
pinned(join(k,'pinned.json'),'c168483b2b0ac7733885117bda3f25fcf459b9ca4cbc7efa6044ce7b0dd69a30')
const {source,baseEnv,webInventory,recovery,save}=await import(pathToFileURL(join(k,'inputs.mjs')))
const recipe=JSON.parse(pinned(join(on,'recipe.json'),'ddb196216162d709f2f1c582aaf5440b42f73c7e8ad45ac09856a6d355d5d519'))
const base=join(on,'coach'),ref=source(base),web=webInventory(join(on,'web-coach'))
assert.equal(ref.count,849)
assert.equal(ref.sha256,'87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f')
assert.deepEqual(ref.files,JSON.parse(pinned(join(on,'source.manifest.json'),'d774f45de7612caf63c8d24f0504d4f0f597d2fe883bd5d9c9a75b3f1866068b')))
assert.equal(Object.keys(recipe.flags).length,34)
assert.equal(web.manifest.files,100)
assert.equal(web.manifest.sha256,'809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a')
recovery(rec)
const tour=JSON.parse(pinned(join(m,'stage.json'),'9327af10994786ec1e39e64b2746f8c9df527afac0892b8cd95bfcf50dc947b1'))
const art=JSON.parse(pinned(join(c,'source-D69.json'),'6c03b4ff240d7eee1c59eb7faeb45298c4657efd53537ca792026c086981ae59'))
const board=JSON.parse(pinned(join(t,'audit.json'),'f6c42a8d9475f7fe32441df27f6acdbc5c514f9e1c19c6c37ee7208b97286514'))
const mpatch=join(m,'tour-on-69.patch'),tpatch=join(t,'50-entry.patch')
for(const [f,h] of [[mpatch,tour.patch],[tpatch,board.patch],[join(d,'liora.glb'),art.model.after],[join(on,'web-coach/liora.glb'),art.model.before]])pinned(f,h)
assert.equal(art.variant,'D')
assert.equal(tour.base,art.host)
const deltas=[...tour.changed,...art.beforeAfter.map(({name,before,after})=>({file:name,before,after})),{file:board.changes[0],before:board.targetBefore,after:board.targetAfter}]
assert.equal(new Set(deltas.map(x=>x.file)).size,10)
for(const {file,before} of deltas)assert.equal(ref.files[file]??null,before,file)
for(const [name,h] of Object.entries(art.preserved))assert.equal(ref.files[name],h)
const root=join(out,'coach'),restore=join(out,'restore')
mkdirSync(out);mkdirSync(root)
for(const [file,h] of Object.entries(ref.files)){
 const f=join(root,file);mkdirSync(dirname(f),{recursive:true});write(f,pinned(join(base,file),h),{flag:'wx'})
 assert.equal(lstatSync(f).nlink,1)
}
mkdirSync(join(root,'node_modules'))
for(const p of readdirSync(join(base,'node_modules')).filter(p=>!p.startsWith('.')))symlinkSync(realpathSync(join(base,'node_modules',p)),join(root,'node_modules',p),'dir')
const table={M04:tour.changed,D:deltas.slice(7,9),M02:deltas.slice(-1)}
const prior={M04:tour.candidate,D:art.sourceDigest,M02:board.candidate}
const trail=[]
function apply(group,back=false){
 const patch={M04:mpatch,M02:tpatch}[group]
 if(patch){
  const args=['apply',...(back?['--reverse']:[])]
  const options={cwd:root,env:baseEnv()}
  exec('git',[...args,'--check',patch],options);exec('git',[...args,patch],options)
 }else{
  for(const {file,before,after} of table.D){
   const f=join(root,file);assert.equal(lstatSync(f).nlink,1);pinned(f,back?after:before)
   write(f,pinned(join(back?base:join(d,'source'),file),back?before:after))
  }
 }
 const obs=source(root)
 for(const {file,before,after} of table[group])assert.equal(obs.files[file]??null,back?before:after,file)
 trail.push({op:(back?'-':'+')+group,files:obs.count,sha256:obs.sha256})
 return obs
}
for(const key of Object.keys(table)){
 assert.equal(apply(key).sha256,prior[key])
 assert.deepEqual(apply(key,true),ref)
}
const forward=()=>{apply('M04');apply('D');return apply('M02')}
const candidate=forward()
assert.equal(candidate.count,852)
const expected={...ref.files}
for(const x of deltas)expected[x.file]=x.after
assert.deepEqual(candidate.files,expected)
apply('M02',true);apply('D',true);assert.deepEqual(apply('M04',true),ref)
mkdirSync(restore)
for(const file of Object.keys(ref.files)){
 const f=join(restore,file);mkdirSync(dirname(f),{recursive:true})
 write(f,read(join(root,file)),{flag:'wx'})
}
assert.deepEqual(source(restore),ref)
if(mode==='unified')assert.deepEqual(forward(),candidate)
const final=source(root)
assert.deepEqual(source(base),ref)
assert.deepEqual(webInventory(join(on,'web-coach')),web)
const proof={mode,host:art.host,tour:'ba34c3c5d2f49fc4c7e56c36e925fa7724d35d66',D:'a19ea4ae877b9905ca404e7cfecbafed2573d068',Dreadback:'61ef4cddedbc843517e1d77a975d274d08208d40',step:'28563111c9b56eea45d78a9512693da98a22d301',
 original:ref.sha256,originalWeb:web.manifest,baseFlags:34,trail,deltas,unchanged:842,files:final.count,candidate:final.sha256,allowListExact:true,model:mode==='unified'?art.model.after:art.model.before,
 preserved:art.preserved,reverse:source(restore).sha256,linksToOtherSources:0}
save(join(out,'stage.json'),proof)
pinned(join(m,'build.mjs'),'9edf4c1f8d2651acb991cf89922448937ee1927cf45cda0f44943a3a9c95f0dc')
exec(process.execPath,[join(m,'build.mjs'),k,on,out,rec,join(out,'raw'),...(mode==='unified'?['tour']:[])],{env:baseEnv(),stdio:'inherit'})
assert.deepEqual(source(root),final)
assert.deepEqual(source(base),ref)

