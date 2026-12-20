import {
  check,
  compare,
  inspect,
  registry,
  type Loaded,
  type Manifest,
} from "./protocol";

export type Slot = Pick<Manifest, "packId" | "version" | "name"> & {
  hash: string;
  size: number;
};
export type Active = Record<string, Slot[]>;
type Plan = {
  generation: number;
  next: Active;
  incoming?: Loaded;
  description: string;
};
type Head = {
  generation: number;
  active: Active;
  trial?: { previous: Active; phase: "queued" | "mounting" };
};
export type PartialDownload = { bytes: Uint8Array; etag: string };
const empty = (): Head => ({ generation: 0, active: {} });
export const current = (a: Active) =>
  Object.values(a).map((x) => x[x.length - 1]);
const hashes = (a: Active) =>
  new Set(
    Object.values(a)
      .flat()
      .map((x) => x.hash),
  );
const folder = "windstars.content.1";
const pointer = "head";
function request<T>(req: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
function done(tx: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? Error("存储事务中断"));
  });
}
export class AssetStore {
  private db: IDBDatabase;
  private constructor(db: IDBDatabase) {
    this.db = db;
    db.onversionchange = () => db.close();
  }
  static async open(namespace = folder) {
    check(globalThis.indexedDB, "此浏览器未提供 IndexedDB");
    const r = indexedDB.open(namespace, 1);
    r.onupgradeneeded = () => {
      for (const s of ["meta", "objects", "staging", "photos"])
        r.result.createObjectStore(s);
    };
    return new AssetStore(await request(r));
  }
  async read<T>(s: string, k: string) {
    return request<T | undefined>(this.db.transaction(s).objectStore(s).get(k));
  }
  async keys(s: string) {
    return request(this.db.transaction(s).objectStore(s).getAllKeys());
  }
  async put(s: "staging" | "photos", k: string, value: unknown) {
    const t = this.db.transaction(s, "readwrite"),
      b = t.objectStore(s);
    if (value === undefined) b.delete(k);
    else b.put(value, k);
    await done(t);
  }
  async head() {
    return (await this.read<Head>("meta", pointer)) ?? empty();
  }
  // The current generation must still match the preview at the moment of the write.
  // Immutable object + journal pointer are committed in one IDB transaction.
  async write(previous: number, head: Head, incoming?: Loaded) {
    const tx = this.db.transaction(["objects", "meta"], "readwrite");
    const meta = tx.objectStore("meta"),
      current = meta.get(pointer);
    let stale = false;
    current.onsuccess = () => {
      if ((current.result?.generation ?? 0) !== previous) {
        stale = true;
        tx.abort();
        return;
      }
      if (incoming) tx.objectStore("objects").put(incoming.raw, incoming.hash);
      meta.put(head, pointer);
    };
    try {
      await done(tx);
    } catch (e) {
      if (stale) throw Error("其他页面已更新，请重新加载");
      throw e;
    }
  }
  async clean() {
    const tx = this.db.transaction(["objects", "meta", "staging"], "readwrite");
    const req = tx.objectStore("meta").get(pointer);
    let removed = 0;
    req.onsuccess = () => {
      const h: Head = req.result ?? empty(),
        live = hashes(h.active);
      if (h.trial) for (const id of hashes(h.trial.previous)) live.add(id);
      const keys = tx.objectStore("objects").openKeyCursor();
      keys.onsuccess = () => {
        const c = keys.result;
        if (!c) return;
        if (!live.has(String(c.key))) {
          tx.objectStore("objects").delete(c.key);
          removed++;
        }
        c.continue();
      };
      tx.objectStore("staging").clear();
    };
    await done(tx);
    return removed;
  }
}

