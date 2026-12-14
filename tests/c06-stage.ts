// Fixed camera test only. Cache the static world for slow software WebGL.
// Each pixel of Liora, equipment and game FX is rendered live by the host.
// Keep FULL=1 available to repeat a take with live environment animation.
import { CanvasTexture, SRGBColorSpace } from 'three';
export function stage(debug:any) {
 const {game,scene,hero,camera,renderer}=debug;
 const canvas=document.createElement('canvas');
 const backdrop=new CanvasTexture(canvas);
 backdrop.colorSpace=SRGBColorSpace;
 const bg=canvas.getContext('2d')!;
 for(const obj of [game.fx.pool,game.fx.wave,game.fx.rune,game.fx.swing])
   obj?.traverse((o:any)=>o.layers.enable(1));
 scene.traverse((o:any)=>{if(o.isLight)o.layers.enable(1)});
 let last:any;
 return (render:Function,view:number[])=>{
  if(last!==view){
   last=view;
   hero.root.visible=false;
   const particles=[game.fx.pool,game.fx.wave,game.fx.swing].filter(Boolean);
   const visible=particles.map(o=>o.visible);
   particles.forEach(o=>o.visible=false);
   render(scene,camera);
   hero.root.visible=true;
   particles.forEach((o,i)=>o.visible=visible[i]);
   canvas.width=renderer.domElement.width;canvas.height=renderer.domElement.height;
   bg.drawImage(renderer.domElement,0,0);backdrop.needsUpdate=true;
  }
  const background=scene.background;
  scene.background=backdrop;
  camera.layers.set(1);
  render(scene,camera);
  camera.layers.enable(0);
  scene.background=background;
 };
}
