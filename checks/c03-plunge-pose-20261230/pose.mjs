import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {writeFileSync,readFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
const [apk,three,out]=process.argv.slice(2).map(x=>resolve(x))
const req=createRequire(import.meta.url)
const {PNG}=req('pngjs')
const imp=k=>import(pathToFileURL(join(three,k)))
const T=await imp('build/three.module.js')
const {GLTFLoader}=await imp('examples/jsm/loaders/GLTFLoader.js')
const {MeshoptDecoder}=await imp('examples/jsm/libs/meshopt_decoder.module.js')
assert.equal(T.REVISION,'180')
const sha=x=>createHash('sha256').update(x).digest('hex')
const pack=sha(readFileSync(apk))
assert.equal(pack,'6a990be8405edff03d64217997953863407b9178d3220b8c54fb6941e0e1f723')
const glb=execFileSync('unzip',['-p',apk,'assets/liora.glb'],{maxBuffer:3000000})
assert.equal(sha(glb),'cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826')
globalThis.self=globalThis
globalThis.createImageBitmap=async blob=>PNG.sync.read(Buffer.from(await blob.arrayBuffer()))
globalThis.ProgressEvent??=class{constructor(type,opts){Object.assign(this,{type},opts)}}
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const {scene,animations}=await loader.parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'')
const skin=scene.getObjectByName('Liora'), geo=skin.geometry, bones=skin.skeleton.bones
const {position:pos,skinIndex:ji,skinWeight:jw,uv,color,normal}=geo.attributes
const clip=T.AnimationClip.findByName(animations,'plunge')
const V=T.Vector3
const bone=name=>skin.skeleton.getBoneByName(name)
const center=name=>bone(name).getWorldPosition(new V())
scene.updateMatrixWorld(true)
const blade= bones.indexOf(bone('blade'))
const sword=[]
for(let i=0;i<pos.count;i++)for(let j=0;j<4;j++)if(ji.getComponent(i,j)===blade&&jw.getComponent(i,j)>.9999)sword.push(i)
const bladeInv=skin.skeleton.boneInverses[blade]
const bladePts=sword.map(i=>new V().fromBufferAttribute(pos,i).applyMatrix4(bladeInv))
const mixer=new T.AnimationMixer(scene),action=mixer.clipAction(clip)
action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play()
const poseAt=s=>{action.reset().play();mixer.setTime(s);scene.updateMatrixWorld(true);skin.skeleton.update()}
assert.equal(bones.length,65);assert.equal(animations.length,28);assert.equal(clip.tracks.length,19)
const times=Array.from(clip.tracks[0].times)
assert.equal(times.length,25)
assert(clip.tracks.every(t=>t.times.every((x,i)=>x===times[i])))
const round=x=>+x.toFixed(6),xyz=v=>v.toArray().map(round)
const maxY=Math.max(...bladePts.map(x=>x.y))
const tipIdx=sword.filter((i,k)=>bladePts[k].y>=maxY-1e-6)
assert.equal(tipIdx.length,8)
const deg=a=>180/Math.PI*a,up=new V(0,1,0),down=new V(0,-1,0)
function measure(s,i){
  poseAt(s)
  const h=center('head'),p=center('pelvis'),l=center('foot-1'),r=center('foot1'),b=center('blade')
  const tip=tipIdx.reduce((v,k)=>v.add(skin.getVertexPosition(k,new V())),new V()).multiplyScalar(1/tipIdx.length)
  const dir=tip.clone().sub(b),axis=h.clone().sub(p)
  assert(tip.distanceTo(new V(0,maxY,0).applyMatrix4(bone('blade').matrixWorld))<1e-6)
  const matrices=bones.flatMap(b=>b.matrixWorld.elements)
  assert(matrices.length===65*16 && matrices.every(Number.isFinite))
  return {ms:round(s*1000),head:xyz(h),pelvis:xyz(p),footA:xyz(l),footB:xyz(r),grip:xyz(b),tip:xyz(tip),
      tipUnit:xyz(dir.clone().normalize()),downDegrees:round(deg(dir.angleTo(down))),
      bodyDegrees:round(deg(axis.angleTo(up))),headAboveHigherFoot:round(h.y-Math.max(l.y,r.y)),
      tipBelowGrip:round(b.y-tip.y),tipAboveHigherFoot:round(tip.y-Math.max(l.y,r.y)),
      matrixDigest:sha(JSON.stringify(matrices.map(round)))}
}
const frames=times.map(measure)
const range=(rows,k)=>[Math.min(...rows.map(x=>x[k])),Math.max(...rows.map(x=>x[k]))]
const stats=rows=>Object.fromEntries(['downDegrees','bodyDegrees','headAboveHigherFoot','tipBelowGrip','tipAboveHigherFoot'].map(k=>[k,range(rows,k)]))
const inbetweens=Array.from({length:121},(_,i)=>measure(i*clip.duration/120,i))
const report={apk:pack,glb:sha(glb),three:T.REVISION,bones:bones.length,clips:animations.length,
  faces:geo.index.count/3,tracks:clip.tracks.map(t=>t.name),bladeVertices:sword.length,tipVertices:tipIdx.length,
  tipLocalY:round(maxY),sourceKeys:stats(frames),samplesAt5ms:stats(inbetweens),frames}
