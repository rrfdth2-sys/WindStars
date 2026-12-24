// Bundled in memory from the game source root. The actual Forge editor owns
// all edits, composition, validation, history and project import/export.
import {mount} from './studio/forge/editor';
import {terrain} from './src/land';
import {queryAssets} from './src/resources/registry';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const $=(q:string)=>document.querySelector(q) as HTMLElement;
type WSProject={id:string;title:string;project:object;layer:string};
async function run(){
  const packet=JSON.parse($('#ws-bundle').textContent!);
  $('#ws-bundle').remove();
  const asset=async (key:string)=>{
    const encoded=packet.models[key];
    delete packet.models[key];
    const bin=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
    const data=await new GLTFLoader().parseAsync(bin.buffer,'');
    return data.scene;
  };
  const library=await asset('library'),hall=await asset('hall');
  const approved=queryAssets({approvedOnly:true});
  if(approved.length!==15||approved.some(a=>!library.getObjectByName(a.name)))throw Error('E09 source names changed');
  const canvas=$('#view') as HTMLCanvasElement;
  const r=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power',alpha:false});
  r.setPixelRatio(Math.min(devicePixelRatio,1.2));
  r.outputColorSpace=T.SRGBColorSpace;
  const camera=new T.OrthographicCamera(-100,100,100,-100,.25,2100);
  const ctrl=new OrbitControls(camera,canvas);
  ctrl.maxPolarAngle=1.52;ctrl.minZoom=.23;ctrl.maxZoom=34;
  ctrl.enableDamping=false;ctrl.screenSpacePanning=false;
  const scene=new T.Scene(),terrainRoot=new T.Scene();
  const baseline=new T.Group(),overlay=new T.Group(),grid=new T.GridHelper(560,280,0x53717b,0x6b8b83);
  grid.material.transparent=true;grid.material.opacity=.16;
  const light=new T.DirectionalLight(0xffefc9,2);
  light.position.set(-36,92,54);
  scene.add(terrainRoot,baseline,overlay,grid,light,new T.HemisphereLight(0xddefff,0xffcfac,1.7));
  terrain(terrainRoot,false);
  let pending=0;
  const draw=()=>{
    if(pending)return;
    pending=requestAnimationFrame(()=>{
      pending=0;r.render(scene,camera);
      document.body.dataset.frame=String(r.info.render.frame);
      document.body.dataset.triangles=String(r.info.render.triangles);
    });
  };
  function fit(){
    const w=Math.max(4,canvas.parentElement!.clientWidth),h=Math.max(4,canvas.parentElement!.clientHeight);
    camera.left=-100*w/h;camera.right=100*w/h;camera.top=100;camera.bottom=-100;
    camera.updateProjectionMatrix();r.setSize(w,h,false);draw();
  }
  const view=(v:T.Vector3,zoom:number,angle=false)=>{
    const eye=angle?new T.Vector3(82,142,185):new T.Vector3(0,249,.05);
    camera.position.copy(v).add(eye);camera.zoom=zoom;camera.updateProjectionMatrix();
    ctrl.target.copy(v);ctrl.update();draw();
  };
  function tag(group:T.Group,v:T.Vector3,name:string){
    const sheet=document.createElement('canvas');sheet.width=416;sheet.height=76;
    const c=sheet.getContext('2d')!;c.textAlign='center';c.textBaseline='middle';c.font='600 32px system-ui';
    const w=Math.min(408,c.measureText(name).width+32);
    c.fillStyle='rgba(10,33,41,.86)';c.beginPath();c.roundRect((416-w)/2,6,w,64,18);c.fill();
    c.fillStyle='#ffebbf';c.fillText(name,208,38,382);
    const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;
    const label=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthTest:false,depthWrite:false}));
    label.position.copy(v);label.scale.set(15,15*76/416,1);label.renderOrder=12;group.add(label);
  }
  ctrl.addEventListener('change',draw);
  new ResizeObserver(fit).observe(canvas.parentElement!);
  fit();mount({scene,camera,ctrl,canvas,r,library,hall,terrainRoot,overlay,baseline,grid,light,draw,view,tag});
  const test=$('#test') as HTMLButtonElement;
  test.textContent='离线编辑';test.disabled=true;
  test.title='游戏试走需要独立开发宿主。此文件只写入浏览器本地草稿或手动导出的项目。';
  const choose=document.createElement('select');
  choose.id='ws-project';choose.title='载入已核对的项目副本会替换当前编辑内容，请先导出需要保留的修改。';
  choose.add(new Option('载入工坊样例…',''));
  for(const p of packet.projects as WSProject[])choose.add(new Option(p.title,p.id));
  $('header a').replaceWith(choose);
  // Real file imports enter through a change event. The menu calls the original
  // editor handler directly, so only a manual selection clears this label.
  $('#file').addEventListener('change',()=>{choose.value='';});
  choose.addEventListener('change',async()=>{
    const item=packet.projects.find((p:WSProject)=>p.id===choose.value);
    if(!item)return;
    const target=$('#file') as HTMLInputElement,dt=new DataTransfer();
    dt.items.add(new File([JSON.stringify(item.project)],item.id+'.project.json',{type:'application/json'}));
    target.files=dt.files;
    await target.onchange!.call(target,new Event('change',{bubbles:true}));
    const layer=$('#layer') as HTMLSelectElement;
    if(layer.value!==item.layer){
      layer.value=item.layer;
      layer.dispatchEvent(new Event('change',{bubbles:true}));
    }
    draw();
  });
  document.body.dataset.library=String(approved.length);
  document.body.dataset.ready='1';
  $('#ws-loading').remove();fit();draw();
}
run().catch(e=>{
  console.error(e);
  $('#ws-loading').textContent='工坊载入失败。'+e.message;
  document.body.dataset.ready='error';
});
