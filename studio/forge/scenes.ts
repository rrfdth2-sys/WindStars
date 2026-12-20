import type { Point,Feature } from "../../src/cartography/layout";
import { cellAt } from "../../src/cartography/cells";
import type { Bounds } from "../../src/cartography/region";
import { check } from "../../src/core/protocol";
import { height,reserved } from "../../src/land";
import { baseWater,waters } from "../../src/cartography/water/map";
import { assetById,assetByModel,selectAssets } from "../../src/resources/registry";
import { artByKey } from "../../src/resources/e10b-approval";
import reviewedE10 from "./g04-reviewed-e10.json";
import { blank,type Area,type Project,type Template,type Route } from "./spec";
import { mm,sculpt } from "./terrain";

export const sceneKinds={
  forest_trail:["森林小径","L0","hierarchical"],
  mountain_canyon:["山地峡谷","L0","ridge_cluster"],
  natural_cave:["天然洞穴","L-1","pocket_cluster"],
  mine_corridor:["人工矿道","L-1","ribbed_corridor"],
  ancient_ruins:["古代遗迹","L0","courtyard_ring"],
  riverbank_lakeside:["河岸湖畔","L0","shoreline_belt"],
  village_courtyard:["村庄庭院","L0","courtyard_zoned"],
  sky_island:["高空浮岛","L+2","radial_deck"],
} as const;
type Kind=keyof typeof sceneKinds;
type Mode=(typeof sceneKinds)[Kind][2]|"natural_scatter";
type Raw=Record<string,unknown>;
const modes=new Set<Mode>([...Object.values(sceneKinds).map(x=>x[2]),"natural_scatter"]);
const roles={
  forest_trail:["canopy","shrub","ground"], mountain_canyon:["boulders","pines","ground"],
  natural_cave:["rocks","accents"], mine_corridor:["structures","props"],
  ancient_ruins:["pillars","overgrowth","ground"], riverbank_lakeside:["trees","riparian","stones"],
  village_courtyard:["props","greenery"], sky_island:["trees","flora"],
} as const;
type SceneArgs={
 template:Kind;prefix:string;center:[number,number,number];layer:Point[3];scale:number;density:number;seed:number;
 terrainRelief:{amplitude:number;maxSlope:number}; roadClearance:{width:number;margin:number};
 assetMix:Record<string,string[]>;distribution:Mode;target?:string;waterBody?:string;tint?:number;
};
function object(input:unknown,keys:string[]) {
 check(input!==null&&typeof input==="object"&&!Array.isArray(input)&&
       Object.keys(input).every(k=>keys.includes(k)),"未知场景输入字段");
 return input as Raw;
}
function num(input:unknown,min:number,max:number){
 check(typeof input==="number"&&Number.isFinite(input)&&input>=min&&input<=max,"场景数值超界");
 return input as number;
}
const token=(v:unknown,max=24):v is string=>typeof v==="string"&&/^[a-z][a-z0-9-]*$/.test(v)&&v.length<=max;
export function sceneArgs(input:unknown):SceneArgs {
 const src=object(input,["template","prefix","center","layer","scale","density","seed","terrainRelief","roadClearance","assetMix","distribution","target","waterBody","tint"]);
 check(typeof src.template==="string"&&Object.hasOwn(sceneKinds,src.template),"未知 G04 类型");
 const template=src.template as Kind;
 const [,expected,mode]=sceneKinds[template], prefix=src.prefix??"g04-"+template.replaceAll("_","-");
 check(token(prefix)&&Array.isArray(src.center)&&src.center.length===3,"需要稳定前缀与已勘位置");
 const [x,y,z]=src.center;
 const center:[number,number,number]=[num(x,-220,220),num(y,-33,140),num(z,-220,220)];
 const layer=src.layer??expected;
 const host=cellAt(center[0],center[2]);
 const knownDeep=layer==="L-2"&&["natural_cave","mine_corridor"].includes(template)&&
   typeof src.target==="string"&&host?.id===src.target&&host?.layer===layer&&!host.open&&!host.shaft&&!host.exit;
 check(layer===expected||knownDeep,"模板与原生层级不符");
 const s=object(src.terrainRelief??{},["amplitude","maxSlope"]), r=object(src.roadClearance??{},["width","margin"]);
 const seed=num(src.seed??20261214,0,0xffffffff);check(Number.isSafeInteger(seed),"种子须为整值");
 const distribution=(src.distribution??mode) as Mode;
 check(modes.has(distribution)&&(distribution===mode||distribution==="natural_scatter"),"未登记或不适用分布");
 const mix=object(src.assetMix??{},[...roles[template]]),assetMix:SceneArgs["assetMix"]={};
 for(const key of roles[template]){
   const v=mix[key];
   if(v===undefined)continue;
   check(Array.isArray(v)&&v.length>=1&&v.length<=24&&new Set(v).size===v.length&&
     v.every(k=>typeof k==="string"&&/^[a-zA-Z][a-zA-Z0-9_:-]{1,99}$/.test(k)),"资源选择格式错误");
   assetMix[key]=v as string[];
 }
 const target=src.target, waterBody=src.waterBody;
 check(target===undefined||(["natural_cave","mine_corridor"].includes(template)&&token(target,39)),"只可绑定原矿道");
 check(waterBody===undefined||(template==="riverbank_lakeside"&&token(waterBody,39)),"只可绑定已有岸线水体");
 const tint=src.tint===undefined?undefined:num(src.tint,0,0xffffff);
 check(tint===undefined||Number.isInteger(tint),"颜色须为 24 位整数");
 return {template,prefix,center,layer:layer as Point[3],scale:num(src.scale??1,.4,3),density:num(src.density??1,.25,2.5),seed,
    terrainRelief:{amplitude:num(s.amplitude??1.5,0,6),maxSlope:num(s.maxSlope??.72,.2,1)},
    roadClearance:{width:num(r.width??4,1.5,8),margin:num(r.margin??.6,0,2)},
    assetMix,distribution,...(target?{target:target as string}:{}),...(waterBody?{waterBody:waterBody as string}:{}),
    ...(tint!==undefined?{tint}:{})};
}
const pal = {
 canopy:["CommonTree_1","CommonTree_5","Pine_2"], shrub:["Fern_1","Bush_Common_Flowers"], ground:["Flower_3_Group"],
 boulders:["Rock_Medium_1","Rock_Medium_3"], pines:["Pine_2","Pine_5"], pillars:["Rock_Medium_3","Rock_Medium_1"],
 overgrowth:["TwistedTree_1","Fern_1"], trees:["CommonTree_1","TwistedTree_1"], riparian:["Fern_1","Bush_Common_Flowers"],
 stones:["Rock_Medium_1","RockPath_Round_Wide"], props:["Prop_Wagon","Prop_Crate","Prop_WoodenFence_Single"],
 greenery:["Flower_3_Group","Prop_Vine1"], flora:["Fern_1","Flower_3_Group"],
} as const;
const tags:Record<keyof typeof pal,string[]>={
 canopy:["树木"], shrub:["蕨类","灌木"],ground:["野花"],boulders:["岩石"],pines:["松树"],pillars:["石块"],
 overgrowth:["古树","蕨类"],trees:["树木"],riparian:["蕨类","灌木"],stones:["石块","石板路"],
 props:["木车","木箱","木栅栏"],greenery:["野花","藤蔓"],flora:["野花","蕨类"],
};
const skyKeep=.83;
function floor(x:number,z:number) {return mm(height(x,z));}
export function sceneArea(src:SceneArgs) {
 const [x,c,z]=src.center,[label]=sceneKinds[src.template],{layer}=src;
 const meters=Math.round(Math.min(31,13*src.scale+6));
 const bounds:Bounds=[Math.floor(x-meters),Math.floor(z-meters),Math.ceil(x+meters),Math.ceil(z+meters)];
 const soil=layer==="L0";
 const held:{asset:string;role:string;reason:string}[]=[];
 const a=blank(src.prefix,label,bounds,[x,soil?floor(x,z):c,z,layer]);
 a.seed=src.seed; a.budget=95000;
 const variants:Record<string,Template["pattern"]>={
  hierarchical:"rings", ridge_cluster:"ridge", pocket_cluster:"rings", ribbed_corridor:"ridge", courtyard_ring:"ring",
  shoreline_belt:"ridge", courtyard_zoned:"corners", radial_deck:"deck",
 };
 function choose(role:keyof typeof pal|"rocks"|"accents"|"structures"){
  const categoryRole=role as keyof typeof pal;
  const automatic=src.assetMix[role]===undefined&&Object.hasOwn(tags,role)?[...new Set(tags[categoryRole].flatMap(tag=>
    selectAssets({tags:[tag],seed:src.seed,limit:4,maxTriangles:31000,maxBytes:8000000}).map(a=>a.id)))]:[];
  const names=src.assetMix[role]??(automatic.length?automatic:role in pal?[...pal[categoryRole]]:[]);
  const chosen:string[]=[];
  for(const key of names){
    const e09=assetById(key)??assetByModel(key);
    if(e09?.approved){chosen.push(e09.id);continue;}
    const art=artByKey(key)??reviewedE10.rows.find(row=>row.id===key);
    if(art) {
      held.push({asset:key,role,reason:(art.layers as readonly string[]).includes(layer)
        ?"E10-B 有正式源记录，宿主挂点与旧路未在本配方单独批准"
        :"E10-B 批准层不符，本配方禁止使用"});
      continue;
    }
    throw Error("未登记模型："+key);
  }
  return chosen;
 }
 function gen(role:keyof typeof pal,count:number, at:Point=a.start, radius=Math.min(meters-2,11*src.scale), range:[number,number]=[.6,1.0], floorOptions:Partial<Template>={}){
  const models=choose(role);
  if(!models.length)return;
  a.templates.push({id:src.prefix+"-"+role,kind:"forest",at,radius,count:Math.max(1,Math.round(count*src.density)),
    seed:src.seed,spacing:.55,scale:range,grade:src.terrainRelief.maxSlope,models,
    ...(src.distribution!=="natural_scatter"?{pattern:variants[src.distribution]}:{}),
    margin:src.roadClearance.margin,...floorOptions,...(src.tint!==undefined?{tint:src.tint}:{})});
 }
 function road(nodes:[number,number][],kind:Route["kind"]="path") {
  const points:Point[]=nodes.map(([u,v])=>[mm(u),floor(u,v),mm(v),"L0"]);
  a.ways.push({id:src.prefix+"-path",title:label+"的步道",kind,nodes:points,width:src.roadClearance.width,
    maxGrade:src.terrainRelief.maxSlope,drape:true,tension:.22});
  // Do not spawn a capsule on the opening edge of a sloping mesh strip.
  // The entry shoulder remains existing terrain and still joins the same road.
  const seam=["mountain_canyon","ancient_ruins","village_courtyard"].includes(src.template);
  if(seam){
   const [u,,v]=points[0], [p,,q]=points[1], n=Math.hypot(u-p,v-q), step=.65;
   const sx=mm(u+(u-p)*step/n),sz=mm(v+(v-q)*step/n);
   a.start=[sx,floor(sx,sz),sz,"L0"];
  }else a.start=points[0];
 }
 function paint(kind:"hill"|"gorge"|"paint",px:number,pz:number,radius:number,value:number,material:"earth"|"rock"|"sand"|"grass"){
  // Permanent roads, plots, portals and original water are never accepted
  // for modification just because an author placed a candidate centre there.
  if(kind!=="paint") for(let u=Math.ceil(px-radius);u<px+radius;u++)for(let v=Math.ceil(pz-radius);v<pz+radius;v++)
    check(Math.hypot(u-px,v-pz)>=radius||(!reserved(u,v)&&!waters.sample({x:u,y:height(u,v),z:v},0,.03)),
      "这个地形笔刷会覆盖已登记地块或真实水线");
  a.strokes.push({kind,x:mm(px),z:mm(pz),radius:mm(radius),value:mm(value),material});
 }
 const q=Math.min(13,7*src.scale), w=src.terrainRelief.amplitude;
 if(src.template==="natural_cave"||src.template==="mine_corridor"){
  const cell=cellAt(x,z), target=src.target??cell?.id;
  check(cell && cell.id===target && cell.layer===layer&&!cell.open&&!cell.shaft&&!cell.exit,
    "原模板坐标不是已勘的对应地下层。请选旧通道，不能猜测地面");
  a.start=[x,mm(cell.floor(x,z)),z,layer];
  const box:[number,number,number,number]=[Math.floor(x-q),Math.ceil(x+q),Math.floor(z-q),Math.ceil(z+q)];
  a.caveStudy={beds:[],preserveLegacy:true,regional:{cuts:[{target:target!,
    profile:src.template==="natural_cave"?"karst":"adit",box,
    relief:Math.max(.06,Math.min(1,w/(src.template==="natural_cave"?1.4:1)*(src.distribution==="natural_scatter"?.58:1))),
    seed:src.seed}],keep:[]}};
  // Do not place the original mock floor props in the live walking tube.
  for(const role of roles[src.template])choose(role as "rocks"|"accents"|"structures"|"props");
 } else if (src.template==="sky_island") {
  const r=Math.min(15,Math.max(9,q+4));
  a.start=[x-2.2,c,z+.7,layer];
  a.features.push({id:src.prefix+"-deck",title:label,kind:"island",width:r,points:[[x,c,z,layer]]},
    {id:src.prefix+"-view",title:"浮岛观景点",kind:"mark",points:[[x+r*.45,c,z+1,layer]]});
  for(const role of ["trees","flora"] as const)
    gen(role,role==="trees"?3:6,[x,c,z,layer],r*skyKeep,role==="trees"?[.65,.9]:[.42,.67],{pattern:src.distribution==="natural_scatter"?"deck-loose":"deck"});
 } else if(src.template==="riverbank_lakeside"){
  const id=src.waterBody??"moon-lake";
  check(baseWater.bodies.some(b=>b.id===id&&b.layer==="L0"),"水体未登记");
  const wet=(u:number,v:number)=>waters.sample({x:u,y:height(u,v)+.03,z:v},0,.03)?.body.id===id;
  const witnesses=[[-5,0],[5,0],[0,-5],[0,5],[-9,0],[9,0],[0,-9],[0,9]].some(([dx,dz])=>wet(x+dx,z+dz));
  check(witnesses&&!wet(x,z)&&floor(x,z)>.18,"需要实际旧水体旁的旱岸，不使用模拟平面");
  road([[x,z+q],[x,z],[x,z-q]]);
  paint("paint",x,z,q,0,"sand");
  gen("trees",3,[x,c,z,"L0"],q+2,[.64,.91]);
  gen("riparian",8,[x,c,z,"L0"],q+3,[.41,.72]); gen("stones",4,[x,c,z,"L0"],q+4,[.48,.72]);
 } else if(src.template==="mountain_canyon"){
  road([[x,z+q],[x+.32,z],[x,z-q]],"mountain");
  if(w>0){paint("hill",x-q*.95,z,q*.52,w,"rock");paint("hill",x+q*.95,z,q*.52,w*.76,"rock");}
  gen("boulders",8,[x,c,z,"L0"],q+4,[.6,1.06]);gen("pines",4,[x,c,z,"L0"],q+5);gen("ground",5,[x,c,z,"L0"]);
 } else if(src.template==="ancient_ruins"){
  road([[x-q,z+q*.27],[x,z],[x+q,z+q*.27]],"paving");
  if(w>0)paint("paint",x,z,q+1,0,"earth");
  gen("pillars",8,[x,c,z,"L0"],q+4,[.84,1.32]);gen("overgrowth",4,[x,c,z,"L0"],q+5);gen("ground",6,[x,c,z,"L0"]);
 } else if(src.template==="village_courtyard"){
  road([[x,z+q+2],[x-.4,z],[x,z-q-2]],"paving");
  const wx=mm(x+Math.min(q+2,meters-7)), wz=mm(z-1);
  const t=sculpt(a), y=t.y(wx,wz);
  a.structures.push({id:src.prefix+"-hall",title:"院落座屋",kind:"hall",at:[wx,mm(y),wz,"L0"],scale:.76,yaw:8,color:0x866747});
  gen("props",8,[x,c,z,"L0"],q+4,[.63,.86]);gen("greenery",8,[x,c,z,"L0"],q+6);
 } else {
  road([[x,z+q+1],[x+.88,z],[x,z-q-1]]);
  if(w>0)paint("hill",x-q*.88,z+.6,q*.58,w*.37,"grass");
  gen("canopy",7,[x,c,z,"L0"],q+5,[.7,.99]);
  gen("shrub",9,[x,c,z,"L0"],q+3,[.5,.86]);gen("ground",10,[x,c,z,"L0"],q+3,[.38,.69]);
 }
 if(soil&&a.strokes.length){
   const t=sculpt(a);
   a.start[1]=mm(t.y(a.start[0],a.start[2]));
 }
 return {area:a,held,config:src};
}


