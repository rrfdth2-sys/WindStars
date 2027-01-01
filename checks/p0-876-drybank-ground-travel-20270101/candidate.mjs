// QA-only, no stored world data. Omitting the flag returns exactly the input text.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const sha=s=>createHash('sha256').update(s).digest('hex')
export const stock='0bfea5e22adc5f3ae0429e7d987c87ab01e35a744fb36b76ba938ec8852dc639'
export const candidate='dd54a82a34a9672e9b0f6d391a13308207dd77b748c593d74376f10f8a97655a'
// Six immutable angular offsets per cold update, never a cache of cells, samples or masks.
function ws876Petals(sin,cos,pi){
 const a=[]
 for(let j=0;j<6;j++){
  const u=j*pi/3
  a.push([cos(u-.37)*.095,sin(u-.37)*.095,sin(u)*.04,cos(u+.37)*.095,sin(u+.37)*.095])
 }
 return a
}
// Input is one accepted root. Arithmetic order within every component and all RNG draws are original.
function ws876Cluster(x,z,y,rand,pos,cols,sway,fan,sin,cos){
 const size=.164+rand()*.255,light=rand()*.32
 const r=.32+light,g=.64+light*.59,b=.26+light*.2
 const r1=r*.57,g1=g*.57,b1=b*.57,r2=r*.68,g2=g*.68,b2=b*.68,r3=r*1.14,g3=g*1.14,b3=b*1.14,base=y-.075
 for(let j=0;j<4;j++){
  const u=rand()*6,dx=cos(u),dz=sin(u),X=x+dx*.13,Z=z+dz*.13,h=size*(rand()*.6+.55)
  pos.push(X-.022,base,Z,X+.022,base,Z+.037,X+dx*h*.58,y+h,Z+dz*h*.58)
  cols.push(r1,g1,b1,r2,g2,b2,r3,g3,b3)
  sway.push(0,0,h*2)
 }
 if(rand()<.071+.15*sin(x*.65)*sin(z*.8)){
  const h=size+.16,c=rand()<.36?[1,.98,.84]:sin(x*1.32+z*.48)>0?[1,.64,.25]:[.66,.61,1.2]
  const R=c[0]*1.1,G=c[1]*1.1,B=c[2]*1.1,Y=y+h
  for(let j=0;j<6;j++){
   const a=fan[j],Y1=Y+.045+a[2]
   pos.push(x,Y,z,x+a[0],Y1,z+a[1],x+a[3],Y1,z+a[4])
   cols.push(1,.76,.21,R,G,B,R,G,B)
   sway.push(1,1,1)
  }
  pos.push(x-.012,y,z,x+.012,y,z,x,Y,z)
  cols.push(.3,.5,.1,.3,.6,.1,.6,.8,.3)
  sway.push(0,0,1)
 }
}
function ws876Use(x,z,q,y,tiles){
 return q===2&&Number.isFinite(y)&&y<0&&Number.isFinite(x)&&Number.isFinite(z)&&tiles.size===49&&
        !tiles.has(Math.floor(x/10)+','+Math.floor(z/10))
}
export {ws876Use as select}
export function patch(input,enabled=false){
 if(!enabled)return input
 assert.equal(sha(input),stock)
 assert(!input.includes('ws876'))
 function edit(k,v){
  const i=input.indexOf(k)
  assert(i>0&&i===input.lastIndexOf(k),k)
  input=input.slice(0,i)+v+input.slice(i+k.length)
 }
 const tile='function u(s,i){let a=s*51421+i*7331^431;'
 edit(tile,'function u(s,i,ws876Fan){let a=s*51421+i*7331^431;')
 const key='f?.root(x,v,M);let y=.164+d()*.255,k=d()*.32;'
 edit(key,'if(ws876Fan&&!f){ws876Cluster(x,v,M,d,r,h,c,ws876Fan,ul,ml);continue}'+key)
 const gate='o?.(s,i,a,d,r);let h=Math.min(4,a+1),c=new Set;'
 edit(gate,gate+'const ws876Choice=ws876Use(s,i,a,d,t)?ws876Petals(ul,ml,Fl):null;')
 edit('t.has(m)||t.set(m,u(g,w))','t.has(m)||t.set(m,u(g,w,ws876Choice))')
 const defs=[ws876Petals,ws876Cluster,ws876Use].map(f=>f.toString().replaceAll('\r\n','\n')).join('\n')
 edit('function ff(n){','function ff(n){\n'+defs+'\n')
 assert.equal(sha(input),candidate)
 return input
}
