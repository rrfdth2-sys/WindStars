// Compare unedited WebGL readbacks and the decoded complete browser surface.
import {readFileSync as read} from 'node:fs'
import {resolve,join} from 'node:path'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const [src,left,right]=process.argv.slice(2).map(x=>resolve(x))
const {createCanvas,loadImage}=createRequire(join(src,'package.json'))('@napi-rs/canvas')
const sha=x=>createHash('sha256').update(x).digest('hex')
const [a,b]=[left,right].map(x=>JSON.parse(read(join(x,'report.json'))))
assert(a.status==='CAPTURED'&&b.status==='CAPTURED'&&a.mode===b.mode)
assert.deepEqual(Object.keys(a.shots),Object.keys(b.shots))
async function pixels(path,item,tag,ext){
 const bytes=read(join(path,tag+'.'+ext))
 assert.equal(sha(bytes),item[ext])
 if(ext==='rgba'){
  assert.equal(bytes.length,item.width*item.height*4)
  return bytes
 }
 const image=await loadImage(bytes)
 assert.equal(image.width,item.width);assert.equal(image.height,item.height)
 const canvas=createCanvas(image.width,image.height)
 const ctx=canvas.getContext('2d')
 ctx.drawImage(image,0,0)
 return ctx.getImageData(0,0,image.width,image.height).data
}
function compare(one,two){
 assert.equal(one.length,two.length)
 const n=one.length/4
 const shades=new Set(),box=[844,390,-1,-1]
 let changed=0,max=0,total=0,overOne=0,overFour=0
 for(let j=0;j<one.length;j+=4){
  const d=Math.max(...[0,1,2,3].map(i=>Math.abs(one[j+i]-two[j+i])))
  if(shades.size<4096)shades.add((one[j]<<16)|(one[j+1]<<8)|one[j+2])
  if(!d)continue
  changed++;max=Math.max(max,d);total+=d
  if(d>1)overOne++
  if(d>4)overFour++
  const x=(j/4)%844,y=Math.floor(j/4/844)
  box[0]=Math.min(box[0],x);box[1]=Math.min(box[1],y);box[2]=Math.max(box[2],x);box[3]=Math.max(box[3],y)
 }
 assert(shades.size>=256,'empty or flat image')
 return {n,changed,max,overOne,overFour,meanMaxChannel:total/n,region:changed?box:null,colorLowerBound:shades.size}
}
const result={}
for(const tag of Object.keys(a.shots)){
 const first=a.shots[tag],second=b.shots[tag]
 assert.equal(first.n,second.n)
 assert.deepEqual([first.width,first.height,second.width,second.height],[844,390,844,390])
 const p={step:first.n}
 for(const ext of ['rgba','png']){
  const one=await pixels(left,first,tag,ext),two=await pixels(right,second,tag,ext)
  p[ext]={hashes:[first[ext],second[ext]],...compare(one,two)}
 }
 result[tag]=p
}
assert(new Set(Object.values(a.shots).map(q=>q.rgba)).size>1)
console.log(JSON.stringify(result))
