import * as T from "three";
import { GLTFLoader } from "/three/loaders/GLTFLoader.js";
const text=(n,value)=>{n.textContent=value;return n};
const by=id=>document.getElementById(id);
const canvas=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
canvas.setSize(320,320,false);
canvas.outputColorSpace=T.SRGBColorSpace;
canvas.toneMapping=T.NeutralToneMapping;
canvas.setClearColor(0,0);
by("preview").replaceChildren(canvas.domElement);
const scene=new T.Scene();
scene.add(new T.HemisphereLight(0xf2f6ff,0xa39381, 1.10));
const key=new T.DirectionalLight(0xfff3e4,1.45);
key.position.set(4,5,3);scene.add(key);
const fill=new T.DirectionalLight(0xd9edff,.44);
fill.position.set(-4,3,-5);scene.add(fill);
const camera=new T.OrthographicCamera(-1,1,1,-1,.01,30);
const loader=new GLTFLoader();
let shown=null,cursorAngle=.72,active=null;
const data2d=document.createElement("canvas");
const dc=data2d.getContext("2d",{willReadFrequently:true});
function dispose(){
 if(!shown)return;
 const releases=new Set(),images=new Set();
 shown.traverse(o=>{
  if(o.geometry)releases.add(o.geometry);
  for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){
   releases.add(m);
   for(const v of Object.values(m))if(v?.isTexture){
    releases.add(v);
    if(v.image?.close)images.add(v.image);
   }
  }
 });
 scene.remove(shown);
 for(const r of releases)r.dispose();
 for(const image of images)image.close();
 shown=null;
}
async function object(row,path=row.preview.path){
 dispose();
 const loaded=(await (typeof path==="string"
  ? loader.loadAsync("/stage/"+path)
  : loader.parseAsync(path,"/"))).scene;
 loaded.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(loaded,true);
 const dims=box.getSize(new T.Vector3()).toArray();
 if(dims.some(v=>!Number.isFinite(v))||box.isEmpty())throw Error("无实际可见几何体");
 const max=Math.max(...dims);
 if(dims.some((v,i)=>Math.abs(v-row.bounds.size[i])>Math.max(0.0003,max*.00006)))
  throw Error("计算边界与实际 WebGL 几何不符 "+row.id);
 const pivot=box.getCenter(new T.Vector3());
 const wrapper=new T.Group();
 wrapper.add(loaded);
 loaded.position.sub(pivot);
 wrapper.scale.setScalar(1.55/max);
 const fit=Math.max(1.02,Math.hypot(...dims)/max*.90);
 camera.left=camera.bottom=-fit;
 camera.right=camera.top=fit;
 camera.updateProjectionMatrix();
 scene.add(wrapper);
 shown=wrapper;
 let geometryTriangles=0;
 wrapper.traverse(o=>{
  if(o.isMesh && o.geometry){
   geometryTriangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
  }
 });
 return {dims,geometryTriangles};
}
function draw(a){
 camera.position.set(Math.sin(a)*4,2.25,Math.cos(a)*4);
 camera.lookAt(0,0,0);
 canvas.render(scene,camera);
}
function picture(n){
 data2d.width=n;data2d.height=n;
 dc.drawImage(canvas.domElement,0,0,n,n);
 const p=dc.getImageData(0,0,n,n).data;
 let count=0;let rgba=[0,0,0],left=n,right=0,top=n,bottom=0;
 for(let i=0;i<p.length;i+=4)if(p[i+3]>20){
  count++;for(let c=0;c<3;c++)rgba[c]+=p[i+c];
  const x=i/4%n,y=Math.floor(i/4/n);left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
 }
 return {pixels:count,color:rgba.map(v=>Math.round(v/(count||1))),box:[left,top,right,bottom],
         webp:data2d.toDataURL("image/webp",.86).split(",")[1]};
}
let db=[];
const thumbPath=row=>"/thumb/"+row.preview.path.slice(7,-5)+".webp";
function refresh(){
 const query=by("q").value.normalize("NFKC").trim().toLowerCase().split(/\s+/).filter(Boolean);
 const category=by("group").value;
 const values=db.filter(r=>(!category||r.category===category)&&
  query.every(s=>[r.id,r.titleZh,r.category,...r.tags].join(" ").normalize("NFKC").toLowerCase().includes(s)));
 text(by("count"),values.length+" 项匹配 · "+db.length+" 项已规范化 · 仅开发端（显示前 60 项）");
 const grid=by("results");grid.replaceChildren();
 for(const row of values.slice(0,60)){
  const b=document.createElement("button");b.className="item";b.dataset.asset=row.id;
  const img=document.createElement("img");img.loading="lazy";img.alt="";
  img.onerror=()=>img.remove();img.src=thumbPath(row);
  b.append(img,text(document.createElement("strong"),row.name),text(document.createElement("span"),row.category+" · "+row.triangles+" 面"));
  b.addEventListener("click",async()=>{
   grid.querySelector("[aria-current=true]")?.removeAttribute("aria-current");b.setAttribute("aria-current","true");
   try{await object(row);active=row.id;cursorAngle=.72;draw(cursorAngle);
    text(by("title"),row.titleZh);
    text(by("details"),[
     row.id,"授权："+row.license+"（许可不等于此项目批准）","技术：模型可读；美术：待审；运行准入：否",
     "边界："+row.bounds.size.join(" × ")+" glTF 名义米",row.triangles+" 三角面 / "+row.primitiveDraws+" primitive",
     "碰撞建议："+row.collision.kind,"来源 SHA-256："+row.sourceSha256,
    ].join("\n"));
   }catch(e){text(by("details"),e.message);}
  });grid.append(b);
 }
}
let drag;
canvas.domElement.onpointerdown=e=>{drag=e.clientX;canvas.domElement.setPointerCapture(e.pointerId);};
canvas.domElement.onpointerup=()=>{drag=undefined;};
canvas.domElement.onpointercancel=()=>{drag=undefined;};
canvas.domElement.onpointermove=e=>{if(drag===undefined||!shown)return;cursorAngle+=(e.clientX-drag)*.013;drag=e.clientX;draw(cursorAngle)};
by("turn").onclick=()=>{if(shown)draw(cursorAngle+=Math.PI/3)};
by("again").onclick=()=>{if(shown)draw(cursorAngle=.72)};
by("q").oninput=refresh;by("group").onchange=refresh;

