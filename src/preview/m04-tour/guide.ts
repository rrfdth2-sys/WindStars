// Optional player directions only. No setters for physics, rail, inventory, saves or camera.
import {Vector3,type Camera} from "three"
import {walks,watch,bridge,swallow,mineStops,type Walk,type XZ,type Viewpoint} from "./paths"

type P=Readonly<{x:number;y:number;z:number}>
type Layer=(p:P)=>string
type Leg=Walk|"up"|"down"
type D=Readonly<{ridge:()=>string;star:()=>boolean}>
const tide="m02.tide-ledge.b",ridge="m02.silver-ridge.b",train="m02.ridge-tide"
const lane:Record<Leg,string>={
  meadow:"风梳双岩 · 霞荫花湾",mines:"折光大矿厅 · 巡矿环线",pass:"归燕隘 · 寻羽",
  up:"载车井 · 去晒染坡",dye:"岩台晒染坡",down:"载车井 · 回潮汐廊",return:"矿道 · 返回风语草原"
}
const south=bridge.length-1,north=south+swallow.length-1
const gap=(p:P,t:XZ)=>Math.hypot(p.x-t[0],p.z-t[1])
const relative=(p:P,t:XZ,yaw:number)=>Math.atan2(t[0]-p.x,p.z-t[1])-yaw
const arrow=(a:number)=>"↑↗→↘↓↙←↖"[Math.round(4*a/Math.PI)&7]
const near=(p:P,t:XZ,y:number)=>gap(p,t)<=3.5&&Math.abs(p.y-y)<=1.4
const ground=walks.mines[0],dock=walks.mines[walks.mines.length-1]
const positive=(k:string|undefined)=>k!==undefined&&Number.isFinite(+k)
const road=(k:Leg):k is Walk=>k!=="up"&&k!=="down"

// Standard buttons stay authoritative. Only consult the published display when showing a rail hint.
function railTip(view:Readonly<DOMStringMap>,up:boolean){
  if(view.m02DualActive!==train)return "请确认载车井原车"
  if(view.m02RidePhase!=="ride")return view.m02CanBoard==="true"?"上车 · "+(up?"前往银岭":"原车返回"):"等车停稳再操作"
  if(!positive(view.m02Speed)||!positive(view.m02RailS))return ""
  const s=Number(view.m02RailS),moving=Number(view.m02Speed)!==0
  if(view.m02Station===(up?ridge:tide)&&!moving)return "已到站 · 下车"
  try{
    const site=JSON.parse(view.m02TideShaft||"null"),lift=JSON.parse(view.m02LiftRide||"null")
    if(!lift||!site||lift.id!==site.id||lift.phase==="fault"||view.m02Blocker)return ""
    if(Math.abs(s-site.signal)<.035&&!moving){
      const points=JSON.parse(view.m02TideSwitch||"null"),turn=up?"west":"main"
      if(!points||points.real.moving)return "等道岔锁定"
      if(points.selected!==turn)return up?"选择「载车井·银岭」":"选择「潮汐廊原线」"
      if(!points.real.proved||points.real.locked!==turn||up&&!points.authorized)return "等道岔锁定"
      return up?"前进至升降机":"后退至潮汐廊"
    }
    if(Math.abs(s-site.deck)<.05){
      if(lift.phase!=="dock"||!lift.permit)return "载车井 · 等待对位"
      if(lift.side===(up?"low":"high"))return lift.ready?"启动升降机":"等待制动"
    }
    if(up&&s>site.highPort+3.2&&view.m02Target!==ridge)
      return moving?"松开前进 · 按 F 制动":"手动停靠 · 选岩台北站"
    return up?"按住前进":"按住后退"
  }catch{return ""}
}

function radius(k:Walk,i:number){
  if(k==="dye"||k==="pass"&&i>=south&&i<=north)return .66
  if(k==="pass"){
    const n=i<south?i:walks.pass.length-1-i
    if(n>=20&&n<=22)return .36
  }
  return 1.04
}

function segmentNote(k:Walk,i:number){
  if(k==="meadow")return i<=6?"沿草坡往双岩":i<=16?"绕到花湾":"循林缘回草原"
  if(k==="mines"){
    if(i<=2)return "从草坡南侧绕行"
    if(i<=6)return "沿大石西侧下坡"
    if(i<mineStops.gate-2)return "西行 · 寻洞口"
    if(i<mineStops.atrium)return "沿干坡下矿厅"
    return i<=mineStops.copper?"沿北壁往东":"干道 · 潮汐廊"
  }
  if(k==="return"){
    const m=walks.return.length-1-i
    return m>mineStops.copper?"原路上坡":m>mineStops.atrium?"沿矿道向西":
      m>=mineStops.gate-1?"沿干坡回洞口":m>=3?"循林缘回草原":"沿南坡回起点"
  }
  if(k==="dye")return i<4||i>16?"走中线 · 避开站牌":i<9?"松下的染布":"青穗指向站台"
  if(i<south||i>north){
    const n=i<south?i:walks.pass.length-1-i
    if(n>=19&&n<=23)return "旧屋东侧 · 缓行穿过高架"
    return n>=24?"桥西侧 · 直行勿停":i<south?"向东绕过林带":"返回风语草原"
  }
  return i<=south+4?"归燕隘入口":i<=south+9?"沿溪寻羽":i<=south+18?"向双岩上坡":"沿西坡下山"
}