// G03-R2's separate four scatter implementations are expressed as native
// templates/old-shell requests. The recorded plan is data, never a file writer.
export function g03Areas(raw:unknown) {
 const plan=object(raw,["description","tasks"]);
 check((plan.description===undefined||typeof plan.description==="string")&&Array.isArray(plan.tasks)&&
   plan.tasks.length>=1&&plan.tasks.length<=12,"G03 需要 1–12 个真参数任务");
 const ids=new Set<string>();
 const surface:{center:[number,number,number];templates:Template[]; mark?:Feature}[]=[];
 const caves: ReturnType<typeof sceneArea>[]=[];
 const held:{area:string;asset:string;role:string;reason:string}[]=[];
 for(const task of plan.tasks as unknown[]){
  const q=object(task,["template","params"]);
  check(typeof q.template==="string"&&["rock_cluster","vegetation_belt","ruins_outpost","mine_corridor"].includes(q.template),"G03 模板未登録");
  const templates={
    rock_cluster:["center","radius","count","includeGroundcover"],
    vegetation_belt:["center","width","depth","treeCount","understoryCount","biome"],
    ruins_outpost:["center","radius","includeLandmark"],
    mine_corridor:["start","end","corridorHalfWidth","stepMeters","includeWagon"],
  };
  const params=object(q.params,["prefix","layer","seed",...templates[q.template as keyof typeof templates]]);
  for(const k of ["includeGroundcover","includeLandmark","includeWagon"])
    if(params[k]!==undefined)check(typeof params[k]==="boolean","G03 的开关必须为布尔值");
  const id=params.prefix;
  check(token(id)&&!ids.has(id),"G03 需要唯一稳定前缀");ids.add(id);
  const seed=num(params.seed??101,0,0xffffffff);check(Number.isSafeInteger(seed),"种子须为整数");
  function at(value:unknown):[number,number,number]{
   check(Array.isArray(value)&&value.length===3,"需指定已勘坐标");
   return [num(value[0],-220,220),num(value[1],-33,140),num(value[2],-220,220)];
  }
  if(q.template==="mine_corridor"){
    check(params.layer==="L-1","人工矿道只在已测地下原路");
    const a=at(params.start),b=at(params.end),m:[number,number,number]=a.map((v,i)=>(v+b[i])*.5) as [number,number,number];
    const host=cellAt(a[0],a[2]);
    const span=Math.hypot(a[0]-b[0],a[2]-b[2]);
    check(span>2&&span<=26&&host&&[b,m].every(p=>{
      const c=cellAt(p[0],p[2]);return c?.id===host.id&&c.layer==="L-1"&&!c.open&&!c.shaft;
    }),"G03 矿道不能离开同一已登记原通道。请用原合法起止点");
    const width=num(params.corridorHalfWidth??2.6,1,4)*2;
    num(params.stepMeters??5.5,2,12);
    const k=sceneArgs({template:"mine_corridor",prefix:id,layer:"L-1",center:m,target:host.id,seed,scale:Math.max(.4,span/14),
      roadClearance:{width,margin:.4}});
    caves.push(sceneArea(k));
    if(params.includeWagon!==false)
      held.push({area:id,role:"off-path",asset:"Prop_Wagon",reason:"未实测人工矿区的停放锚点，保留原脚点与站口"});
    continue;
  }
  check(params.layer==="L0","G03 地表模板只接受 L0");
  const center=at(params.center),[x,,z]=center;
  const radius=num(params.radius??params.width??9,2,24) * (params.width!==undefined?.5:1);
  if(params.depth!==undefined)num(params.depth,2,36);
  const point:Point=[x,floor(x,z),z,"L0"];
  const build=(s:string,kind:Template["kind"],count:number,models:string[],pattern:Template["pattern"],size=radius):Template=>
    ({id:id+"-"+s,at:point,radius:size,kind,count:Math.round(count),pattern,models,seed,scale:[.54,.96],spacing:.73,grade:.72});
  const trees=params.biome==="pine_ridge"?["Pine_2","Pine_5"]:["CommonTree_1","CommonTree_5"];
  check(params.biome===undefined||["meadow","pine_ridge"].includes(params.biome as string),"未知 G03 植被带");
  const rt=num(params.count??5,1,36);
  const result:{center:[number,number,number];templates:Template[];mark?:Feature}={center,templates:[]};
  if(q.template==="rock_cluster"){
   result.templates.push(build("cluster","ruins",rt,["Rock_Medium_1","Rock_Medium_3"],"rings"));
   if(params.includeGroundcover!==false)result.templates.push(build("grass","flowers",3,["Fern_1","Flower_3_Group"],"rings"));
  }else if(q.template==="vegetation_belt"){
   result.templates.push(build("canopy","forest",num(params.treeCount??4,1,30),trees,"ridge"));
   result.templates.push(build("ground","flowers",num(params.understoryCount??8,1,36),["Fern_1","Flower_3_Group","Bush_Common_Flowers"],"ridge"));
  }else{
   result.templates.push(build("pillar","ruins",8,["Rock_Medium_3","Rock_Medium_1"],"ring"));
   result.templates.push(build("edge","flowers",5,["Fern_1","RockPath_Round_Wide"],"ring"));
   if(params.includeLandmark!==false)result.mark={id:id+"-landmark",title:"破碎旧石庭",kind:"mark",points:[point]};
  }
  surface.push(result);
 }
 const made=caves.map(c=>c.area);
 if(surface.length){
  const t=surface.flatMap(s=>s.templates);
  const min=(axis:0|2)=>Math.floor(Math.min(...t.map(k=>k.at[axis]-k.radius-4))),
    max=(axis:0|2)=>Math.ceil(Math.max(...t.map(k=>k.at[axis]+k.radius+4)));
  const bounds:Bounds=[min(0),min(2),max(0),max(2)];
  const sx=bounds[0]+1.5, sz=bounds[3]-1.5;
  const area=blank("g03-"+[...ids][0].replace(/^g03-/,"").slice(0,25),"G03 成组布置",bounds,[sx,floor(sx,sz),sz,"L0"]);
  area.templates=t;area.features=surface.flatMap(o=>o.mark?[o.mark]:[]);area.budget=90000;
  made.push(area);
 }
 return {areas:made,held};
}

