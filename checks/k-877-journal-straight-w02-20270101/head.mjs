// W02. Verify the adjacent 877 directory before loading its bundled runtime.
// No server, desktop save port, external dependencies, GPU request or S1 hooks.
import assert from 'node:assert/strict'
import {readFileSync as read,lstatSync,readdirSync,mkdirSync,existsSync} from 'node:fs'
import {lstat,readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {inflateSync} from 'node:zlib'
import {createRequire} from 'node:module'
import {homedir} from 'node:os'
import {dirname,extname,join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
const here=fileURLToPath(import.meta.url),side=dirname(here)
export const root=join(dirname(side),'WindStars-Journal-Straight-20270101')
export const entry='https://appassets.androidplatform.net/index.html'
export const expected='@OUTPUT@'
const fingerprint='@SELF@'
const hash=b=>createHash('sha256').update(b).digest('hex')
const receipt=(list)=>hash(JSON.stringify(list.map(({name,bytes,sha256})=>({name,bytes,sha256})).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)))
function file(path,digest){
  const st=lstatSync(path)
  assert(st.isFile()&&!st.isSymbolicLink()&&st.size>0&&st.size<=40000000,'缺失、链接或不支持的文件')
  const data=read(path)
  assert.equal(hash(data),digest,'文件不属于指定 877 版本，请重新核对目录')
  return data
}
function dir(folder){
  const st=lstatSync(folder)
  assert(st.isDirectory()&&!st.isSymbolicLink(),'请选择真实目录')
}
function ensure(parent,names){
  if(!existsSync(parent))mkdirSync(parent,{recursive:true,mode:0o700})
  dir(parent)
  let folder=parent
  for(const name of names){
    folder=join(folder,name)
    if(!existsSync(folder))mkdirSync(folder,{mode:0o700})
    dir(folder)
  }
  return folder
}
function unpack(src,program,size){
  const out=Buffer.alloc(size)
  let ptr=0,offset=0
  for(const [literal,skip,n]of program){
    assert(Number.isSafeInteger(skip)&&skip>=0&&Number.isSafeInteger(n)&&n>=0)
    const b=Buffer.from(literal,'base64')
    offset+=skip
    assert(ptr+b.length+n<=size&&offset+n<=src.length)
    b.copy(out,ptr);ptr+=b.length
    if(n)src.copy(out,ptr,offset,offset+n)
    ptr+=n;offset+=n
  }
  assert.equal(ptr,size)
  return out
}
export function inventory(){
  dir(side)
  assert.equal(hash(read(here,'utf8').replace(fingerprint,'0'.repeat(64))),fingerprint,'W02 启动器校验失败')
  for(const [name,digest]of Object.entries(@LOCKS@))file(join(side,name),digest)
  const pins=JSON.parse(file(join(side,'identity.json'),'@IDENTITY@'))
  const delta=JSON.parse(inflateSync(file(join(side,'web.delta'),pins.delta),{maxOutputLength:3000000}))
  assert.equal(Object.keys(delta).length,pins.changed)
  dir(root)
  const sums=file(join(root,'SHA256SUMS'),pins.manifestSHA).toString('utf8')
  const known=new Map(sums.trimEnd().split('\n').map(row=>[row.slice(66),row.slice(0,64)]))
  assert.equal(known.size,122)
  for(const [k,v]of Object.entries(pins.required)){
    assert.equal(known.get(k),v)
    file(join(root,k),v)
  }
  function scan(group){
    const rows=[]
    function walk(prefix){
      const folder=join(root,group,prefix)
      dir(folder)
      for(const name of readdirSync(folder)){
        const key=prefix+name,path=join(folder,name)
        if(lstatSync(path).isDirectory()){
          assert([...known.keys()].some(k=>k.startsWith(group+'/'+key+'/')),'目录有未核准内容')
          walk(key+'/')
        }else{
          const sha256=known.get(group+'/'+key)
          assert(sha256,'目录有未核准文件')
          rows.push({name:key,bytes:file(path,sha256).length,sha256})
        }
      }
    }
    walk('')
    return rows
  }
  const pc=scan('web'),runtime=scan('runtime')
  assert.equal(pc.length,101);assert.equal(runtime.length,17)
  assert.equal(receipt(pc),pins.raw)
  assert.equal(receipt(runtime),pins.runtime)
  const art=pc.filter(f=>f.name!=='index.html'&&!f.name.startsWith('assets/'))
  assert.equal(art.length,70);assert.equal(receipt(art),pins.art)
  assert.equal(receipt(pins.target),expected);assert.equal(pins.target.length,101)
  const stock=new Map(pc.map(f=>[f.name,f])),changed=new Map()
  for(const f of pins.target){
    if(!Object.hasOwn(delta,f.name)){
      assert.deepEqual(stock.get(f.name),f)
      continue
    }
    const [input,ops]=delta[f.name]
    assert(f.name==='index.html'||f.name.startsWith('assets/'))
    const source=stock.get(input)
    assert(source&&Number.isSafeInteger(f.bytes)&&f.bytes>0&&f.bytes<=4000000)
    const bytes=unpack(file(join(root,'web',input),source.sha256),ops,f.bytes)
    assert.equal(hash(bytes),f.sha256,'W02 诊断入口还原失败')
    changed.set(f.name,bytes)
  }
  assert.equal(changed.size,16)
  const listing=new Map(pins.target.map(f=>['/'+f.name,f]))
  assert.equal(listing.size,101)
  function body(path){
    const f=listing.get(path)
    if(!f)return null
    const b=changed.get(f.name)??file(join(root,'web',f.name),f.sha256)
    assert.equal(hash(b),f.sha256)
    return b
  }
  return {body,pins}
}
