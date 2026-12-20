import {
  wayGoals,
  wayGoal,
  wayMarks,
  wayNodes,
} from "../cartography/wayfinding";
import { pool } from "../cartography/water/map";
import type { Layer } from "../core/protocol";
import { atlas, el } from "../map";
import type { WorldCore } from "../world/world";
import type { CaveGuide } from "./wayfinding";

export function showWayLayer(
  layer: Layer,
  current: Layer,
  x: number,
  z: number,
  stars: Parameters<typeof atlas>[2],
  open: number[],
  pilgrimage: Parameters<typeof atlas>[4],
  world: WorldCore,
  guide: CaveGuide,
  choose: (id: string) => void,
  inspect?: (id: string) => void,
) {
  const journey = el("journey");
  journey.dataset.navigation = "true";
  const intro = document.createElement("p");
  intro.id = "wayTop";
  intro.textContent = guide.available
    ? "点编号步行导航，点地标查看详情。双指缩放，单指拖动。"
    : "此工坊草图未配套正式矿道路线；可继续查看层级。";
  const list = document.createElement("div");
  list.id = "wayList";
  list.setAttribute("aria-label", "当前图层的导航地点");
  const details = document.createElement("p");
  details.id = "wayDetails";
  details.setAttribute("role", "status");
  const active = document.createElement("strong");
  active.textContent = guide.target
    ? "正在引导 · " + wayNodes[guide.target.node].title
    : layer.startsWith("L-")
      ? "矿区通行图"
      : "步行导航";
  details.append(
    active,
    document.createElement("br"),
    guide.target
      ? "关闭地图后继续按标线行走；可在这里清除。"
      : layer.startsWith("L-")
        ? "主线走干路。悬瀑望台需原路返回。"
        : "仅引导已勘定的路线。其他地点可在「地标」中追踪方位。",
  );
  const rows = guide.available
    ? wayGoals.filter((g) => wayNodes[g.node].layer === layer)
    : [];
  for (const g of rows) {
    const n = wayNodes[g.node],
      mark = wayMarks[g.kind],
      b = document.createElement("button");
    b.type = "button";
    b.dataset.wayGoal = g.id;
    b.setAttribute("aria-pressed", String(guide.target?.id === g.id));
    b.setAttribute("aria-label", n.title + " · " + layer + " · " + mark.title);
    const badge = document.createElement("span");
    badge.className = "way-code";
    badge.style.color = mark.color;
    badge.textContent = g.code;
    const words = document.createElement("span");
    words.append(n.title);
    const note = document.createElement("small");
    note.textContent = mark.title + " · " + Math.round(n.y) + " m · " + g.note;
    words.append(note);
    b.append(badge, words);
    b.onclick = () => choose(g.id);
    list.append(b);
  }
  if (!rows.length) {
    const none = document.createElement("h3");
    none.textContent = layer.startsWith("L+")
      ? "本层还没有已验证的步行导航。"
      : "本层暂无已勘定的导航地点。";
    list.append(none);
  }
  const registry = [...world.markers, ...world.points];
  const other = registry.filter((m) => m.layer === layer && !wayGoal(m.id));
  if (other.length) {
    const group = document.createElement("details"),
      head = document.createElement("summary");
    head.textContent = "其它地标 · 暂无路线";
    group.append(head);
    for (const m of other) {
      const names = registry.filter(
        (n) => n.layer === m.layer && n.title === m.title,
      );
      const b = document.createElement("button"),
        badge = document.createElement("span"),
        words = document.createElement("span");
      b.type = "button";
      b.dataset.wayUnsurveyed = m.id;
      badge.className = "way-code";
      badge.style.color = wayMarks.wet.color;
      badge.textContent = "—";
      // Separate identical display names by their stable location, never
      // use display text as an ID or leave an ambiguous route click silent.
      words.textContent =
        m.title +
        (names.length > 1 ? " · " + m.id.split(".").slice(-2).join("/") : "");
      b.append(badge, words);
      b.onclick = () => {
        const wet = !!pool(m.at);
        details.textContent =
          m.title +
          " · " +
          layer +
          (wet
            ? "：属于水下探索，当前没有干路导航。"
            : "：暂无核验的实体路线，地图不会给出穿越岩壁的直线。");
      };
      group.append(b);
    }
    list.append(group);
  }
  const canvas = atlas(x, z, stars, open, pilgrimage, layer, world, current, {
    goals: rows,
    inspect,
    plan: guide.plan,
    selected: guide.target?.id,
    choose,
    ambiguous: (ids) => {
      details.textContent =
        "这里有多个标记，请从右侧或下方列表选择：" +
        ids
          .map((id) => wayGoal(id))
          .map((g) => g && wayNodes[g.node].title)
          .join("、");
      const first = Array.from(
        list.querySelectorAll<HTMLButtonElement>("[data-way-goal]"),
      ).find((b) => ids.includes(b.dataset.wayGoal!));
      first?.focus({ preventScroll: true });
      first?.scrollIntoView({ block: "nearest" });
    },
  });
  const legend = document.createElement("div");
  legend.id = "wayLegend";
  for (const mark of Object.values(wayMarks)) {
    const item = document.createElement("span");
    item.style.color = mark.color;
    item.textContent = mark.glyph + " " + mark.title;
    legend.append(item);
  }
  const footer = document.createElement("div");
  footer.id = "wayFooter";
  const back = document.createElement("button");
  back.type = "button";
  back.id = "wayReturn";
  back.textContent = "返回游戏";
  back.onclick = () => journey.closest("dialog")?.close();
  footer.append(back);
  journey.replaceChildren(intro, canvas, list, details, legend, footer);
}