export function applySceneBatch(project:Project, raw:unknown, prior:Readonly<Record<string,string>>={}) {
 const legacy=raw&&typeof raw==="object"&&!Array.isArray(raw)&&Object.hasOwn(raw,"tasks")?g03Areas(raw):undefined;
 const configurations=legacy?[]:Array.isArray(raw)?raw:[raw];
 if(!legacy)check(configurations.length>=1&&configurations.length<=8,"批次只接收 1–8 个场景");
 const prepared=legacy?legacy.areas.map(area=>({area,held:[] as {asset:string;role:string;reason:string}[]})):
   configurations.map(c=>sceneArea(sceneArgs(c)));
 const ids=new Set<string>(), next=structuredClone(project), ownership={...prior};
 const affected:string[]=[], unchanged:string[]=[], held:{area:string;asset:string;role:string;reason:string}[]=[...(legacy?.held??[])];
 for(const {area,held:skipped} of prepared){
  check(!ids.has(area.id),"批次重复场景 ID");
  ids.add(area.id);
  const i=next.areas.findIndex(a=>a.id===area.id), payload=JSON.stringify(area);
  if(i<0){next.areas.push(area);affected.push(area.id);}
  else if(JSON.stringify(next.areas[i])===payload)unchanged.push(area.id);
  else {
   // No blind overwrite of a hand-edited or reserved area. The previous
   // authored inputs can reproduce entitlement to adjust only our area.
   check(prior[area.id]===JSON.stringify(next.areas[i]),"区域非本工具原样生成，保留人工设计/旧图区");
   next.areas[i]=area;affected.push(area.id);
  }
  ownership[area.id]=payload;
  held.push(...skipped.map(x=>({area:area.id,...x})));
 }
 return {project:next,ownership,affected,unchanged,held};
}
