// Static markup only. Every project-supplied string is written via textContent
// or the value of an input, never interpolated into HTML.
export function shell() {
  document.body.classList.add("forge");
  const header = document.querySelector("header")!;
  header.innerHTML =
    '<strong>✧ 星图工坊</strong><small>V2</small><a href="studio.html">基础编辑</a><i></i><button id="undo">撤销</button><button id="redo">恢复</button><button id="import">导入</button><input id="file" type="file" hidden accept=".json"><button id="save">保存工程</button><button id="export">导出工程</button><button id="test" class="main">▶ 游戏试走</button>';
  const [left, right] =
    document.querySelectorAll<HTMLDivElement>("#workspace > aside");
  left.id = "workshop-left";
  right.id = "forge-inspect";
  left.innerHTML =
    '<div class="stamp">WORKSPACE / 区域</div><label>当前区域<select id="area"></select></label><label>编辑图层<select id="layer"></select></label><label>工作高度<input type="number" id="alt" step="0.1"></label><div class="toolstrip" id="tabs"></div><div class="sep"></div><div id="options"></div><div id="assetLibrary" hidden></div>';
  right.innerHTML =
    '<div class="stamp">SURVEY / 增量概览</div><div class="panel-title" id="area-title"></div><div id="metrics" class="metrics"></div><div class="sep"></div><div id="inspector"></div><div class="sep"></div><div id="review"></div>';
  document.querySelector("main nav")!.innerHTML =
    '<button id="plan">俯视</button><button id="angle">斜视</button><button id="fit">适配区域</button><button id="labels">标记</button><button id="before">对比原图</button>';
  const info = document.createElement("div");
  info.className = "v2-tool-status";
  info.id = "hint";
  document.querySelector("main")!.append(info);
  const source = document.createElement("dialog");
  source.id = "source-dialog";
  source.innerHTML =
    '<div class="stamp">JSON / 与 AI 命令行共用</div><h3>工程数据</h3><textarea id="source" spellcheck="false" aria-label="工程 JSON"></textarea><p id="source-status"></p><div class="lineup"><button id="cancel-source">取消</button><button id="apply-source" class="action">校验并应用</button></div>';
  document.body.append(source);
  return { left, right };
}
export const el = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
export const field = (id: string) => el<HTMLInputElement>(id);
export const num = (id: string) => Number(field(id).value);
export const hex = (n: number) => "#" + n.toString(16).padStart(6, "0");
export const parseColor = (id: string) =>
  parseInt(field(id).value.slice(1), 16);
export function tag<K extends keyof HTMLElementTagNameMap>(
  host: HTMLElement,
  k: K,
  title = "",
  cls = "",
) {
  const node = document.createElement(k);
  node.textContent = title;
  node.className = cls;
  host.append(node);
  return node;
}
export function input(
  host: HTMLElement,
  id: string,
  title: string,
  value: string | number | boolean,
  opts?: Record<string, string>,
) {
  const c = tag(host, "label", title);
  const i = opts ? tag(c, "select") : tag(c, "input");
  i.id = id;
  if (i instanceof HTMLSelectElement) {
    for (const [key, name] of Object.entries(opts!))
      i.add(new Option(name, key));
  } else {
    i.type =
      typeof value === "number"
        ? "number"
        : typeof value === "boolean"
          ? "checkbox"
          : value.startsWith("#")
            ? "color"
            : "text";
    if (i.type === "number") i.step = "any";
    if (i.type === "checkbox") i.checked = !!value;
  }
  i.value = String(value);
  return i;
}
export function button(
  host: HTMLElement,
  title: string,
  fn: () => void,
  cls = "",
  id = "",
) {
  const b = tag(host, "button", title, cls);
  b.onclick = () => run(fn);
  if (id) b.id = id;
  return b;
}
export function say(msg: string, bad = false) {
  const s = el("status");
  s.textContent = msg;
  s.title = msg;
  s.classList.toggle("err", bad);
}
export function run(fn: () => void) {
  try {
    fn();
  } catch (e) {
    say(String(e), true);
  }
}
export const row = (host: HTMLElement) => tag(host, "div", "", "lineup");
export function saveFile(
  name: string,
  text: string,
  type = "application/json",
) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
