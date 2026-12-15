// Standalone production launcher for the exact same C4-derived gameplay host.
import * as T from "three";
import { Character } from "../character";
import { Resources } from "../assets";
import { initPhysics, step } from "../physics";
import { prepare } from "./rail-host";

const splash=document.querySelector<HTMLElement>("#loading")!;
function fail(error:unknown) {
  console.error(error);
  if (!splash.isConnected) document.body.append(splash);
  splash.textContent="矿车试玩加载失败 · 请退出后重试";
}
async function launch(){
  if(!import.meta.env.PROD||import.meta.env.MODE!=="windstars-rail-preview"||
     typeof __WINDSTARS_RAIL_QA__==="undefined"||!__WINDSTARS_RAIL_QA__)
    throw Error("Not the isolated Android QA build.");
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(49,1,.07,105);
  camera.layers.enable(1);
  const renderer=new T.WebGLRenderer({
    canvas:document.getElementById("world") as HTMLCanvasElement,
    antialias:!matchMedia("(pointer:coarse)").matches,
    preserveDrawingBuffer:false,
  });
  function resize(){
    const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight);
    camera.aspect=w/h;camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.25,1250/Math.max(w,h)));
    renderer.setSize(w,h,false);
  }
  addEventListener("resize",resize);resize();
  const sun=new T.DirectionalLight(0xffe9cc,1.6);
  sun.position.set(-12,16,9);
  const [heroFile]=await Promise.all([new Resources().gltf.loadAsync("./liora.glb"),initPhysics()]);
  const hero=new Character(scene,heroFile,sun);
  const layoutKey="m01.qa7.preview-layout"; // independent preview only, never touches a game save
  const layout=sessionStorage.getItem(layoutKey)??"network";
  const switchPreview=()=>{sessionStorage.setItem(layoutKey,layout==="network"?"junction":layout==="junction"?"terminal":"network");location.reload();};
  const rail=await prepare({scene,renderer,camera,hero},
    {version:"QA 10",freeDrive:true,threeD:true,freeCamera:true,analogWalk:true,terminalPreview:layout==="terminal",
      networkPreview:layout==="network",junctionSignal:layout==="junction",restart:()=>location.reload(),switchPreview});
  let last=performance.now(),acc=0,first=true;
  function frame(now:number){
    try{
      const dt=Math.min(.10,Math.max(0,(now-last)/1000));
      last=now;acc+=dt;
      while(acc>=step){rail.step();acc-=step;}
      rail.draw(dt,acc/step);
      if(first){first=false;splash.remove();document.body.dataset.ready="1";}
      requestAnimationFrame(frame);
    }catch(error){fail(error);}
  }
  requestAnimationFrame(frame);
}
launch().catch(fail);
