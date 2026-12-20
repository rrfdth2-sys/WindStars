import {applyContinuous} from "./continuous";
import continuousExample from "../examples/s6b-continuous-lookout.json";
import "./editor.css";
import * as T from "three";
import recipe from "../examples/s6-echo-recipe.json";
import compatRecipe from "../examples/s6b-echo-recipe.json";
import westRecipe from "../examples/s6b-west-recipe.json";
import rimRecipe from "../examples/s6b-west-rim-recipe.json";
import westContinuation from "../examples/s6b-D-recipe.json";
import undergroundReview from "../examples/s6b-underground-review-recipe.json";
import dryRecipe from "../examples/s6b-A-recipe.json";
import karstRecipe from "../examples/s6b-B-recipe.json";
import erosionRecipe from "../examples/s6b-C-recipe.json";
import sceneExamples from "../examples/g04-host-recipes.json";
import {applySceneBatch,sceneKinds} from "./scenes";
import {strata} from "./geology";
import type {Lithology} from "../../src/cartography/geology";
import demo from "../examples/jade-valley.json";
import { mountAssetPanel } from "../asset-panel";
import { requireApproved } from "../../src/resources/registry";
import { trialKey } from "../../src/cartography/active";
import {
  kinds,
  models,
  passage,
  type Feature,
  type Point,
} from "../../src/cartography/layout";
import {
  within,
  paints,
  type Surface,
  type Structure,
  type Atmosphere,
} from "../../src/cartography/region";
import { LAYERS, type Layer } from "../../src/core/protocol";
import { viewport, elevation, type Host } from "./viewport";
import {
  compile,
  assertReady,
  history,
  blank,
  parseProject,
  brushes,
  routes,
  types,
  type Area,
  type Brush,
  type Route,
  type Project,
  type Template,
  type Placement,
} from "./compile";
import { compareBuild, previewSvg } from "./report";
import {
  transform,
  override,
  remove,
  makePrefab,
  placePrefab,
  nextId,
} from "./objects";
import { mm } from "./terrain";
import {
  shell,
  el,
  tag,
  field,
  num,
  hex,
  parseColor,
  row,
  button,
  input,
  say,
  run,
  saveFile,
} from "./dialog";

const tabs = {
  design: "区域设计",
  terrain: "地形笔刷",
  scatter: "场景生成",
  ways: "路网交通",
  objects: "组件摆放",
  assets: "资源库",
  env: "光照环境",
  check: "验收导出",
};
const materials = { grass: "草地", rock: "岩石", earth: "泥土", sand: "沙地" };
const arr = (v: string[]) => Object.fromEntries(v.map((k) => [k, k]));
const pathKinds = {
  ...routes,
  tunnel: "地下隧道",
  portal: "出地坡道",
  lift: "升降梯",
  cable: "缆车",
  boat: "云舟",
};
type Mode = keyof typeof tabs;
type Line = keyof typeof pathKinds;
const saveKey = "windstars.studio.project.2";
const title = (host: HTMLElement, s: string) => tag(host, "h3", s);
const note = (host: HTMLElement, s: string) => tag(host, "p", s);
const fmt = (v: unknown) => JSON.stringify(v, null, 2) + "\n";
const xyz = (p: Point) =>
  p
    .slice(0, 3)
    .map((x) => Number(x).toFixed(1))
    .join(" / ");