async function readSet(store: AssetStore, a: Active, incoming?: Loaded) {
  const packs = await Promise.all(
    current(a).map(async (slot) => {
      const raw =
        incoming?.hash === slot.hash
          ? incoming.raw
          : await store.read<string>("objects", slot.hash);
      check(raw, "缺少本地内容 · " + slot.name);
      const p = await inspect(raw);
      check(
        p.hash === slot.hash &&
          p.manifest.packId === slot.packId &&
          p.manifest.version === slot.version,
        "已安装内容损坏",
      );
      return p;
    }),
  );
  registry(packs);
  return packs.sort((a, b) =>
    a.manifest.packId.localeCompare(b.manifest.packId),
  );
}
export class UpdateManager {
  store?: AssetStore;
  packs: Loaded[] = [];
  head: Head = empty();
  note = "";
  writable = false;
  get slots() {
    return current(this.head.active);
  }
  get regions() {
    return registry(this.packs).flatMap((p) => p.regions);
  }
  get live() {
    return this.slots.map((s) => s.packId + "@" + s.version);
  }
  async start(isolated: boolean | "m02-candidate" | "m02-through-candidate" | "m02-dual-candidate" | "u01-candidate" | "u01-g-candidate" | "u01-g-manual-lift" | "u01-g-s43-test" | "u01-g-return-cold-test" | "u01-g-return-mouth-test" | "u01-g-return-first-lap-test" | "u01-g-s43-next-test" | "u01-g-jade-bank-next-test" | "u01-g-mirror-trunk-test" | "u01-g-silver-west-test" | "u01-g-dual-end-test" | "u01-g-ridge-west-test" | "u01-g-ridge-link-test" | "u01-g-ridge-tide-shaft-test" | "u01-g-m02-unified" = false) {
    try {
      const store = (this.store = await AssetStore.open(
        isolated === "u01-g-m02-unified" ? folder + ".u01-g-m02-unified" :
        isolated === "u01-g-ridge-tide-shaft-test" ? folder + ".u01-g-ridge-tide-shaft-test" :
        isolated === "u01-g-ridge-link-test" ? folder + ".u01-g-ridge-link-test" :
        isolated === "u01-g-ridge-west-test" ? folder + ".u01-g-ridge-west-test" :
        isolated === "u01-g-dual-end-test" ? folder + ".u01-g-dual-end-test" :
        isolated === "u01-g-silver-west-test" ? folder + ".u01-g-silver-west-test" :
        isolated === "u01-g-mirror-trunk-test" ? folder + ".u01-g-mirror-trunk-test" :
        isolated === "u01-g-jade-bank-next-test" ? folder + ".u01-g-jade-bank-next-test" :
        isolated === "u01-g-return-first-lap-test" ? folder + ".u01-g-return-first-lap-test" :
        isolated === "u01-g-return-mouth-test" ? folder + ".u01-g-return-mouth-test" :
        isolated === "u01-g-return-cold-test" ? folder + ".u01-g-return-cold-test" :
        isolated === "u01-g-s43-next-test" ? folder + ".u01-g-s43-next-test" :
        isolated === "u01-g-s43-test" ? folder + ".u01-g-s43-test" :
        isolated === "u01-g-manual-lift" ? folder + ".u01-g-manual-lift" :
        isolated === "u01-g-candidate" ? folder + ".u01-g-candidate" :
        isolated === "u01-candidate" ? folder + ".u01-candidate" :
        isolated === "m02-dual-candidate" ? folder + ".m02-dual-candidate" : isolated === "m02-through-candidate" ? folder + ".m02-through-candidate" : isolated === "m02-candidate" ? folder + ".m02-candidate" : isolated ? folder + ".studio" : folder,
      ));
      this.head = await store.head();
      if (this.head.trial?.phase === "mounting")
        await this.revert("上次加载中断，已恢复原内容");
      else if (this.head.trial)
        await this.write({
          active: this.head.active,
          trial: { ...this.head.trial, phase: "mounting" },
        });
      try {
        this.packs = await readSet(store, this.head.active);
      } catch (e) {
        if (!this.head.trial) throw e;
        await this.revert("扩展预检失败，已恢复原内容");
        this.packs = await readSet(store, this.head.active);
      }
      this.writable = true;
    } catch (e) {
      this.note = "扩展暂不可用，安全启动基座 · " + String(e);
      this.writable = false;
      this.packs = [];
    }
    return this;
  }
  private async write(next: Omit<Head, "generation">, loaded?: Loaded) {
    const generation = this.head.generation + 1;
    const record = { generation, ...next };
    await this.store!.write(this.head.generation, record, loaded);
    this.head = record;
  }
  async revert(note: string) {
    if (!this.head.trial) return;
    await this.write({ active: this.head.trial.previous });
    this.note = note;
  }
  /** Called only after collision registration and the first scene draw. */
  async confirm() {
    if (!this.writable || !this.head.trial) return;
    await this.write({ active: this.head.active });
  }
  async prepare(raw: string): Promise<Plan> {
    const incoming = await inspect(raw);
    const { packId, version, name, releaseNotes, requires } = incoming.manifest;
    const next = structuredClone(this.head.active);
    const history = (next[packId] ??= []);
    const prev = history.at(-1);
    check(!prev || compare(version, prev.version) > 0, "已安装相同或更高版本");
    check(history.length < 16, "历史版本已满，请先精简旧版本");
    history.push({
      packId,
      version,
      name,
      hash: incoming.hash,
      size: incoming.size,
    });
    await readSet(this.store!, next, incoming);
    const estimate = await navigator.storage
      ?.estimate?.()
      .catch(() => undefined);
    if (estimate?.quota)
      check(
        estimate.quota - (estimate.usage ?? 0) > incoming.size * 2 + 1024,
        "设备空间不足",
      );
    return {
      generation: this.head.generation,
      next,
      incoming,
      description: [
        name + " · " + (prev ? prev.version + " → " : "") + version,
        releaseNotes,
        "依赖 " +
          requires.map((d) => d.packId + " " + d.versionRange).join("、"),
        "包体 " +
          incoming.size +
          " B · 建议可用空间 " +
          Math.ceil((incoming.size * 2 + 1024) / 1024) +
          " KiB",
      ].join("\n"),
    };
  }
  async change(packId: string, how: "back" | "remove" | "trim"): Promise<Plan> {
    const next = structuredClone(this.head.active),
      history = next[packId];
    check(history?.length, "找不到扩展");
    const last = history[history.length - 1];
    if (how === "trim") next[packId] = [last];
    else if (how === "remove" || history.length === 1) delete next[packId];
    else history.pop();
    await readSet(this.store!, next);
    const action =
      how === "trim"
        ? "清除回滚记录"
        : next[packId]
          ? "回滚至 " + history.at(-1)!.version
          : "卸载";
    return {
      generation: this.head.generation,
      next,
      description: last.name + " · " + action + "。保留任务和收集记录。",
    };
  }
  async commit(plan: Plan) {
    check(this.writable && !this.head.trial, "存储未就绪，请稍后再试");
    check(plan.generation === this.head.generation, "安装计划已过期");
    await readSet(this.store!, plan.next, plan.incoming);
    await this.write(
      {
        active: plan.next,
        trial: { previous: this.head.active, phase: "queued" },
      },
      plan.incoming,
    );
  }
}
