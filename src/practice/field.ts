// Optional field controls for the isolated C03 world package. No court floor,
// training enemies, respawn leash, new world IDs, save schema or input loop.
import type { Layer } from "../core/protocol";
import type { Adventure } from "../game";
import type { Physics } from "../physics";
import type { WorldCore } from "../world/world";
import { ground } from "../land";
import { swordKeys } from "./sword-keys";
import { revision } from "./field-release.json";
import "./field.css";

type Start = readonly [
  key: string,
  title: string,
  layer: Layer,
  hint: string,
  x: number,
  z: number,
  y?: number,
  heading?: number,
];
const east = Math.PI / 2;
// Start on walkable paths, away from the luminous travel stones. Leave
// the back of each arrival clear for the default third-person camera.
const starts: readonly Start[] = [
  ["meadow", "风语草原", "L0", "起飞与着陆", 0, 115],
  ["spar", "草原灵体", "L0", "突进与锁定", -10, 98],
  ["village", "栖灯谷", "L0", "坡道与屋檐", 117.67, 196, 8.055, east],
  ["station", "古镇索道", "L0", "步行与乘车", 58, 92],
  ["rock", "山麓岩台", "L0", "直推攀爬", 138.74, -46.28],
  ["bluff", "草坡石台", "L0", "翻越与蹬离", 28.31, 103.84, undefined, Math.PI],
  ["shore", "镜月湖畔", "L0", "奔跑入水", 68, 44, undefined, -1.27],
  ["spirit", "风岸守卫", "L0", "上挑与追斩", 36, 81],
  // Start on the open path south of the overhanging cherry canopy, and
  // on the east rail looking into the atrium, clear of its hanging crystal.
  ["gate", "银月门", "L0", "向前靠近月门", -144, -13],
  ["prism", "折光大矿厅", "L-1", "低顶与收翼", -108, -91, -9.7, -east],
  ["river", "琉璃暗河", "L-2", "向前潜过石幕", -84, -160, -26],
  ["spring", "星泉密殿", "L-2", "地下回廊", -144, -200, -26, east],
  // Look along the deck between the two stations, not through the beam.
  ["lift", "听云索道", "L+1", "左侧换乘升降台", 145, -140, 78.3, east],
  ["garden", "流芳花园", "L+2", "悬桥与滑翔", 152.5, -132, 112, east],
  ["pier", "观澜天台", "L+2", "云舟码头", 196, -139.25, 112],
  ["spire", "浮光观星岛", "L+2", "高空俯冲", 207, -178.84, 122, -east],
];

