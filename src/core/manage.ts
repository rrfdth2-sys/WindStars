import { MAX_BYTES, compare } from "./protocol";
import { UpdateManager } from "./library";
import { catalog, endpoint, download } from "./remote";
import { SaveBook, MAX_SAVE, decodeSave } from "./save";
import { output, android } from "./files";
import type { WorldCore, Point } from "../world/world";
const id = (s: string) => document.getElementById(s)!;
function button(parent: HTMLElement, name: string, fn: () => void, role = "") {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = name;
  b.onclick = fn;
  if (role) b.dataset.action = role;
  parent.append(b);
  return b;
}
function line(parent: HTMLElement, s: string) {
  const e = document.createElement("p");
  e.textContent = s;
  parent.append(e);
}
export function manage(
  manager: UpdateManager,
  book: SaveBook,
  world: WorldCore,
  save: () => void,
  travel: (p: Point) => void,
) {
  const active = id("expansions"),
    status = id("packStatus"),
    preview = id("previewPack"),
    choices = id("catalog"),
    progress = id("transfer") as HTMLProgressElement,
    files = id("packFile") as HTMLInputElement,
    saves = id("saveFile") as HTMLInputElement;
  let work = false;
  const fail = (e: unknown) => {
    status.textContent = "操作未完成 · " + String(e).slice(0, 128);
    progress.hidden = true;
  };
  const guard = (fn: () => Promise<void>) => async () => {
    if (work) return;
    work = true;
    try {
      await fn();
    } catch (e) {
      fail(e);
    } finally {
      work = false;
    }
  };
  function confirm(message: string, accept: string, fn: () => Promise<void>) {
    preview.replaceChildren();
    line(preview, message);
    button(
      preview,
      accept,
      guard(async () => {
        await fn();
        preview.replaceChildren();
      }),
      "confirm",
    );
    button(
      preview,
      "取消",
      () => {
        preview.replaceChildren();
        status.textContent = "未变更";
      },
      "cancel",
    );
    preview.scrollIntoView({ block: "nearest" });
  }
  function install(
    plan: Awaited<ReturnType<UpdateManager["prepare"]>>,
    source: string,
  ) {
    const label = plan.incoming ? "安装并重启" : "应用并重启";
    status.textContent = source;
    confirm(plan.description, label, async () => {
      save();
      if (!book.writable) throw Error("请先备份并修复存档");
      await manager.commit(plan);
      location.reload();
    });
  }
  const store = manager.store;
  id("choosePack").onclick = () => files.click();
  id("importSave").onclick = () => saves.click();
  files.disabled = !manager.writable;
  files.onchange = guard(async () => {
    const f = files.files?.[0];
    if (!f) return;
    files.value = "";
    preview.replaceChildren();
    status.textContent = "正在检查本地文件…";
    if (f.size > MAX_BYTES) throw Error("单包上限 8 MiB");
    const raw = new TextDecoder("utf8", { fatal: true }).decode(
      await f.arrayBuffer(),
    );
    install(
      await manager.prepare(raw),
      "本地开发包 · 未验证发布者签名，请只安装可信文件",
    );
  });
  if (manager.note) status.textContent = manager.note;
  if (!manager.packs.length) line(active, "当前仅启用永久地图");
  for (const pack of manager.packs) {
    const m = pack.manifest,
      row = document.createElement("article");
    row.dataset.pack = m.packId;
    active.append(row);
    line(row, m.name + "　" + m.version + " · " + pack.size + " B");
    for (const p of world.points.filter((p) => p.region.packId === m.packId)) {
      const b = button(row, "前往 · " + p.title, () => travel(p), "travel");
      b.dataset.point = p.id;
    }
    const change = (how: "back" | "trim" | "remove") =>
      guard(async () =>
        install(await manager.change(m.packId, how), "不会移除探索记录"),
      );
    if (manager.head.active[m.packId].length > 1) {
      button(row, "回滚", change("back"), "back");
      button(row, "移除旧版本", change("trim"), "trim");
    }
    button(row, "卸载", change("remove"), "remove");
  }
  const abort = id("stopDownload");
  const checkNews = id("checkNews");
  checkNews.hidden = !endpoint || android || !manager.writable;
  checkNews.onclick = guard(async () => {
    choices.replaceChildren();
    status.textContent = "读取版本目录…";
    const news = await catalog();
    status.textContent = news.signed
      ? "已验证发布签名"
      : "仅供本机调试 · 无签名目录";
    const latest = new Map<string, (typeof news.items)[number]>();
    for (const p of news.items) {
      const other = latest.get(p.packId);
      if (!other || compare(p.version, other.version) > 0)
        latest.set(p.packId, p);
    }
    for (const item of latest.values()) {
      const old = manager.slots.find((s) => s.packId === item.packId);
      if (old && compare(old.version, item.version) >= 0) continue;
      line(
        choices,
        item.name +
          " " +
          item.version +
          " · " +
          item.bytes +
          " B\n" +
          item.releaseNotes +
          "\n需要 " +
          item.requires.map((r) => r.packId + " " + r.versionRange).join("、"),
      );
      button(
        choices,
        "下载并检查",
        guard(async () => {
          const ctl = new AbortController();
          abort.hidden = progress.hidden = false;
          progress.max = item.bytes;
          progress.value = 0;
          abort.onclick = () => ctl.abort();
          try {
            const raw = await download(
              store!,
              item,
              news.base,
              (n) => {
                progress.value = n;
                status.textContent = "下载 " + n + " / " + item.bytes + " B";
              },
              ctl.signal,
            );
            install(
              await manager.prepare(raw),
              news.signed ? "发布签名与文件校验通过" : "本机测试目录 · 未签名",
            );
          } finally {
            abort.hidden = progress.hidden = true;
          }
        }),
        "download",
      );
    }
    if (!choices.children.length) line(choices, "已启用所有兼容的最新版本");
  });
  id("cleanPacks").onclick = guard(async () => {
    if (!store) throw Error("未连接版本存储");
    const n = await store.clean();
    status.textContent = "已清除下载暂存和 " + n + " 个无引用包";
  });
  const stats = id("quota");
  if (navigator.storage?.estimate)
    void navigator.storage
      .estimate()
      .then((e) => {
        if (e.quota)
          stats.textContent =
            "本站已用 " +
            ((e.usage ?? 0) / 1048576).toFixed(1) +
            " MiB · 浏览器配额 " +
            Math.floor(e.quota / 1048576) +
            " MiB";
      })
      .catch(() => {});
  function exportSave(old: boolean) {
    return guard(async () => {
      if (!old) {
        save();
        if (!book.writable) throw Error("存档受保护，请先检查原文件");
      }
      await output(
        old ? "WindStars-previous.json" : "WindStars-save.json",
        new Blob([await book.export(old)], { type: "application/json" }),
      );
      status.textContent = android
        ? "请在系统中选择保存位置"
        : "已请求浏览器下载存档";
    });
  }
  id("exportSave").onclick = exportSave(false);
  const previous = id("exportPrevious");
  previous.hidden = !book.hasBackup();
  previous.onclick = exportSave(true);
  saves.onchange = guard(async () => {
    const f = saves.files?.[0];
    if (!f) return;
    saves.value = "";
    preview.replaceChildren();
    if (f.size > MAX_SAVE) throw Error("存档超过 1 MiB");
    const data = await decodeSave(await f.text());
    const missing = data.enabled.filter(
      (p) => !manager.slots.some((s) => s.packId === p.split("@")[0]),
    );
    confirm(
      "导入存档 · " +
        data.unlocked.length +
        " 个观景点 / " +
        data.stars.length +
        " 枚星光。当前进度将先备份。" +
        (missing.length ? "未安装的扩展 " + missing.join("、") : ""),
      "恢复并重启",
      async () => {
        if (book.writable) save();
        book.restore(data);
        location.reload();
      },
    );
  });
}