const e10b=Object.freeze({
 async render(ids){
  const items=[];
  for(const id of ids){
   const r=db.find(x=>x.id===id);
   const stage=performance.now();
   try{
    const {dims,geometryTriangles}=await object(r);
    let signal=null, rasterTriangles=0, drawCalls=0;
    for(const a of [.72,Math.PI*1.12]){
     draw(a);const candidate=picture(112);
     if(!signal||candidate.pixels>signal.pixels){signal=candidate;rasterTriangles=canvas.info.render.triangles;drawCalls=canvas.info.render.calls;}
    }
    if(signal.pixels<35||geometryTriangles!==r.triangles||rasterTriangles<geometryTriangles)
      throw Error("无可见像素或实时三角面数不符: "+geometryTriangles+"/"+rasterTriangles);
    items.push({id,path:thumbPath(r).slice(7),dims,tris:geometryTriangles,rasterTriangles,drawCalls,...signal,ms:performance.now()-stage,ok:true});
   }catch(e){items.push({id,ok:false,reason:e.message});}
   finally{dispose();}
  }
  return items;
 },
 async compare(id, candidateBase64, expectedTriangles){
  const row=db.find(x=>x.id===id);
  if(!row||typeof candidateBase64!=="string"||candidateBase64.length>24000000)throw Error("bad comparison input");
  const candidate=Uint8Array.from(atob(candidateBase64),c=>c.charCodeAt(0)).buffer;
  const views=[];
  for(const [input,n] of [[row.preview.path,row.triangles],[candidate,expectedTriangles]]){
   const shape=await object(row,input);
   if(shape.geometryTriangles!==n)throw Error("observable geometry differs");
   const samples=[];
   for(const a of [.72, Math.PI*1.12]){
    draw(a);
    const pictureResult=picture(160);
    const {data:p}=dc.getImageData(0,0,160,160);
    samples.push({view:pictureResult.webp,pixels:pictureResult.pixels,rgba:btoa(Array.from({length:Math.ceil(p.length/4096)},(_,i)=>String.fromCharCode(...p.subarray(i*4096,(i+1)*4096))).join(""))});
   }
   views.push(samples);
   dispose();
  }
  return views[0].map((a,i)=>{
   const b=views[1][i], p=atob(a.rgba),q=atob(b.rgba);
   let n=0, intersection=0, error=0,alpha=0;
   for(let i=0;i<p.length;i+=4){
    const has=p.charCodeAt(i+3)>20,other=q.charCodeAt(i+3)>20;
    if(!(has||other))continue;
    n++;
    if(has&&other)intersection++;
    for(let c=0;c<3;c++)error+=Math.abs(p.charCodeAt(i+c)-q.charCodeAt(i+c));
    alpha+=Math.abs(p.charCodeAt(i+3)-q.charCodeAt(i+3));
   }
   return {before:a.view,after:b.view,commonSilhouette:intersection/Math.max(n,1),
           meanRgbError:error/Math.max(n,1)/3,meanAlphaError:alpha/Math.max(n,1),
           pixels:[a.pixels,b.pixels]};
  });
 },
 status:()=>({ready:db.length,selected:active,live:!!shown}),
 async sheet(ids,title,note,page,styleMap={}){
  document.body.classList.add("sheet-mode");
  const sheet=by("sheet"),banner=text(document.createElement("div"),"WINDSTARS　/　星图工坊　/　E10-B "+page);
  banner.className="sheet-kicker";
  const rule=document.createElement("div");rule.className="rule";
  const grid=document.createElement("div");grid.className="sheet-grid";
  const pictures=[];
  for(const id of ids){
   const a=db.find(x=>x.id===id);
   const card=document.createElement("div");card.className="sample";
   const img=document.createElement("img");img.alt=a.name;img.src=thumbPath(a);
   card.append(img,text(document.createElement("strong"),a.name),
    text(document.createElement("small"),a.category+" · "+a.triangles+" 面 · "+(a.pack.startsWith("qtn:")?"QTN":a.pack.startsWith("kaykit:")?"KayKit":a.pack)));
   if(styleMap[id])card.append(text(document.createElement("small"),styleMap[id]));
   card.title=a.id;grid.append(card);pictures.push(img.decode());
  }
  sheet.replaceChildren(banner,text(document.createElement("h1"),title),rule,
    text(document.createElement("p"),note),grid,
    text(document.createElement("p"),"真实 WebGL2 取景　·　CC0-1.0；开发审阅，不表示可进入正式地图"));
  await Promise.all(pictures);await document.fonts.ready;
 }
});
Object.defineProperty(window,"e10b",{value:e10b});
const meta=await fetch("/index.json").then(r=>r.json());
db=meta.rows;
const opt=document.createElement("option");opt.value="";text(opt,"全部分类");by("group").append(opt);
for(const g of [...new Set(db.map(x=>x.category))].sort()){
 const o=document.createElement("option");o.value=g;by("group").append(text(o,g));
}
if(!new URLSearchParams(location.search).has("batch"))refresh();