export function mount(host: Host) {
  shell();
  const view = viewport(host),
    { camera, canvas, ctrl } = host;
  const panel = el("options"),
    inspector = el("inspector"),
    assetHost = el("assetLibrary");
  let loaded = parseProject(demo);
  const saved = localStorage.getItem(saveKey);
  let loadWarning = "";
  if (saved) {
    try {
      const restored = JSON.parse(saved);
      compile(restored);
      loaded = restored;
    } catch {
      loadWarning = "上一次草稿未通过校验，暂时展示示范区；原数据仍在。";
    }
  }
  let edits = history(loaded),
    built = compile(loaded),
    checkpoint = built,
    active = 0,
    mode: Mode = "design",
    layer: Layer = "L0";
  let before = false,
    labels = true,
    alt = 0,
    hour = 10.5,
    weather = 0,
    selected = new Set<string>(),
    focusId = "",
    draft: Point[] = [],
    editing = "";
  let model = "CommonTree_1",
    placement:
      "select" | "model" | "prefab" | "mark" | "start" | "light" | "structure" =
      "select",
    brushStart: Point | undefined;
  let liveLibrary = false;
  const current = () => edits.value.areas[active],
    result = () => built.results[active];
  const objects = () => result().selected.filter((o) => selected.has(o.id));
  const show = () =>
    view.render(
      result(),
      layer,
      alt,
      selected,
      draft,
      hour,
      weather,
      before,
      labels,
    );
  const hint = (s: string) => (el("hint").textContent = s);
  const action = (id: string, fn: () => void) =>
    (el(id).onclick = () => run(fn));
  const activate = (id: string, yes: boolean) =>
    el(id).classList.toggle("active", yes);
  const source = el<HTMLDialogElement>("source-dialog");
  const openSource = () => {
    field("source").value = fmt(edits.value);
    el("source-status").textContent = "";
    source.showModal();
  };
  const zoom = (angled = true) => {
    const [x, z, u, v] = current().bounds,
      cx = (x + u) / 2,
      cz = (z + v) / 2;
    const cy = layer === "L0" ? result().terrain.y(cx, cz) : alt;
    host.view(
      new T.Vector3(cx, cy, cz),
      Math.max(
        0.38,
        Math.min(
          8,
          184 /
            Math.max(
              ((u - x) * canvas.clientHeight) / canvas.clientWidth,
              v - z,
              20,
            ),
        ),
      ) * (angled ? 0.91 : 1),
      angled,
    );
  };
  function level(l: Layer, reset = false) {
    layer = l;
    const first = result()
      .district.features.flatMap((f) => f.points)
      .find((p) => p[3] === layer);
    alt = layer === "L0" ? 0 : (current().caveStudy && current().start[3]===layer ? current().start[1] : first?.[1] ?? elevation[layer]);
    field("layer").value = layer;
    field("alt").value = String(alt);
    field("alt").disabled = layer === "L0";
    if (reset) zoom();
    if (mode === "env") options();
  }
  function focus(p: Point) {
    level(p[3]);
    view.target(p, 4.1);
    refresh();
  }
  function switchTab(next: Mode) {
    mode = next;
    placement = "select";
    draft = [];
    editing = "";
    brushStart = undefined;
    before = false;
    options();
    refresh();
  }
  function commit(
    fn: (a: Area, p: Project) => void,
    msg = "已应用更改",
    preserve = false,
  ) {
    const candidate = structuredClone(edits.value);
    fn(candidate.areas[active], candidate);
    const next = compile(candidate);
    edits.apply((p) => Object.assign(p, candidate));
    built = next;
    before = false;
    if (!preserve) options();
    refresh();
    say(
      msg + " · " + (built.ok ? "静态检查通过" : "仍有需要修正的项目"),
      !built.ok,
    );
  }
  function replace(p: Project) {
    const next = compile(p);
    edits = history(p);
    built = next;
    checkpoint = next;
    active = 0;
    selected.clear();
    focusId = "";
    level("L0");
    switchTab("design");
    zoom();
  }
  function step(redo = false) {
    if (!redo && draft.length) {
      draft.pop();
      refresh();
      return;
    }
    const p = redo ? edits.redo() : edits.undo();
    active = Math.min(active, p.areas.length - 1);
    built = compile(p);
    before = false;
    selected.clear();
    focusId = "";
    options();
    refresh();
    say(redo ? "恢复成功" : "已撤销上次编辑");
  }
  function save() {
    localStorage.setItem(saveKey, fmt(edits.value));
    checkpoint = built;
    say("工程已保存 · " + current().title + "（不更改正式地图）");
  }
  function trial() {
    const districts = assertReady(built),
      area = current(),
      id = area.id;
    const start = area.start,
      snap = { id, start, districts, hour, weather };
    const win = window.open("about:blank", "_blank");
    if (!win) throw Error("请允许此站点打开独立试走窗口");
    try {
      win.sessionStorage.setItem(trialKey, JSON.stringify(snap));
      win.sessionStorage.removeItem("windstars.save.2");
      win.location.replace("/?studio=2");
    } catch (e) {
      win.close();
      throw e;
    }
    say("已打开隔离试走 · " + area.title + " · 正式存档不受影响");
  }
  function addArea() {
    const a = field("new-id").value,
      name = field("new-name").value,
      x = num("new-x"),
      z = num("new-z"),
      r = num("new-radius");
    const b = blank(
      a,
      name,
      [x - r, z - r, x + r, z + r],
      [x, mm(result().terrain.y(x, z)), z, "L0"],
    );
    commit((_, p) => p.areas.push(b), "新增区域");
    activateArea(edits.value.areas.length - 1);
  }
  function activateArea(i: number) {
    active = i;
    selected.clear();
    focusId = "";
    level(current().start[3]);
    switchTab("design");
    zoom();
  }
  function changeObjects(opts: Parameters<typeof transform>[1]) {
    const list = transform(objects(), opts, result().terrain.y);
    commit((a) => override(a, list), "已更新 " + list.length + " 个模型", true);
  }
  function finish() {
    const kind = field("line-kind").value as Line;
    if (draft.length < 2) throw Error("请至少绘制两个节点");
    const nodes = structuredClone(draft),
      width = num("width"),
      title = field("line-title").value || pathKinds[kind];
    commit((a) => {
      const id = editing || nextId(a, "way-" + a.id.slice(0, 14));
      a.ways = a.ways.filter((w) => w.id !== id);
      a.features = a.features.filter((f) => f.id !== id);
      if (Object.hasOwn(routes, kind)) {
        a.ways.push({
          id,
          title,
          kind: kind as Route["kind"],
          nodes,
          width,
          tension: num("bend"),
          color: parseColor("line-color"),
          drape: field("drape").checked,
          sag: num("sag"),
          maxGrade: num("grade"),
          support: num("post"),
        });
      } else {
        const f: Feature = {
          kind: kind as Feature["kind"],
          title,
          id,
          points: nodes,
        };
        if (passage(f.kind)) {
          f.width = width;
          f.height = num("headroom");
          if (kind === "tunnel" && field("smooth-path").checked)
            f.curve = num("bend");
        }
        a.features.push(f);
      }
      focusId = id;
    }, "已生成路线");
    draft = [];
    editing = "";
    refresh();
  }
  function editLine(o: Route | Feature) {
    switchTab("ways");
    editing = o.id;
    draft = structuredClone("nodes" in o ? o.nodes : o.points);
    field("line-title").value = o.title;
    field("line-kind").value = o.kind;
    field("width").value = String(o.width ?? 4);
    if ("nodes" in o) {
      field("bend").value = String(o.tension ?? 0.5);
      field("drape").checked =
        o.drape ?? !["stone", "suspension", "timber"].includes(o.kind);
      field("line-color").value = hex(
        o.color ?? result().district.ways.find((w) => w.id === o.id)!.color,
      );
      field("post").value = String(o.support ?? 5);
      field("sag").value = String(o.sag ?? (o.kind === "suspension" ? 1 : 0));
      field("grade").value = String(o.maxGrade ?? 0.6);
    } else {
      field("headroom").value = String(o.height ?? 5);
      field("smooth-path").checked = o.curve !== undefined;
      field("bend").value = String(o.curve ?? 0.5);
    }
    refresh();
    say("可续绘，也可在右侧调整节点后重新生成");
  }
  function projectOptions() {
    const a = current(),
      b = a.bounds;
    if(!a.caveStudy){
      const open=(source:unknown)=>{
        const area=parseProject({world:"windstars",schema:2,areas:[structuredClone(source)],prefabs:[]}).areas[0];
        let n=edits.value.areas.findIndex(o=>o.id===area.id);
        if(n<0){
          commit((_,p)=>p.areas.push(area),"已添加隔离试样");
          n=edits.value.areas.length-1;
        }
        activateArea(n);
      };
      button(panel,"打开原位保护矿脉",()=>open(compatRecipe),"wide","open-compatible-strata");
      button(panel,"打开地下水蚀岩层",()=>open(erosionRecipe),"wide","open-water-erosion");
      button(panel,"打开悬瀑与蕨林天然岩层",()=>open(karstRecipe),"wide","open-natural-karst");
      button(panel,"打开东部干廊岩层",()=>open(dryRecipe),"wide","open-east-dry");
      button(panel,"打开完整地下试走",()=>open(undergroundReview),"wide","open-complete-underground");
      button(panel,"打开原西廊续造",()=>open(westContinuation),"wide","open-west-continuation");
      button(panel,"打开西线连续岩面",()=>open(rimRecipe),"wide","open-west-rim");
      button(panel,"打开西线干廊初版",()=>open(westRecipe),"wide","open-west-dry");
      button(panel,"打开旧版矿脉审图",()=>open(recipe),"wide","open-strata");
      note(panel,"旧版原位门禁未通过。新试样和旧试样不会互相覆盖当前工程；正式地图不会自动加载。");
    }else if(a.caveStudy.production){
      title(panel,"合立地下世界 · 隔离试玩");
      for(const part of a.caveStudy.production)note(panel,part.title);
      note(panel,"五份隔离工程共用原世界。逐区修改后可重新编译合立试走，正式存档不读取这个样板。");
    }else if(a.caveStudy.regional){
      title(panel,"旧通道岩面 · 真实双层");
      note(panel,"只重建测量范围内通道的上肩、壁面和穹顶。下部通行带、原坡地面、水域、位置 ID 不变。");
      a.caveStudy.regional.cuts.forEach((cut,i)=>{
        title(panel,kinds.tunnel+" · "+cut.target);
        input(panel,"regional-profile-"+i,"岩面轮廓",cut.profile,cut.profile==="erosion"?{erosion:"既有水线侵蚀"}:{adit:"人工矿脉",vault:"块石拱券",karst:"天然溶蚀"});
        input(panel,"regional-relief-"+i,"起伏（0.03–1）",cut.relief);
      });
      button(panel,"生成连续上部岩面",()=>commit(area=>{
        area.caveStudy!.regional!.cuts=area.caveStudy!.regional!.cuts.map((cut,i)=>
          ({...cut,profile:field("regional-profile-"+i).value as typeof cut.profile,relief:num("regional-relief-"+i)}));
      },"已按原岩体再生成"),"wide action","apply-regional");
    }else if(a.caveStudy.west?.length){
      title(panel,"西线干廊 · 原位保护试样");
      button(panel,a.caveStudy.westRim ? "查看初版岩面" : "应用连续古矿岩面",()=>{
        commit(area=>{
          if(area.caveStudy!.westRim)delete area.caveStudy!.westRim;
          else area.caveStudy!.westRim="laminated-v1";
        },"已切换岩面，仅改变试样渲染");
      },"wide","west-rim-style");
      if(a.caveStudy.westBands) {
        note(panel,"保持已审核两段西线；续造仅改变旧洞上肩和顶部，旧坡与潜水剖面保留。");
        a.caveStudy.westBands.forEach((b,i)=>input(panel,"west-long-relief-"+i,b.id+" 起伏（0.05–1）",b.relief));
        button(panel,"重新生成西侧续段",()=>commit(area=>{
          area.caveStudy!.westBands=area.caveStudy!.westBands!.map((b,i)=>({...b,relief:num("west-long-relief-"+i)}));
        },"已重新生成原西廊上部"),"wide action","apply-west-continuation");
      } else if(a.caveStudy.westRim)note(panel,"顶面和左右岩壁共用同一层理，水面、原步行面和原碰撞不改变。");
      note(panel,"青色天然洞轮廓、棕色巷道支架来自同一几何编译器。保留原地面及步行净空，湿区不在本批。");
      a.caveStudy.west.forEach((w,i)=>{
        title(panel,w.id==="selenite-fan"?"辉晶洞窟 · 南肩":"沉钟遗迹 · 北喉");
        input(panel,"west-profile-"+i,"雕刻轮廓",w.profile,{karst:"天然溶岩剖面",stope:"废弃凿井支护"});
        input(panel,"west-relief-"+i,"岩墙变化（0.05–1）",w.relief);
        input(panel,"west-frames-"+i,"高位支护（0–2，仅废弃矿道）",w.frames??0);
      });
      button(panel,"应用西线岩墙",()=>commit(area=>{
        area.caveStudy!.west=area.caveStudy!.west!.map((w,i)=>{
          const profile=field("west-profile-"+i).value as typeof w.profile;
          const count=num("west-frames-"+i);
          const {frames:_,...other}=w;
          return {...other,profile,relief:num("west-relief-"+i),...(profile==="stope"&&count?{frames:count}:{})};
        });
      },"已重新构建西线岩墙"),"wide action","apply-west-dry");
    }else{
      title(panel,a.caveStudy.preserveLegacy?"矿脉 · 原位保护试样":"矿脉 · 旧审图样板");
      note(panel,"只调整旧通道的岩层，不移动路网。选择预设后点击应用，再点「游戏试走」看真实洞壁。");
      const opts=Object.fromEntries(Object.entries(strata).map(([k,v])=>[k,v.label]));
      a.caveStudy.beds.forEach((b,i)=>input(panel,"bed-preset-"+i,b.target,b.preset,opts));
      button(panel,"应用岩层预设",()=>commit(area=>{
        area.caveStudy!.beds=area.caveStudy!.beds.map((b,i)=>{
          const preset=field("bed-preset-"+i).value as Lithology;
          return preset===b.preset?b:{target:b.target,preset};
        });
      },"已重新生成选中岩层"),"wide action","apply-strata");
      note(panel,"轮廓为原通道占地。彩色区分岩相，金色圈为不可侵入的原有支撑净空。");
    }
    title(panel, "区域边界 · 米");
    tag(
      panel,
      "div",
      b[0] + ", " + b[1] + "  →  " + b[2] + ", " + b[3],
      "stamp",
    );
    input(panel, "project-name", "名称", a.title);
    input(panel, "seed", "场景种子", a.seed);
    input(panel, "budget", "面数预算", a.budget ?? 2000000);
    button(
      panel,
      "按参数重新生成",
      () =>
        commit((a) => {
          a.title = field("project-name").value;
          a.seed = num("seed");
          a.budget = num("budget");
        }, "已按相同规则更新"),
      "wide action",
      "regenerate",
    );
    title(panel, "试走起点 · " + a.start[3]);
    note(panel, xyz(a.start));
    button(
      panel,
      "点选起点",
      () => {
        placement = "start";
        hint("在当前层单击设置试走起点");
      },
      "wide",
      "select-start",
    );
    button(panel, "跳到起点", () => focus(a.start), "wide", "goto-start");
    const details = tag(panel, "details");
    tag(details, "summary", "＋ 单独设计新区");
    input(
      details,
      "new-id",
      "区域 ID",
      "new-" + (edits.value.areas.length + 1),
    );
    input(details, "new-name", "名称", "未命名区域");
    input(details, "new-x", "中心 X", -199);
    input(details, "new-z", "中心 Z", 143);
    input(details, "new-radius", "半宽", 23);
    button(details, "添加区域", addArea, "wide");
    const waterPanel = tag(panel, "details");
    tag(waterPanel,"summary","水域 · 流场和生态预览");
    note(waterPanel,"共享 S4 水域 JSON。青色为岸线或中心线，金色为 2.5 秒流速示意。此草稿不进入正式地图或更新包。");
    const raw=tag(waterPanel,"textarea");
    raw.id="water-plan";
    raw.setAttribute("aria-label","水域 API 1");
    raw.rows=7; raw.style.width="100%";
    raw.value=fmt(a.previewWater??{schema:1,world:"windstars",bounds:b,seed:a.seed,bodies:[]});
    button(waterPanel,"校验并预览",()=>{
      const plan=JSON.parse(raw.value);
      commit(area=>{area.previewWater=plan},"已更新独立水域预览");
    },"wide","water-apply");
    const review=result().water;
    if(review) {
      waterPanel.open=true;
      note(waterPanel,review.paths.length+" 处水体 · "+review.falls.length+" 条瀑布 · "+review.habitats.length+" 处生态 · "+review.warnings.length+" 条警告");
      for(const f of review.falls) note(waterPanel,f.id+" · "+f.seconds.toFixed(2)+" 秒 → "+(f.actual??"无受水区"));
      button(waterPanel,"导出勘测记录",()=>saveFile(a.id+"-water-review.json",fmt(review)),"wide","water-export");
    }
    button(panel, "查看 / 编辑工程 JSON", openSource, "wide", "open-source");
    button(
      panel,
      "载入栖灯谷样例",
      () => {
        const candidate = parseProject(demo);
        active = 0;
        commit((_, p) => Object.assign(p, candidate), "已载入样例");
        activateArea(0);
      },
      "wide",
      "example",
    );
    hint("拖动旋转 · 右键平移 · 滚轮缩放");
  }
  function paintOptions() {
    title(panel, "局部笔刷");
    input(panel, "brush", "形态", "raise", brushes);
    input(panel, "radius", "半径 m", 6);
    input(panel, "amount", "值 / 高度", 1.5);
    input(panel, "inner", "硬度 0–.98", 0.15);
    input(panel, "surface", "涂层", "", { "": "保留", ...materials });
    input(panel, "linear", "双点划线", false);
    note(
      panel,
      "单击写入局部地形。双点划线用于河道、峡谷与坡面。平整值是绝对海拔；平滑强度 0–1。",
    );
    button(
      panel,
      "取消划线",
      () => {
        brushStart = undefined;
        draft = [];
        refresh();
      },
      "wide",
    );
    hint("仅地表 · 单击应用，Ctrl Z 撤销");
  }
  let sceneOwnership:Record<string,string>={}, continuousOwnership:Record<string,string>={};
  function scatterOptions() {
    title(panel, "原件适配 · 八类场景");
    const choices=Object.fromEntries(sceneExamples.map((c,i)=>[String(i),sceneKinds[c.template as keyof typeof sceneKinds][0]]));
    input(panel,"compose-choice","已勘配方","0",choices);
    const recipes=document.createElement("textarea");
    recipes.id="compose-recipe";recipes.rows=8;recipes.style.width="100%";panel.appendChild(recipes);
    button(panel,"载入参数样例",()=>{
      recipes.value=JSON.stringify(sceneExamples[Number(field("compose-choice").value)],null,2);
    },"wide","compose-load");
    button(panel,"生成独立样板",()=>{
      if(!recipes.value.trim())throw Error("先载入或粘贴场景 JSON");
      const run=applySceneBatch(edits.value,JSON.parse(recipes.value),sceneOwnership);
      assertReady(compile(run.project));
      sceneOwnership=run.ownership;
      if(run.affected.length)commit((_,p)=>{p.areas=run.project.areas;},
         "生成 "+run.affected.length+" 区，暂缓资源 "+run.held.length);
      const id=run.affected.at(-1)??run.unchanged.at(-1);
      if(id)activateArea(run.project.areas.findIndex(a=>a.id===id));
      if(!run.affected.length)say("输入完全相同，没有重写工程");
    },"wide action","compose-preview");
    button(panel,"载入原矿区连续配方",()=>{recipes.value=JSON.stringify(continuousExample,null,2);},"wide","compose-load-continuous");
    button(panel,"局部更新原岩壳",()=>{
      const run=applyContinuous(edits.value,JSON.parse(recipes.value),continuousOwnership);
      assertReady(compile(run.project));
      continuousOwnership=run.ownership;
      const n=run.report.filter(s=>s.state==="applied").length;
      if(n)commit((_,p)=>{p.areas=run.project.areas;},"组合 "+n+" 段原岩壳；仍需真实试走");
      else say("原岩壳未变，保持前次成果");
      activateArea(run.project.areas.findIndex(a=>a.id===run.area));
    },"wide","compose-continuous");
    note(panel,"严格使用主地图的真实层级和素材。按原地形／站台接入，独立试走前不属于正式地图。");
    title(panel, "区域生成");
    input(panel, "template", "模板", "forest", types);
    input(panel, "area-size", "半径 m", 12);
    input(panel, "count-gen", "数量", 8);
    input(panel, "density", "密度", 1);
    input(panel, "spacing", "间距 m", 2.8);
    input(panel, "max-slope", "最大坡度", 0.65);
    input(panel, "style", "色彩", "jade", {
      jade: "青碧",
      indigo: "靛青",
      amber: "琥珀",
    });
    input(panel, "low", "最小缩放", 0.75);
    input(panel, "high", "最大缩放", 1.15);
    input(panel, "substrate", "地表", "", { "": "任意", ...materials });
    note(
      panel,
      "点击放置模板中心。锁定对象保持原位；自动避让道路与站台。建筑请预留平地，洞厅须选地下。",
    );
    hint("单击地图生成场景");
  }
  function routeOptions() {
    title(panel, "节点路线");
    input(panel, "line-title", "名称", "");
    input(panel, "line-kind", "路线", "path", pathKinds).onchange = () => {
      const k = field("line-kind").value;
      field("drape").checked = !["stone", "suspension", "timber"].includes(k);
      field("line-color").value =
        k === "timber" ? "#b87442" : k === "stone" ? "#988d85" : "#d9bb82";
    };
    input(panel, "width", "宽度 m", 4);
    input(panel, "bend", "曲率", 0.5);
    input(panel, "grade", "最大坡度", 0.6);
    input(panel, "headroom", "通道净高", 5);
    input(panel, "post", "支撑间距", 5);
    input(panel, "sag", "下垂 m", 0);
    input(panel, "line-color", "路面", "#d9bb82");
    input(panel, "drape", "道路贴地", true);
    input(panel, "smooth-path", "弧形隧道", true);
    const line = row(panel);
    button(line, "退一节点", () => {
      draft.pop();
      refresh();
    });
    button(line, "清除草线", () => {
      draft = [];
      editing = "";
      refresh();
    });
    button(panel, "生成路线", finish, "wide action", "finish-line");
    note(
      panel,
      "切层后可继续绘制。出地坡道从地下画到地表；升降梯自动锁定 XZ。停靠平台沿用统一载具。",
    );
    hint("连续点选节点 · 右侧修改坐标");
  }
  function componentOptions() {
    const list = objects();
    title(panel, "摆放与多选");
    input(panel, "choose-model", "模型", model, arr(models)).onchange = () => {
      model = field("choose-model").value;
    };
    const tools = row(panel);
    button(tools, "点选对象", () => {
      placement = "select";
      hint("按 Shift 或多选追加");
    });
    button(
      tools,
      "添加模型",
      () => {
        placement = "model";
        hint("单击地图放置 " + model);
      },
      "",
      "add-model",
    );
    input(panel, "multiple", "多选", false);
    input(panel, "step", "网格 m", 0.5);
    input(panel, "snap-ground", "贴地", true);
    title(panel, "变换选中");
    input(panel, "tx", "移动 X", 0);
    input(panel, "ty", "移动 Y", 0);
    input(panel, "tz", "移动 Z", 0);
    input(panel, "rot", "旋转 °", 0);
    input(panel, "scale", "缩放倍率", 1);
    input(panel, "align", "对齐", "", {
      "": "不对齐",
      x: "同一 X",
      z: "同一 Z",
    });
    const ops = () => ({
      dx: num("tx"),
      dy: num("ty"),
      dz: num("tz"),
      angle: num("rot"),
      scale: num("scale"),
      snap: num("step"),
      ground: field("snap-ground").checked,
      align: (field("align").value || undefined) as "x" | "z" | undefined,
    });
    const pair = row(panel);
    button(pair, "应用变换", () => changeObjects(ops()), "action", "transform");
    button(
      pair,
      "复制",
      () => {
        const a = current(),
          members = objects().map((o) => ({ ...o, lock: false }));
        if (!members.length) throw Error("请先选择模型");
        const copies = transform(
          members,
          { ...ops(), dx: num("tx") || 3 },
          result().terrain.y,
        );
        const ids = new Set(a.objects.map((o) => o.id).concat(a.removed));
        let k = 1;
        for (const item of copies) {
          while (ids.has("copy-" + a.id.slice(0, 14) + "-" + k)) k++;
          item.id = "copy-" + a.id.slice(0, 14) + "-" + k++;
          delete item.group;
        }
        commit((a) => override(a, copies), "已复制", true);
        selected = new Set(copies.map((x) => x.id));
        refresh();
      },
      "",
      "copy-object",
    );
    const lock = row(panel);
    button(lock, "锁定", () => changeObjects({ lock: true }), "", "pin");
    button(lock, "解锁", () => changeObjects({ lock: false }), "", "unpin");
    const more = row(panel);
    button(more, "替换模型", () => changeObjects({ model }));
    button(
      more,
      "移除所选",
      () => {
        commit((a) => remove(a, objects()), "已删除", true);
        selected.clear();
        refresh();
      },
      "red",
      "delete-selected",
    );
    input(panel, "tone", "色调", "#82c596");
    button(
      panel,
      "调整色调",
      () => changeObjects({ tint: parseColor("tone") }),
      "wide",
    );
    title(panel, "预制组件");
    input(
      panel,
      "group-name",
      "组合名",
      "组合 " + (edits.value.prefabs.length + 1),
    );
    button(
      panel,
      "选中另存为预制",
      () =>
        commit(
          (_, p) => makePrefab(p, objects(), field("group-name").value),
          "已保存至工程组件库",
        ),
      "wide",
      "store-prefab",
    );
    if (edits.value.prefabs.length) {
      input(
        panel,
        "prefab",
        "预制",
        edits.value.prefabs[0].id,
        Object.fromEntries(edits.value.prefabs.map((p) => [p.id, p.title])),
      );
      button(
        panel,
        "摆放预制",
        () => {
          placement = "prefab";
          hint("点击布置整组");
        },
        "wide",
        "add-prefab",
      );
    }
    const group = row(panel);
    button(group, "观景标记", () => {
      placement = "mark";
      hint("单击地图添加可发现标记");
    });
    button(group, "放置组件", () => {
      placement = "structure";
      hint("单击地图放置组件");
    });
    input(panel, "structure", "原生组件", "lamp", {
      lamp: "灯具",
      inn: "木屋",
      hall: "观景亭",
      platform: "站台",
    });
    hint("点击模型 · Shift 多选 · 组合后再次摆放");
  }
  function environment() {
    const env = current().atmosphere.find((e) => e.layer === layer);
    title(panel, "当前图层 · " + layer);
    input(panel, "ambient", "环境色", hex(env?.ambient ?? 0xf7edcd));
    input(panel, "fog-color", "雾色", hex(env?.fogColor ?? 0x94c6db));
    input(panel, "fog", "浓度", env?.fog ?? 0.003);
    input(panel, "strength", "混合 0–1", env?.strength ?? 0.45);
    button(
      panel,
      "应用本层氛围",
      () =>
        commit((a) => {
          const patch: Atmosphere = {
            layer,
            ambient: parseColor("ambient"),
            fogColor: parseColor("fog-color"),
            fog: num("fog"),
            strength: num("strength"),
            lights: env?.lights ?? [],
          };
          a.atmosphere = a.atmosphere
            .filter((e) => e.layer !== layer)
            .concat(patch);
        }, "环境已更新"),
      "wide action",
      "apply-env",
    );
    title(panel, "区域灯光");
    input(panel, "lamp-color", "灯色", "#ffcc77");
    input(panel, "intensity", "强度", 16);
    input(panel, "reach", "照距 m", 9);
    input(panel, "raise-lamp", "高度偏移", 2.5);
    button(
      panel,
      "单击布灯",
      () => {
        placement = "light";
        hint("单击当前层放置光源");
      },
      "wide",
      "place-light",
    );
    for (const [i, l] of (env?.lights ?? []).entries())
      button(
        panel,
        "移除光源 " + (i + 1) + " · " + xyz(l.at),
        () =>
          commit(
            (a) =>
              a.atmosphere.find((e) => e.layer === layer)!.lights.splice(i, 1),
            "已移除光源",
          ),
        "wide",
      );
    title(panel, "昼夜与天气预览");
    input(panel, "hour", "时刻 0–24", hour).onchange = () => {
      hour = Math.min(24, Math.max(0, num("hour")));
      show();
    };
    input(panel, "weather-preview", "天气", weather, {
      "0": "晴空",
      "1": "薄雾",
      "2": "降雨",
    }).onchange = () => {
      weather = num("weather-preview");
      show();
    };
    note(
      panel,
      "编辑视图显示光色与雾量；游戏试走使用真实昼夜、天气及降雨效果。",
    );
    hint("当前层光色 · 试走同步天气");
  }
  function checks() {
    const diff = compareBuild(checkpoint, built);
    title(panel, "相对上次保存");
    note(
      panel,
      "新增 " +
        diff.added.length +
        " · 移除 " +
        diff.removed.length +
        " · 改动 " +
        diff.changed.length +
        " · 地形采样 " +
        diff.terrain.reduce((s, v) => s + v.samples, 0),
    );
    button(
      panel,
      "下载增量清单",
      () => saveFile("changes.json", fmt(diff)),
      "wide",
    );
    button(
      panel,
      "导出规划预览",
      () =>
        saveFile(
          current().id + ".svg",
          previewSvg(built, active),
          "image/svg+xml",
        ),
      "wide",
      "svg",
    );
    button(
      panel,
      "导出检查报告",
      () =>
        saveFile(
          "survey.json",
          fmt({
            summary: built.summary,
            findings: built.findings,
            trial: "NOT VERIFIED IN EDITOR",
          }),
        ),
      "wide",
    );
    button(
      panel,
      "使用资源与授权",
      () => saveFile("selection.json", fmt(result().audit)),
      "wide",
    );
    title(panel, "交付分类");
    note(
      panel,
      "工程文件用于编辑；地形、路线与运行时改动必须由 CLI 完成试走和核心构建。这里不签发内容包。",
    );
    button(panel, "切换到工程 JSON", openSource, "wide");
    hint("静态校验不能代替游戏实走");
  }
  function options() {
    assetHost.hidden = mode !== "assets";
    panel.replaceChildren();
    for (const [k, v] of Object.entries(tabs))
      activate("mode-" + k, k === mode);
    if (mode === "design") projectOptions();
    if (mode === "terrain") paintOptions();
    if (mode === "scatter") scatterOptions();
    if (mode === "ways") routeOptions();
    if (mode === "objects") componentOptions();
    if (mode === "env") environment();
    if (mode === "check") checks();
    if (mode === "assets") {
      if (!liveLibrary) {
        mountAssetPanel(
          assetHost,
          (m) => {
            model = m;
            switchTab("objects");
            placement = "model";
            hint("单击地图摆放 " + m);
          },
          host.library,
          host.r,
        );
        liveLibrary = true;
      }
      hint("可选模型可放置 · 候选仅供预览");
    }
  }
  function refresh() {
    const a = current(),
      r = result(),
      sum = built.summary[active];
    const pick = el<HTMLSelectElement>("area");
    pick.replaceChildren();
    edits.value.areas.forEach((area, i) =>
      pick.add(new Option(area.title, String(i))),
    );
    pick.value = String(active);
    el<HTMLButtonElement>("undo").disabled = !edits.canUndo && !draft.length;
    el<HTMLButtonElement>("redo").disabled = !edits.canRedo;
    activate("before", before);
    activate("labels", labels);
    el("area-title").textContent = a.title;
    const stats = el("metrics");
    stats.replaceChildren();
    for (const [k, v] of [
      ["地形采样", sum.editedMeters],
      ["模型实例", sum.models],
      ["道路与桥梁", sum.ways],
      ["实例三角面", sum.triangles],
    ] as const) {
      const kpi = tag(stats, "div", "", "metric");
      tag(kpi, "b", v.toLocaleString("en-US"));
      tag(kpi, "span", k);
    }
    const issues = el("review");
    issues.replaceChildren();
    const blocked = built.findings.filter((f) => f.level === "error").length;
    tag(
      issues,
      "div",
      blocked
        ? blocked + " 项阻止试走"
        : "✓ 静态检查通过 · " + built.findings.length + " 项提示",
      blocked ? "review bad" : "review",
    );
    for (const f of built.findings) {
      const b = button(
        issues,
        f.msg,
        () => {
          if (f.at) focus(f.at);
        },
        "flag " + f.level,
      );
      tag(b, "small", f.code + " · " + f.item);
    }
    el<HTMLButtonElement>("test").disabled = !!blocked;
    inspector.replaceChildren();
    if (mode === "ways" && draft.length) {
      title(inspector, "草线节点 · " + draft.length);
      for (const [i, p] of draft.entries()) {
        const n = tag(inspector, "div", "", "row");
        p.forEach((v, j) => {
          const c = tag(n, "input");
          c.value = String(v);
          c.type = j === 3 ? "text" : "number";
          c.step = "any";
          c.disabled = j === 3;
          c.onchange = () => {
            if (j < 3) p[j] = Number(c.value);
            show();
          };
        });
        button(n, "×", () => {
          draft.splice(i, 1);
          refresh();
        });
      }
    }
    if (selected.size) {
      const list = objects();
      title(
        inspector,
        "选中 " + list.length + " · 锁定 " + list.filter((o) => o.lock).length,
      );
      if (list[0]) note(inspector, list[0].model + " · " + xyz(list[0].at));
      const pair = row(inspector);
      button(pair, "聚焦所选", () => {
        if (list[0]) focus(list[0].at);
      });
      button(pair, "清除选择", () => {
        selected.clear();
        refresh();
      });
    }
    title(inspector, "本层对象");
    const catalogue = tag(inspector, "div", "", "catalogue");
    for (const o of [
      ...a.ways,
      ...a.features,
      ...r.district.structures,
      ...a.templates,
    ]) {
      const pt =
        "nodes" in o
          ? o.nodes[0]
          : "points" in o
            ? o.points.find((p) => p[3] === layer)
            : o.at;
      if (!pt || pt[3] !== layer) continue;
      const summary =
        "nodes" in o
          ? routes[o.kind]
          : "points" in o
            ? kinds[o.kind]
            : "count" in o
              ? types[o.kind]
              : o.kind;
      const b = button(
        catalogue,
        "title" in o ? o.title : o.id,
        () => {
          focusId = o.id;
          focus(pt);
        },
        focusId === o.id ? "active" : "",
      );
      tag(b, "span", summary);
    }
    if (mode === "objects") {
      const l = tag(inspector, "div", "", "catalogue");
      title(l, "实例 · " + r.selected.length);
      for (const o of r.selected.filter((o) => o.at[3] === layer)) {
        const b = button(
          l,
          (o.lock ? "◆ " : "") + o.title,
          () => choose(o.id, field("multiple").checked),
          selected.has(o.id) ? "active" : "",
        );
        b.dataset.instance = o.id;
      }
    }
    if (focusId) {
      const line = [...a.ways, ...a.features].find((o) => o.id === focusId);
      const gen = a.templates.find((t) => t.id === focusId);
      if (line && ("nodes" in line || line.points.length > 1))
        button(inspector, "编辑所选路线", () => editLine(line), "wide");
      if (gen || line || a.structures.some((o) => o.id === focusId))
        button(
          inspector,
          "移除此项",
          () =>
            commit((a) => {
              a.features = a.features.filter((o) => o.id !== focusId);
              a.ways = a.ways.filter((o) => o.id !== focusId);
              a.structures = a.structures.filter((o) => o.id !== focusId);
              a.templates = a.templates.filter((o) => o.id !== focusId);
              focusId = "";
            }, "已移除"),
          "wide red",
        );
    }
    show();
  }
  function choose(id: string | undefined, multi = false) {
    if (!multi) selected.clear();
    if (id) {
      const target = result().selected.find((o) => o.id === id);
      if (target) {
        const ids = (
          target.group && !multi
            ? result().selected.filter((o) => o.group === target.group)
            : [target]
        ).map((o) => o.id);
        for (const ref of ids)
          if (selected.has(ref)) selected.delete(ref);
          else selected.add(ref);
      } else focusId = id;
    }
    refresh();
  }
  function place(p: Point) {
    const [x, y, z, l] = p;
    if (placement === "start") {
      placement = "select";
      commit((a) => (a.start = p), "已设置试走起点");
      return;
    }
    if (mode === "terrain") {
      if (l !== "L0") throw Error("请先切到 L0 地表");
      const line = field("linear").checked;
      if (line && !brushStart) {
        brushStart = p;
        draft = [p];
        refresh();
        hint("再点一次确定划线终点");
        return;
      }
      const [a, , c] = brushStart ?? p;
      const s: Brush = {
        x: a,
        z: c,
        radius: num("radius"),
        value: num("amount"),
        kind: field("brush").value as Brush["kind"],
        inner: num("inner"),
      };
      if (line) s.end = [x, z];
      if (field("surface").value)
        s.material = field("surface").value as Surface;
      draft = [];
      brushStart = undefined;
      commit((a) => a.strokes.push(s), "笔刷 " + brushes[s.kind], true);
      return;
    }
    if (mode === "scatter") {
      const t: Template = {
        id: nextId(current(), "gen-" + current().id.slice(0, 14)),
        kind: field("template").value as Template["kind"],
        at: p,
        radius: num("area-size"),
        count: num("count-gen"),
        density: num("density"),
        spacing: num("spacing"),
        grade: num("max-slope"),
        scale: [num("low"), num("high")],
        style: field("style").value as Template["style"],
      };
      if (field("substrate").value)
        t.materials = [field("substrate").value as Surface];
      commit((a) => a.templates.push(t), "已生成 " + types[t.kind], true);
      return;
    }
    if (mode === "ways") {
      const kind = field("line-kind").value,
        prev = draft.at(-1);
      if (prev && kind === "lift") {
        p[0] = prev[0];
        p[2] = prev[2];
        if (l === "L0") p[1] = mm(result().terrain.y(p[0], p[2]) + 0.12);
      }
      if (
        prev &&
        (kind === "portal" ||
          (kind === "tunnel" && !field("smooth-path").checked))
      ) {
        if (Math.abs(x - prev[0]) > Math.abs(z - prev[2])) p[2] = prev[2];
        else p[0] = prev[0];
        if (l === "L0") p[1] = mm(result().terrain.y(p[0], p[2]));
      }
      draft.push(p);
      refresh();
      say("已绘 " + draft.length + " 节点");
      return;
    }
    if (placement === "light") {
      commit((a) => {
        let e = a.atmosphere.find((e) => e.layer === l);
        if (!e) {
          e = {
            layer: l,
            fogColor: parseColor("fog-color"),
            ambient: parseColor("ambient"),
            fog: num("fog"),
            strength: num("strength"),
            lights: [],
          };
          a.atmosphere.push(e);
        }
        e.lights.push({
          at: [x, y + num("raise-lamp"), z, l],
          color: parseColor("lamp-color"),
          intensity: num("intensity"),
          range: num("reach"),
        });
      }, "区域灯光已放置");
      return;
    }
    if (placement === "mark")
      commit(
        (a) =>
          a.features.push({
            kind: "mark",
            id: nextId(a, "mark-" + a.id.slice(0, 14)),
            title: "观景点 " + a.features.length,
            points: [p],
          }),
        "标记已放置",
        true,
      );
    if (placement === "structure")
      commit(
        (a) => {
          const kind = field("structure").value as Structure["kind"];
          a.structures.push({
            kind,
            id: nextId(a, "native-" + a.id.slice(0, 14)),
            title: "原生组件 " + (a.structures.length + 1),
            at: [x, mm(y + (kind === "inn" ? 0.14 : 0)), z, l],
            color: kind === "lamp" ? 0xffbe63 : 0x256268,
            scale: 1,
            yaw: 0,
          });
        },
        "已放置组件",
        true,
      );
    if (placement === "model") {
      const asset = requireApproved(model);
      const item: Placement = {
        id: nextId(current(), "manual-" + current().id.slice(0, 14)),
        at: p,
        title: asset.title,
        model: asset.name,
        yaw: num("rot"),
        scale: num("scale"),
        solid: asset.collision !== "none",
      };
      commit((a) => a.objects.push(item), "模型已放置", true);
      selected = new Set([item.id]);
      refresh();
    }
    if (placement === "prefab") {
      const prefab = edits.value.prefabs.find(
        (g) => g.id === field("prefab").value,
      )!;
      commit(
        (a) => {
          const added = placePrefab(
            a,
            prefab,
            p,
            {
              angle: num("rot"),
              scale: num("scale"),
              snap: num("step"),
              ground: field("snap-ground").checked,
            },
            result().terrain.y,
          );
          selected = new Set(added.map((x) => x.id));
        },
        "预制已放置",
        true,
      );
    }
  }
  Object.entries(tabs).forEach(([key, label], i) => {
    const b = button(
      el("tabs"),
      label,
      () => switchTab(key as Mode),
      "",
      "mode-" + key,
    );
    const n = document.createElement("span");
    n.textContent = "0" + (i + 1);
    b.prepend(n);
  });
  const layers = el<HTMLSelectElement>("layer");
  for (const [i, l] of LAYERS.entries())
    layers.add(
      new Option(l + " · " + ["地湖", "矿脉", "地表", "云巅", "星空"][i], l),
    );
  layers.onchange = () => {
    level(layers.value as Layer, true);
    refresh();
  };
  field("alt").onchange = () => {
    alt = num("alt");
    show();
  };
  field("area").onchange = () => activateArea(num("area"));
  let down = [0, 0];
  canvas.addEventListener("pointerdown", (e) => {
    down = [e.clientX, e.clientY];
  });
  canvas.addEventListener("pointermove", (e) => {
    const v = view.hit(e, layer, alt);
    if (v)
      el("pos").textContent =
        layer +
        " · " +
        v
          .toArray()
          .map((n) => n.toFixed(1))
          .join(" / ");
  });
  canvas.addEventListener("pointerup", (e) =>
    run(() => {
      if (e.button || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5)
        return;
      if (before) throw Error("请先退出原图对比");
      if (
        placement === "select" &&
        !["terrain", "ways", "scatter"].includes(mode)
      ) {
        const id = view.pick(e);
        if (
          id &&
          mode !== "objects" &&
          result().selected.some((o) => o.id === id)
        )
          switchTab("objects");
        choose(id, e.shiftKey || !!field("multiple")?.checked);
        return;
      }
      const v = view.hit(e, layer, alt);
      if (!v) return;
      const r =
        mode === "objects"
          ? Math.max(0, num("step"))
          : mode === "ways"
            ? 1
            : 0.1;
      const snap = (x: number) => mm(r ? Math.round(x / r) * r : x),
        x = snap(v.x),
        z = snap(v.z);
      if (!within(current().bounds, x, z)) throw Error("请在金色边界内放置");
      place([x, mm(layer === "L0" ? result().terrain.y(x, z) : alt), z, layer]);
    }),
  );
  window.onkeydown = (e) => {
    if (source.open) return;
    if (e.key === "Escape") {
      draft = [];
      placement = "select";
      brushStart = undefined;
      refresh();
      hint("已结束操作");
      return;
    }
    if (
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLTextAreaElement
    )
      return;
    if (e.ctrlKey || e.metaKey) {
      if (e.key.toLowerCase() === "z") {
        e.preventDefault();
        step(e.shiftKey);
      } else if (e.key.toLowerCase() === "y") {
        e.preventDefault();
        step(true);
      } else if (e.key.toLowerCase() === "s") {
        e.preventDefault();
        run(save);
      }
    }
  };
  action("undo", () => step());
  action("redo", () => step(true));
  action("save", save);
  action("export", () => {
    saveFile("windstars.studio.json", fmt(edits.value));
    say("已导出编辑工程，不是游戏内容包");
  });
  action("import", () => field("file").click());
  field("file").onchange = async () => {
    const file = field("file").files?.[0];
    field("file").value = "";
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return say("工程超过 2 MiB", true);
    const raw = await file.text();
    run(() => {
      replace(parseProject(JSON.parse(raw)));
      say("已导入工程");
    });
  };
  action("test", trial);
  action("fit", () => zoom());
  action("plan", () => host.view(ctrl.target.clone(), camera.zoom));
  action("angle", () => host.view(ctrl.target.clone(), camera.zoom, true));
  action("labels", () => {
    labels = !labels;
    refresh();
  });
  action("before", () => {
    before = !before;
    refresh();
  });
  action("cancel-source", () => source.close());
  action("apply-source", () => {
    try {
      const p = parseProject(JSON.parse(field("source").value));
      const next = compile(p);
      edits.apply((v) => Object.assign(v, p));
      active = 0;
      built = next;
      source.close();
      switchTab("design");
      zoom();
      say("数据已更新");
    } catch (e) {
      el("source-status").textContent = String(e);
    }
  });
  level("L0");
  switchTab("design");
  zoom();
  say(
    loadWarning ||
      "区域工作流就绪 · " + current().title + " · 地形与道路使用统一数据",
    !!loadWarning,
  );
}
