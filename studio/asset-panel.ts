import type * as T from "three";
import { ApprovedAssetPool } from "../src/resources/e10b-loader";
import { categories, queryAssets, type Asset } from "../src/resources/registry";
import { turntable, stagedPreview, disposeCandidate } from "./e09-preview";
import "./e09-panel.css";
import {
  queryInventory,
  mediaKinds,
  mediaStatus,
} from "../src/resources/inventory";

const mounts = new WeakMap<HTMLElement, () => void>();
export function mountAssetPanel(
  host: HTMLElement,
  pick: (model: string) => void,
  scenery: T.Group,
  renderer: T.WebGLRenderer,
): void {
  mounts.get(host)?.();
  host.replaceChildren();
  host.classList.add("e09-library");
  const make = <K extends keyof HTMLElementTagNameMap>(
    tag: K,
    where: HTMLElement,
    className = "",
    text = "",
  ) => {
    const item = document.createElement(tag);
    item.className = className;
    item.textContent = text;
    where.append(item);
    return item;
  };
  const button = (
    where: HTMLElement,
    label: string,
    action: () => void,
    cls = "",
  ) => {
    const el = make("button", where, cls, label);
    el.type = "button";
    el.onclick = action;
    return el;
  };
  const filter = make("div", host, "e09-filters");
  const query = make("input", filter);
  query.type = "search";
  query.placeholder = "搜松树、木栅栏或 ID";
  query.setAttribute("aria-label", "素材搜索");
  const selectors = make("div", filter, "e09-pair");
  function choice(title: string, opts: string[]) {
    const select = make("select", selectors);
    select.setAttribute("aria-label", title);
    for (const opt of opts) select.add(new Option(opt, opt));
    return select;
  }
  const category = choice("素材分类", ["全部分类", ...categories]);
  const state = choice("审核状态", ["可用", "候选", "全部"]);
  const tags = make("div", filter, "e09-tags");
  const summary = make("div", host, "e09-summary");
  summary.setAttribute("aria-live", "polite");
  const tiles = make("div", host, "e09-tiles");
  const pager = make("div", host, "e09-pager");
  const prev = button(pager, "上一页", () => {
    offset -= pageSize;
    refresh(false);
  });
  const page = make("span", pager);
  const next = button(pager, "下一页", () => {
    offset += pageSize;
    refresh(false);
  });
  const card = make("div", host, "e09-card");
  const image = make("div", card, "e09-image");
  const canvas = make("canvas", image);
  const placeholder = make("img", image);
  placeholder.alt = "候选模型缩略图";
  const tag = make("span", image, "e09-flag");
  const title = make("div", card, "e09-heading");
  const technical = make("div", card, "e09-meta");
  const note = make("div", card, "e09-note");
  note.setAttribute("aria-live", "polite");
  const button3D = button(
    card,
    "查看候选三维",
    () => void loadCandidate(),
    "e09-action",
  );
  const insert = button(
    card,
    "在工坊中使用",
    () => {
      if (selected?.approved && selected.model && displayed)
        pick(selected.model);
    },
    "e09-action e09-choose",
  );
  const details = make("details", card);
  make("summary", details, "", "来源、材质与稳定 ID");
  const identity = make("code", details);
  const materials = make("div", details);
  const origin = make("a", details);
  origin.target = "_blank";
  origin.rel = "noreferrer noopener";
  const hash = make("code", details);
  const preview = turntable(renderer, canvas);
  const staged = stagedPreview();
  const approvedPool = new ApprovedAssetPool();
  let approvedLease: ReturnType<ApprovedAssetPool["lease"]> | undefined;
  const pageSize = 8;
  let offset = 0,
    activeTag = "",
    selected: Asset | undefined;
  let serial = 0,
    angle = 0.61,
    elevation = 0.38,
    displayed: T.Object3D | undefined,
    candidate: T.Object3D | undefined;
  function clear() {
    serial++;
    approvedLease?.release();
    approvedLease = undefined;
    if (candidate) disposeCandidate(candidate);
    displayed = candidate = undefined;
    canvas.hidden = true;
    placeholder.hidden = false;
  }
  function draw() {
    if (!displayed) return;
    preview.draw(displayed, angle, elevation);
    canvas.hidden = false;
    placeholder.hidden = true;
  }
  function show(a: Asset) {
    clear();
    selected = a;
    angle = 0.61;
    elevation = a.size[1] < 0.3 ? 0.77 : 0.38;
    for (const tile of tiles.querySelectorAll<HTMLButtonElement>("button"))
      tile.setAttribute("aria-pressed", String(tile.dataset.model === a.name));
    card.hidden = false;
    placeholder.src = a.thumbnail ?? "";
    title.textContent = a.title + " · " + a.category;
    tag.textContent = a.approved ? "已适配" : "候选";
    technical.textContent =
      a.size.map((n) => n.toFixed(2)).join(" × ") +
      " m · " +
      a.triangles +
      " 面 · " +
      a.materialCount +
      " 材质";
    identity.textContent = a.id;
    hash.textContent = "glTF SHA-256 " + a.sha256;
    origin.href = a.source
      .replace("/download/", "/tag/")
      .replace(/\/[^/]+\.zip$/, "");
    origin.textContent =
      (a.art?.source.author ?? (a.sourcePack === "nature" ? "Nature" : "Medieval Village")) +
      " · " +
      a.license;
    materials.textContent =
      a.materials.join(" / ") +
      " · " +
      a.dependencies.length +
      " 源文件 · 建议碰撞：" +
      (a.art
        ? a.art.colliders.map(c => c.shape === "cylinder" ? "圆柱" : "盒体").join(" + ") || "无"
        : { none: "无", trunk: "树干圆柱", box: "盒体" }[a.collision]);
    button3D.hidden = a.approved;
    button3D.textContent = "查看候选三维";
    button3D.disabled = false;
    insert.hidden = !a.approved;
    if (a.art) {
      tag.textContent = "已审核生产";
      button3D.hidden = false;
      button3D.textContent = "加载核准三维";
      insert.disabled = true;
      note.textContent = a.art.style + " " + a.art.layers.join("/") + " · " + a.art.reason;
    } else if (a.approved) {
      displayed = scenery.getObjectByName(a.name);
      insert.disabled = !displayed;
      if (displayed) {
        draw();
        note.textContent = "拖动旋转 · 双击复位";
      } else note.textContent = "当前核心缺少此模型，不能放置。";
    } else note.textContent = "仅供预览。美术与性能未通过审核，不可放置。";
  }
  async function loadCandidate() {
    const a = selected,
      key = serial;
    if (!a || displayed || approvedLease || button3D.disabled) return;
    if (a.art) {
      button3D.disabled = true;
      const lease = approvedPool.lease(a.art);
      approvedLease = lease;
      try {
        const mesh = await lease.mesh;
        if (serial !== key) return;
        displayed = mesh;
        draw();
        insert.disabled = false;
        button3D.hidden = true;
        note.textContent = a.art.reason + " · 拖动旋转";
      } catch {
        if (serial === key) {
          lease.release();
          approvedLease = undefined;
          button3D.disabled = false;
          note.textContent = "本地核准资源缺失或哈希不符，不能放置。请先准备 E10-B 开发缓存。";
        }
      }
      return;
    }
    if (a.approved) return;
    button3D.disabled = true;
    note.textContent = "校验本地 glTF 与依赖…";
    try {
      const model = await staged.open(a);
      if (serial !== key) {
        disposeCandidate(model);
        return;
      }
      displayed = candidate = model;
      draw();
      button3D.hidden = true;
      note.textContent = "本地源文件 · 拖动旋转 · 不可放置";
    } catch {
      if (serial === key) {
        note.textContent =
          "本地源文件缺失或校验失败。请运行 e09-index.py --preview。";
        button3D.disabled = false;
      }
    }
  }
  let drag:
    { x: number; y: number; angle: number; elevation: number } | undefined;
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, angle, elevation };
  };
  canvas.onpointermove = (e) => {
    if (!drag) return;
    angle = drag.angle + (drag.x - e.clientX) * 0.018;
    elevation = Math.min(
      1.53,
      Math.max(-1.53, drag.elevation + (e.clientY - drag.y) * 0.014),
    );
    draw();
  };
  canvas.onlostpointercapture = () => {
    drag = undefined;
  };
  canvas.ondblclick = () => {
    angle = 0.61;
    elevation = selected && selected.size[1] < 0.3 ? 0.77 : 0.38;
    draw();
  };
  function refresh(reset = true) {
    if (reset) offset = 0;
    const matches = queryAssets({
      text: query.value,
      category: category.selectedIndex ? category.value : undefined,
      tags: activeTag ? [activeTag] : [],
      approvedOnly: state.selectedIndex === 0,
    }).filter((a) => state.selectedIndex !== 1 || !a.approved);
    const set = matches.slice(offset, offset + pageSize);
    summary.textContent = matches.length
      ? "找到 " + matches.length + " 款 · " + (activeTag || "所有标签")
      : "此条件下没有素材，请换个分类或标签。";
    pager.hidden = matches.length <= pageSize;
    page.textContent =
      offset / pageSize + 1 + " / " + Math.ceil(matches.length / pageSize);
    prev.disabled = offset === 0;
    next.disabled = offset + pageSize >= matches.length;
    tiles.replaceChildren();
    for (const a of set) {
      const b = button(tiles, "", () => show(a));
      b.dataset.model = a.name;
      b.title = a.name;
      b.setAttribute("aria-label", a.title + " " + a.name);
      if (a.thumbnail) {
        const img = make("img", b);
        img.src = a.thumbnail;
        img.alt = "";
      }
      make("span", b, "", a.title);
    }
    if (set.length) show(set[0]);
    else {
      clear();
      selected = undefined;
      card.hidden = true;
    }
  }
  for (const word of ["森林", "村庄", "矿区", "天空花园"]) {
    const chip = button(tags, word, () => {
      activeTag = word === activeTag ? "" : word;
      for (const item of tags.querySelectorAll("button"))
        item.setAttribute(
          "aria-pressed",
          String(activeTag === item.textContent),
        );
      refresh();
    });
    chip.setAttribute("aria-pressed", "false");
  }
  const extra = make("details", host, "e09-other");
  make("summary", extra, "", "纹理、材质、动画与音效");
  const type = make("select", extra);
  type.setAttribute("aria-label", "附属资源类型");
  for (const [k, name] of Object.entries(mediaKinds))
    if (k !== "archive") type.add(new Option(name, k));
  const search = make("input", extra);
  search.type = "search";
  search.placeholder = "名称、ID 或父模型";
  search.setAttribute("aria-label", "附属资源搜索");
  const count = make("div", extra);
  const rows = make("div", extra, "e09-media-list");
  function showMedia() {
    rows.replaceChildren();
    const data = queryInventory({
      kind: type.value as keyof typeof mediaKinds,
      text: search.value,
    });
    count.textContent = data.length + " 条只读记录，不能直接放置";
    for (const item of data) {
      const detail = make("details", rows);
      make(
        "summary",
        detail,
        "",
        item.title + " · " + mediaStatus[item.status],
      );
      make("code", detail, "", item.id);
      make(
        "div",
        detail,
        "",
        item.license +
          " · " +
          (item.bytes ? item.bytes.toLocaleString() + " B" : "内嵌或不可用"),
      );
      if (item.pixels) make("div", detail, "", item.pixels.join(" × ") + " px");
      if (item.parentIds) make("div", detail, "", item.parentIds.join("、"));
      if (item.sha256) make("code", detail, "", item.sha256);
    }
  }
  extra.ontoggle = () => {
    if (extra.open) showMedia();
  };
  type.onchange = search.oninput = showMedia;
  query.oninput = state.onchange = () => refresh();
  category.onchange = () => {
    refresh();
    if (category.value === "音效") {
      summary.textContent = "音效尚未批准，请查看下方只读清单。";
      extra.open = true;
      type.value = "audio";
      search.value = "";
      showMedia();
    }
  };
  mounts.set(host, () => {
    clear();
    staged.clear();
    preview.dispose();
  });
  refresh();
}