export function exploration(
  game: Adventure,
  world: WorldCore,
  phys: Physics,
  release: () => void,
  transfer: (x: number, y: number, z: number, view: number) => void,
) {
  document.title = `风与群星之境 · 全图探索 R${revision}`;
  const entry = document.createElement("button");
  entry.id = "field-open";
  entry.title = "选择全图试验点和技能  T";
  entry.textContent = "试验";
  document.querySelector(".right")!.prepend(entry);
  const info = document.createElement("dialog");
  info.id = "field-lab";
  info.setAttribute("aria-labelledby", "field-title");
  info.innerHTML = `
    <header><div><h2 id="field-title">全图试验</h2><small>R${revision}</small></div>
    <div class="field-options"><button id="field-arts" aria-pressed="true"></button>
    <button id="field-refill" aria-pressed="false">无限翼力</button>
    <button id="field-close" aria-label="返回探索">×</button></div></header>
    <div id="field-list"></div>
    <p id="field-note" role="status"></p>`;
  document.body.append(info);
  const note = info.querySelector("p")!,
    list = info.querySelector("#field-list")!,
    arts = info.querySelector<HTMLButtonElement>("#field-arts")!,
    energy = info.querySelector<HTMLButtonElement>("#field-refill")!,
    wing = document.getElementById("R")!,
    skills = document.getElementById("skills")!;
  info.querySelector<HTMLButtonElement>("#field-close")!.onclick = () =>
    info.close();
  let keys: ReturnType<typeof swordKeys> | undefined;
  let refill = false;
  function controls() {
    note.textContent = game.courtSkills
      ? "点地点前往。翼键起飞，再点滑翔。突进后点直刺，上挑后连点追斩。"
      : "点地点前往。风龙之跃和霜星降临已启用。点「风霜」切换回剑技。";
  }
  function swordMode(value: boolean) {
    game.courtSkills = value;
    game.assist.reset();
    keys?.destroy();
    keys = value ? swordKeys(game) : undefined;
    arts.setAttribute("aria-pressed", String(value));
    arts.textContent = value ? "剑技" : "风霜";
    arts.title = value ? "切换到风霜技能" : "切换到剑技";
    keys?.tick(game.climb);
    controls();
  }
  swordMode(true);
  arts.onclick = () => {
    if (
      game.left > 0 ||
      game.air ||
      game.climb ||
      game.swim ||
      game.fly ||
      game.glide
    ) {
      note.textContent = "请在地面站稳，等动作结束后再切换技能。";
      return;
    }
    swordMode(!game.courtSkills);
  };
  energy.onclick = () => {
    refill = !refill;
    energy.setAttribute("aria-pressed", String(refill));
    note.textContent = refill
      ? "翼力持续补满。飞行高度限制、体力和碰撞保持原样。"
      : "已恢复正常翼力消耗。";
  };
  for (const [key, title, layer, hint, x, z, h, view = 0] of starts) {
    const b = document.createElement("button");
    b.dataset.spawn = key;
    b.innerHTML = `<strong>${title}</strong><small><b>${layer}</b>${hint}</small>`;
    b.onclick = () => {
      if (phys.support || phys.carriers.some((c) => c.aboard(game.p))) {
        note.textContent = "请先走下交通工具，再选择地点。";
        return;
      }
      const landing = (atX: number) => {
        const q = game.p.clone().set(atX, h ?? ground(atX, z), z);
        phys.stream(q);
        q.y = phys.surface(atX, q.y, z);
        if (world.layer(q) !== layer || !phys.canStand(q)) return null;
        const restored = world.restore(world.locate(q, view));
        return restored &&
          restored.distanceTo(q) <= 0.1 &&
          world.layer(restored) === layer
          ? restored
          : null;
      };
      // A loose barrel can roll onto the spirit approach after a flight.
      // Both surveyed approaches face the same enemy and must independently
      // pass capsule, layer and restore checks. Never move the barrel.
      const safe = landing(x) ?? (key === "spar" ? landing(-8.75) : null);
      if (!safe) {
        phys.stream(game.p);
        note.textContent = "此处暂时无法站稳，保留原位置。";
        return;
      }
      transfer(safe.x, safe.y, safe.z, view);
      // Only an explicit, successful change of trial starts a fresh
      // flight. Closing the menu or travelling normally keeps the cooldown.
      game.cd.R = 0;
      info.close();
      game.toast(title + " · " + hint);
    };
    list.append(b);
  }
  const open = () => {
    if (info.open) return;
    release();
    controls();
    info.showModal();
    info.scrollTop = 0;
  };
  entry.onclick = open;
  info.onclose = () => {
    entry.blur();
    release();
  };
  let mode = "";
  return {
    open,
    info,
    get refill() {
      return refill;
    },
    get status() {
      return (
        (game.fly ? " · 飞行" : game.glide ? " · 滑翔" : "") +
        (refill ? " · ∞" : "")
      );
    },
    tick() {
      const state = game.fly ? "转入滑翔" : "风之翼";
      if (mode !== state) {
        wing.title = mode = state;
        wing.setAttribute("aria-label", state);
      }
      skills.classList.toggle("on-wall", game.climb);
      skills.classList.toggle(
        "c03-travel",
        game.courtSkills && (game.fly || game.glide || game.swim),
      );
      keys?.tick(game.climb);
    },
    sight() {
      keys?.sight();
    },
  };
}