export function makeTour(layer:Layer,view:Readonly<DOMStringMap>,d:D,toast:(m:string)=>void){
  let leg:Leg|undefined,i=0,held=0,standing=false
  let x=NaN,y=NaN,z=NaN
  const seen=new Set<string>()
  let focus:Viewpoint|undefined,correction=""
  const clip=new Vector3(),origin=new Vector3()
  function pause(){
    focus=undefined
    held=0
    correction=""
  }
  const begin=(next?:Leg,index=0)=>{
    leg=next;i=index;pause();standing=false;x=NaN
  }
  const add=(name:string,note?:string)=>{
    if(seen.has(name))return
    seen.add(name)
    if(note)toast(name+" · "+note)
  }
  // Called once after the main scene render. Fixed-step catch-up is never viewing time.
  function observe(camera:Camera,dt:number,playing:boolean){
    const v=focus
    if(!v)return
    if(!playing||!Number.isFinite(dt)||dt<=0){pause();return}
    clip.set(v.look[0],v.y+1.46,v.look[1]).project(camera)
    if(!(Math.abs(clip.x)<=.96&&Math.abs(clip.y)<=.96&&Math.abs(clip.z)<=1)){
      held=0
      correction=clip.y<-.96?"向下看":clip.y>.96?"向上看":"将景点移入画面"
      return
    }
    correction=""
    // At least seven distinct rendered frames and a third of a second at normal rates.
    held+=Math.min(.05,dt)
    if(held+1e-8<1/3)return
    add(v.stamp,v.note)
    pause()
    if(leg&&road(leg)&&i+1<walks[leg].length)i++
  }
  function step(p:P,onFoot:boolean,yaw:number,busy:boolean){
    if(!leg)return
    const dist=Math.hypot(p.x-x,p.y-y,p.z-z)
    x=p.x;y=p.y;z=p.z
    if(dist>.5){
      begin()
      toast("已离开步道，可在地图重新接续")
      return
    }
    if(busy){
      pause();standing=false
      if(view.m02DualActive!==train)return
      if(leg==="mines"&&view.m02Station===tide)begin("up")
      if(leg==="dye"&&view.m02Station===ridge){
        if(d.ridge()==="returned"){add(lane.dye);begin("down")}
        else if(view.m02RidePhase==="ride"&&d.ridge()==="idle")begin("down")
      }
      return
    }
    if(!road(leg)){
      if(onFoot&&view.m02DualActive===train&&view.m02CanBoard==="true"){
        if(leg==="up"&&view.m02Station===ridge&&near(p,walks.dye[0],29.0568)&&d.ridge()==="walking")begin("dye")
        if(leg==="down"&&view.m02Station===tide&&near(p,dock,-25.574))begin("return")
      }
      return
    }
    const path=walks[leg],target=path[i],r=gap(p,target),v=watch[leg]?.[i]
    if(leg==="pass"&&i===south+18&&onFoot&&r<=1.25&&Math.abs(p.y-24.40867)<1.2&&
       !seen.has("归燕隘")&&layer(p)==="L0"&&d.star())add("归燕隘")
    const settled=standing&&onFoot&&dist<.006
    standing=onFoot
    if(v&&!seen.has(v.stamp)){
      const ok=settled&&r<=1.22&&Math.abs(p.y-v.y)<1&&layer(p)===v.layer
      if(!ok||!(Math.cos(relative(p,v.look,yaw))>.91)){pause();return}
      if(focus!==v||Math.hypot(origin.x-x,origin.y-y,origin.z-z)>.045){
        pause()
        origin.set(x,y,z)
        focus=v
      }
      return
    }else if(leg==="pass"&&i===south+18&&!seen.has("归燕隘")){
      return
    }else if(r>radius(leg,i))return
    if(i+1<path.length){i++;return}
    if(!onFoot)return
    if(leg==="mines"){
      if(view.m02Station===tide&&view.m02CanBoard==="true"&&near(p,dock,-25.574))begin("up")
    }else if(leg!=="dye"&&layer(p)==="L0"&&near(p,ground,18.3)){
      toast("回到风语草原 · 已访 "+seen.size+"/6")
      begin()
    }
  }
  function hint(p:P,yaw:number){
    if(!leg)return ""
    if(!road(leg))return railTip(view,leg==="up")
    const path=walks[leg],target=path[i],r=gap(p,target),v=watch[leg]?.[i]
    if(leg==="dye"&&d.ridge()==="back")return "站台已到 · 乘原车返回"
    if(v&&!seen.has(v.stamp)&&r<=1.22){
      const angle=relative(p,v.look,yaw)
      if(!standing)return "在地面站稳"
      if(!(Math.cos(angle)>.91))return arrow(angle)+" 转身看向"+v.stamp
      return (correction||(focus?"保持视角":"停步观察"))+" · "+v.stamp
    }
    if(leg==="pass"&&i===south+18&&!seen.has("归燕隘")&&r<.7)
      return "立在羽印上 · 回望溪水，让双翼重合"
    const prev=path[Math.max(0,i-1)]
    if(r>Math.hypot(prev[0]-target[0],prev[1]-target[1])+5)return "已偏离步道 · 地图接续"
    return arrow(relative(p,target,yaw))+" "+segmentNote(leg,i)+" · "+Math.ceil(r)+" m"
  }

  // The map only offers nearby entrances. No straight line to a goal through a wall.
  function join(k:Leg,p:P):number|undefined{
    const live=layer(p)
    if(k==="up"||k==="down"){
      if(view.m02DualActive!==train||view.m02CanBoard!=="true")return
      if(k==="up"&&view.m02Station===tide&&live==="L-2"&&near(p,dock,-25.574))return 0
      if(k==="down"&&view.m02Station===ridge&&live==="L0"&&near(p,walks.dye[0],29.0568))return 0
      return
    }
    if(k==="dye"&&d.ridge()!=="walking")return
    if(k==="return"&&live==="L0"&&near(p,ground,18.3))return
    if(k==="mines"&&live==="L-2"&&near(p,dock,-25.574))return
    const path=walks[k]
    if(k!=="return"&&k!=="dye"&&live==="L0"&&near(p,ground,18.3))return 1
    let best=3.3,index:number|undefined
    for(let n=0;n<path.length-1;n++){
      const r=gap(p,path[n])
      if(r>=best)continue
      let expected="L0"
      if(k==="mines"||k==="return"){
        const m=k==="mines"?n:path.length-1-n
        expected=m>=mineStops.deep?"L-2":m>=mineStops.gate?"L-1":"L0"
      }
      if(live===expected){best=r;index=n}
    }
    return index
  }

  function menu(list:HTMLElement,p:P,close:()=>void){
    const panel=document.createElement("details"),title=document.createElement("summary")
    panel.dataset.m04Tour="m04-six-walks"
    title.textContent="六境游记 · 已访 "+seen.size+"/6"+(leg?" · "+lane[leg]:"")
    panel.append(title)
    const note=(t:string)=>{
      const line=document.createElement("small")
      line.textContent=t;panel.append(line)
    }
    function choice(label:string,name:string,help:string,action:()=>void){
      const b=document.createElement("button"),tag=document.createElement("span")
      b.type="button";tag.className="way-code";tag.textContent=label
      const text=document.createElement("span"),sub=document.createElement("small")
      sub.textContent=help;text.append(name,sub);b.append(tag,text)
      b.onclick=()=>{action();close()}
      panel.append(b)
    }
    if(seen.size)note([...seen].join(" · "))
    note("只列附近入口。按箭头步行，转身观察。游记不写入存档。")
    if(leg){
      choice("×","结束指引","保留本次试游见闻",()=>begin())
      if(road(leg)&&leg==="pass"&&i===south+18)
        choice("↩","沿西坡返回","暂不解开双翼之谜",()=>begin("pass",south+19))
    }
    const entries:[Leg,string,string][]=[
      ["meadow","01","沿西侧林缘绕回草原"],
      ["pass","02","桥西侧通行，寻齐四处羽印"],
      ["mines","03","西洞看青晶脉，可折返或继续下到潮汐廊站"],
      ["up","04","选载车井，上层手动停靠岩台北站"],
      ["dye","05","沿中线过坡口，避开外侧站牌"],
      ["down","06","乘原车后退，下井后选潮汐廊原线"],
      ["return","↩","沿干道返回草原"]
    ]
    let count=0
    for(const [k,badge,help] of entries){
      const from=join(k,p)
      if(from===undefined||k===leg)continue
      choice(badge,lane[k],help,()=>{begin(k,from);toast("步行指引 · "+lane[k])})
      count++
    }
    if(!count&&!leg)note("可在风语草原出生处、潮汐廊站或已勘查的步道接续。")
    list.prepend(panel)
  }
  return {step,observe,pause,hint,menu,clear:()=>begin(),active:()=>!!leg,
    snapshot:()=>({leg,index:i,visited:[...seen]})}
}
