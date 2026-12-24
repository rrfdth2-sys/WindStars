import * as T from 'three'
import {readFileSync as read} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {json,hash} from './world.mjs'

export function atlas(){
 const dir=process.env.M04D_ATLAS??'../private/atlas'
 const ref=json(join(dir,'survey.json'))
 assert.equal(ref.build.sha256,'72eaf861ab7037f0e7b4f7d47fc77b2d1f3f3343cebc7b6fa0c3bdb29be5e98d')
 const expected={'surface.json':'b0911b8d37a33e49e09a3ff4c9d110f7775010e754053a675cd8799b91e8e46f',
   'below.json':'8183e91f2a7e38d22d307069af0e16e33cf4efe0201bb9243eebbfbc1f070391'}
 const segments=[],hashes={}
 for(const file of ['surface.json','below.json']){
   const bytes=read(join(dir,file));hashes[file]=hash(bytes)
   assert.equal(hashes[file],expected[file])
   for(const [id,row] of Object.entries(JSON.parse(bytes))){
     let s=0,x=0,y=0,z=0,prev
     assert.equal(row.length%4,0)
     for(let i=0;i<row.length;i+=4){
       s+=row[i];x+=row[i+1];y+=row[i+2];z+=row[i+3]
       const p=new T.Vector3(x/10000,y/10000,z/10000)
       if(prev)segments.push({id,s:s/10000,line:new T.Line3(prev,p)})
       prev=p
     }
   }
 }
 const q=new T.Vector3()
 return {hashes,segments:segments.length,gap(p){
   let distance=Infinity,at
   for(const {line,id,s} of segments){
     if(Math.max(line.start.x,line.end.x)<p.x-distance||Math.min(line.start.x,line.end.x)>p.x+distance)continue
     line.closestPointToPoint(p,true,q)
     const d=q.distanceTo(p)
     if(d<distance){distance=d;at={id,s,xyz:q.toArray()}}
   }
   return {distance,at}
 }}
}