if(out)writeFileSync(join(out,'pose.json'),JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify(stats(frames)))
// CPU z-buffer. No changes to the GLB, joints, materials, textures or animation clocks.
const {createCanvas,ImageData,GlobalFonts}=req('@napi-rs/canvas')
GlobalFonts.registerFromPath('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc','CJK')
GlobalFonts.registerFromPath('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc','CJKB')
const tilt=52*Math.PI/180,co=Math.cos(tilt),si=Math.sin(tilt)
const project=([x,y,z])=>[241-(x*co+z*si)*183,450-y*183,x*si-z*co]
const tex=skin.material.map.image
const scale=2,W=560*scale,H=470*scale
function render(sec){
  poseAt(sec)
  const sb=skin.skeleton.boneMatrices
  const buf=new Float32Array(pos.count*11),v=new V()
  for(let i=0,u=0;i<pos.count;i++,u+=11){
    const [x,y,z]=project(skin.getVertexPosition(i,v).toArray())
    buf[u]=x*scale;buf[u+1]=y*scale;buf[u+2]=z
    const nx=normal.getX(i),ny=normal.getY(i),nz=normal.getZ(i)
    let a=0,b=0,c=0
    for(let j=0;j<4;j++){
      const w=jw.getComponent(i,j);if(!w)continue
      const q=ji.getComponent(i,j)*16
      a+=w*(nx*sb[q]+ny*sb[q+4]+nz*sb[q+8])
      b+=w*(nx*sb[q+1]+ny*sb[q+5]+nz*sb[q+9])
      c+=w*(nx*sb[q+2]+ny*sb[q+6]+nz*sb[q+10])
    }
    const len=Math.hypot(a,b,c)||1,front=(a*si-c*co)>=0?1:-1
    const lit=.53+.53*Math.max(0,(a*.34+b*.68-c*.65)*front/len)+.12*(1-Math.abs(a*si-c*co)/len)**2
    buf[u+3]=uv.getX(i);buf[u+4]=uv.getY(i)
    for(let k=0;k<3;k++)buf[u+5+k]=lit*color.getComponent(i,k)
  }
  const depth=new Float32Array(W*H).fill(-Infinity),px=new Uint8ClampedArray(4*W*H)
  const ids=geo.index.array,colors=tex.data
  for(let k=0;k<ids.length;k+=3){
    const a=ids[k]*11,b=ids[k+1]*11,c=ids[k+2]*11
    const x0=buf[a],x1=buf[b],x2=buf[c],y0=buf[a+1],y1=buf[b+1],y2=buf[c+1]
    const dx=x1-x0,dy=y1-y0,ex=x2-x0,ey=y2-y0,det=dx*ey-ex*dy
    if(Math.abs(det)<1e-8)continue
    const xa=Math.max(0,Math.floor(Math.min(x0,x1,x2))),xb=Math.min(W-1,Math.ceil(Math.max(x0,x1,x2)))
    const ya=Math.max(0,Math.floor(Math.min(y0,y1,y2))),yb=Math.min(H-1,Math.ceil(Math.max(y0,y1,y2)))
    for(let y=ya;y<=yb;y++)for(let x=xa;x<=xb;x++){
      const g=((x+.5-x0)*ey-(y+.5-y0)*ex)/det,h=((y+.5-y0)*dx-(x+.5-x0)*dy)/det,f=1-g-h
      if(g<0||h<0||f<0)continue
      const p=y*W+x,z=f*buf[a+2]+g*buf[b+2]+h*buf[c+2]
      if(z<depth[p])continue
      const U=f*buf[a+3]+g*buf[b+3]+h*buf[c+3],V=f*buf[a+4]+g*buf[b+4]+h*buf[c+4]
      const q=4*(Math.min(tex.height-1,Math.max(0,Math.floor(V*tex.height)))*tex.width+Math.min(tex.width-1,Math.max(0,Math.floor(U*tex.width))))
      if(colors[q+3]<255*skin.material.alphaTest)continue
      for(let t=0;t<3;t++){
        const val=f*buf[a+5+t]+g*buf[b+5+t]+h*buf[c+5+t]
        px[p*4+t]=colors[q+t]*Math.max(0,val)**(1/2.2)
      }
      depth[p]=z;px[p*4+3]=255
    }
  }
  const result=createCanvas(W,H)
  result.getContext('2d').putImageData(new ImageData(px,W,H),0,0)
  return result
}
// The overlay is projected from the eight original terminal vertices; it is not a re-aimed weapon.
const page=createCanvas(1728,846),ctx=page.getContext('2d')
const fg='#f1f6ff',muted='#b5cede',gold='#ffd98f',aqua='#80e9dc'
function label(v,x,y,size,col=fg,strong=false,align='left'){
  ctx.fillStyle=col;ctx.font=size+'px '+(strong?'CJKB':'CJK');ctx.textAlign=align;ctx.fillText(v,x,y)
}
function line(x,y,X,Y,col,width=1){
  ctx.strokeStyle=col;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke()
}
ctx.fillStyle='#0e1b2b';ctx.fillRect(0,0,page.width,page.height)
label('C03    /    原始 GLB  ·  下刺姿态',44,65,38,fg,true)
label('离线模型观察    /    非游戏画面',1684,62,25,gold,true,'right')
label('plunge     ·     同一正交视角     ·     未叠加游戏中的翻转、握剑校正或下落位移',45,106,20,muted)
for(const [column,i]of [0,6,18].entries()){
  const ox=24+column*560,oy=202
  const d=frames[i],g=ctx.createLinearGradient(ox,140,ox,735)
  g.addColorStop(0,'#1b3048');g.addColorStop(.68,'#2d4259');g.addColorStop(1,'#16293c')
  ctx.fillStyle=g;ctx.fillRect(ox+6,139,548,593)
  label(String(Math.round(d.ms)).padStart(3,'0')+' ms',ox+28,182,24,aqua,true)
  label('关键帧  '+String(i+1).padStart(2,'0')+' / 25',ox+531,180,17,muted,false,'right')
  ctx.drawImage(render(times[i]),ox,oy,560,470)
  const [tx,ty]=project(d.tip),[bx,by]=project(d.grip)
  ctx.strokeStyle=gold;ctx.lineWidth=2
  ctx.beginPath();ctx.arc(ox+tx,oy+ty,7,0,Math.PI*2);ctx.stroke()
  line(ox+tx+7,oy+ty,ox+tx+49,oy+ty,gold,1.5)
  label('剑尖',ox+tx+57,oy+ty+6,18,gold)
  ctx.strokeStyle=aqua;ctx.beginPath();ctx.arc(ox+bx,oy+by,6,0,Math.PI*2);ctx.stroke()
  line(ox+bx,oy+by-6,ox+bx,oy+by-75,aqua,1.5)
  label('剑骨原点',ox+bx,oy+by-84,17,aqua,false,'center')
  label('头高于脚    '+d.headAboveHigherFoot.toFixed(3)+' m',ox+27,704,19,fg)
  label('剑尖低于原点    '+d.tipBelowGrip.toFixed(3)+' m',ox+530,704,19,fg,false,'right')
}
label('头脚高度取头骨与较高脚骨中心的垂直差。剑方向取剑骨原点至剑尖，和竖直向下方向的夹角为 45.2° 至 47.3°。',42,782,21,fg)
label('原片段内头在上、脚在下。高空旋转由游戏另行控制。',42,819,19,muted)
label('WindStars     /     Mirror K     ·     65 骨    28 动作',1686,818,18,muted,false,'right')
writeFileSync(join(out,'plunge.png'),page.toBuffer('image/png'))
