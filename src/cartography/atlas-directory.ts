// In-memory annotations are not waypoints. There is deliberately no storage,
// save migration, navigation edge or path to teleport by coordinate here.
import type { Layer } from "../core/protocol";
import { withinWorld } from "./active";
import type { AtlasCatalog, AtlasItem } from "./atlas-host";
import {
  icon,
  kinds,
  styles,
  type Pin,
  type PointOfInterest,
} from "./atlas-ink";

export const notes: Pin[] = [];
let sequence = 0;
export let tracking: PointOfInterest | undefined;
export function stopTracking() {
  tracking = undefined;
}
export function bearing(x: number, z: number, layer: Layer) {
  const t = tracking;
  if (!t) return;
  const d = Math.round(Math.hypot(t.x - x, t.z - z));
  const dir = ["东", "东南", "南", "西南", "西", "西北", "北", "东北"][
    (8 + Math.round((Math.atan2(t.z - z, t.x - x) * 4) / Math.PI)) % 8
  ];
  const name = Array.from(t.title);
  const s = name.length > 7 ? name.slice(0, 6).join("") + "…" : t.title;
  return (
    "◆ " +
    s +
    " · " +
    (layer !== t.layer ? t.layer + " · " : d < 3 ? "附近 · " : dir + " · ") +
    "直线 " +
    d +
    " m"
  );
}
export function makeDirectory(
  catalog: AtlasCatalog,
  layer: Layer,
  x: number,
  z: number,
  initial: string | undefined,
  action: {
    center: (p: PointOfInterest) => void;
    paint: () => void;
    inspect: (item: AtlasItem) => void;
    follow: (item: PointOfInterest) => void;
  },
) {
  const node = <K extends keyof HTMLElementTagNameMap>(tag: K, text = "") => {
    const el = document.createElement(tag);
    el.textContent = text;
    return el;
  };
  const button = (name: string, run: () => void, id = "") => {
    const b = node("button", name);
    b.type = "button";
    if (id) b.id = id;
    b.onclick = run;
    return b;
  };
  const input = (name: string, n: number) => {
    const b = node("input");
    b.type = "text";
    b.placeholder = name;
    b.maxLength = n;
    b.setAttribute("aria-label", name);
    b.autocomplete = "off";
    return b;
  };
  const panel = node("section");
  panel.id = "chartDirectory";
  const tools = node("div"),
    items = node("div"),
    card = node("section"),
    search = input("查找本层地点", 40);
  tools.className = "poi-tools";
  card.id = "poiCard";
  card.setAttribute("aria-live", "polite");
  items.id = "poiList";
  search.id = "poiSearch";
  const all = () =>
    [...notes, ...catalog.items].filter((p) => p.layer === layer);
  const find = (id?: string) => all().find((p) => p.id === id);
  let selected = find(initial ?? tracking?.id),
    adding = false;
  const distance = (p: PointOfInterest) =>
    Math.round(Math.hypot(p.x - x, p.z - z));
  const glyph = (p: PointOfInterest) => {
    const spot = node("canvas");
    spot.width = spot.height = 60;
    spot.setAttribute("aria-hidden", "true");
    const c = spot.getContext("2d")!;
    c.scale(2, 2);
    icon(c, p, 15, 15, p.id === tracking?.id);
    return spot;
  };
  function list() {
    items.replaceChildren();
    const rows = all().filter((p) =>
      (p.title + " " + (p.kind === "pin" ? styles[p.style] : kinds[p.kind]))
        .toLowerCase()
        .includes(search.value.trim().toLowerCase()),
    );
    rows.sort(
      (a, b) =>
        Number(b.id === tracking?.id) - Number(a.id === tracking?.id) ||
        Number(b.kind === "pin") - Number(a.kind === "pin") ||
        Number(b.kind === "region") - Number(a.kind === "region") ||
        distance(a) - distance(b),
    );
    for (const p of rows) {
      const row = button("", () => select(p));
      row.dataset.poi = p.id;
      row.setAttribute("aria-pressed", String(p.id === selected?.id));
      const state =
        p.kind === "pin"
          ? styles[p.style]
          : p.travel && !p.travel.unlocked
            ? "未解锁"
            : kinds[p.kind];
      row.append(
        glyph(p),
        node("span", p.title),
        node("span", state + " · " + distance(p) + " m"),
      );
      items.append(row);
    }
    if (!rows.length)
      items.append(node("p", "本层未找到。换个关键词或切换图层。"));
  }
  function add() {
    selected = undefined;
    adding = !adding;
    detail();
    list();
    action.paint();
  }
  const create = button("＋ 标记", add, "poiNew");
  search.addEventListener("input", list);
  tools.append(search, create);
  panel.append(tools, card, items);
  function select(p: PointOfInterest) {
    selected = p;
    adding = false;
    detail();
    list();
    action.center(p);
  }
  function editor(px: number, pz: number, existing?: Pin) {
    if (!Number.isFinite(px) || !Number.isFinite(pz) || !withinWorld(px, pz)) {
      card.replaceChildren(node("p", "此处在世界边界外，请在地图内选点。"));
      return;
    }
    if (!existing && notes.length >= 32) {
      card.replaceChildren(
        node("p", "本次游玩最多 32 个标记，请先移除旧标记。"),
      );
      return;
    }
    const title = input("标记名称", 16),
      kind = node("select");
    title.id = "poiName";
    title.value = existing?.title ?? "";
    kind.id = "poiKind";
    kind.setAttribute("aria-label", "标记类型");
    for (const [value, name] of Object.entries(styles)) {
      const o = node("option", name);
      o.value = value;
      kind.append(o);
    }
    kind.value = existing?.style ?? "look";
    const save = button(
      "确定",
      () => {
        const style = kind.value as Pin["style"];
        if (!Object.hasOwn(styles, style)) return;
        const name = title.value.trim() || styles[style] + "点";
        const pin: Pin = existing ?? {
          id: "local/" + ++sequence,
          kind: "pin",
          style,
          title: name,
          layer,
          x: px,
          z: pz,
        };
        if (!existing) notes.push(pin);
        pin.title = name;
        pin.style = style;
        search.value = "";
        select(pin);
      },
      "poiSave",
    );
    const row = node("div");
    row.className = "poi-tools";
    row.append(
      title,
      kind,
      save,
      button("取消", () => {
        adding = false;
        detail();
      }),
    );
    card.replaceChildren(
      node(
        "p",
        layer +
          " · X " +
          Math.round(px) +
          " / Z " +
          Math.round(pz) +
          " m · 仅本次游玩",
      ),
      row,
    );
  }
  function detail() {
    const p = selected;
    create.textContent = adding ? "取消选点" : "＋ 标记";
    create.setAttribute("aria-pressed", String(adding));
    card.replaceChildren();
    if (!p) {
      card.append(
        node(
          "p",
          adding
            ? "点击地图选点，可先拖动或双指缩放。"
            : "点地标定位 · 标记仅本次游玩有效。追踪显示方位与直线距离，不规划路线。",
        ),
      );
      if (tracking)
        card.append(
          button(
            "取消追踪 · " + tracking.title,
            () => {
              stopTracking();
              detail();
              list();
              action.paint();
            },
            "poiStop",
          ),
        );
      return;
    }
    const title = node(
      "p",
      p.title + " · " + p.layer + " · 直线 " + distance(p) + " m",
    );
    const actions = node("div");
    actions.className = "poi-tools";
    actions.append(
      button(
        tracking?.id === p.id ? "取消追踪" : "追踪",
        () => {
          if (tracking?.id === p.id) {
            stopTracking();
            detail();
            list();
            action.paint();
          } else {
            tracking = p;
            action.follow(p);
          }
        },
        "poiTrack",
      ),
    );
    if (p.kind === "pin") {
      actions.append(
        button("修改", () => editor(p.x, p.z, p), "poiEdit"),
        button(
          "移除",
          () => {
            const i = notes.indexOf(p);
            if (i < 0) return;
            if (tracking === p) stopTracking();
            notes.splice(i, 1);
            selected = undefined;
            detail();
            list();
            action.paint();
          },
          "poiRemove",
        ),
      );
    } else if (p.travel) {
      const see = button(
        p.travel.unlocked ? "查看传送点" : "尚未解锁",
        () => action.inspect(p),
        "poiTravel",
      );
      see.disabled = !p.travel.unlocked;
      actions.append(see);
    }
    card.append(title, actions);
  }
  detail();
  list();
  return {
    panel,
    get selected() {
      return selected?.id;
    },
    tap(px: number, pz: number, hit?: PointOfInterest) {
      if (adding) editor(px, pz);
      else if (hit) select(hit);
    },
  };
}
export type Directory = ReturnType<typeof makeDirectory>;
