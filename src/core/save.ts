import { WORLD, LAYERS, check, hash, identifier, type Layer } from "./protocol";
export const OLD = "wind-stars-v1",
  SLOT = "windstars.save.2",
  ORIGINAL = "windstars.backup.pre2",
  RESTORE = "windstars.backup.import";
export const MAX_SAVE = 1024 * 1024;
// Frozen historical IDs. Keep the v1 numeric mapping independent of rendering order.
export const SITE_IDS = [
  "meadow",
  "mirror",
  "ruins",
  "starfall",
  "silver",
  "quay",
  "jade",
].map((s) => "windstars.base.site." + s);
export const STAR_IDS = Array.from(
  { length: 30 },
  (_, i) => "windstars.base.star." + String(i + 1).padStart(3, "0"),
);
export type Location = {
  region: string;
  layer: Layer;
  xyz: [number, number, number];
  yaw: number;
};
export type Clock = {
  hour: number;
  elapsed: number;
  seed: number;
  mode: number;
  wet: number;
  snow: number;
  flow: boolean;
};
export type Preferences = {
  quality: number;
  adaptive: boolean;
  volume: number;
  fps: number;
  shake: boolean;
  blur: boolean;
  flash: boolean;
};
export type Save = {
  worldId: typeof WORLD;
  saveSchemaVersion: 2;
  unlocked: string[];
  stars: string[];
  quests: string[];
  visits: string[];
  items: string[];
  enabled: string[];
  position: Location | null;
  clock: Clock;
  prefs: Preferences;
};
const uniq = (items: string[]) => Array.from(new Set(items));
function list(v: unknown) {
  check(Array.isArray(v) && v.length <= 8192, "无效进度列表");
  for (const id of v) identifier(id);
  return uniq(v);
}
function integer(n: unknown, min: number, max: number): n is number {
  return Number.isSafeInteger(n) && Number(n) >= min && Number(n) <= max;
}
function finite(n: unknown, min: number, max: number): n is number {
  return Number.isFinite(n) && Number(n) >= min && Number(n) <= max;
}
export function migrate(legacy: { open: number[]; found: number[] }): Save {
  function ids(nums: number[], map: string[]) {
    check(
      Array.isArray(nums) && nums.every((n) => integer(n, 0, map.length - 1)),
      "旧存档编号不受支持，保留原数据",
    );
    return nums.map((n) => map[n]);
  }
  return {
    worldId: WORLD,
    saveSchemaVersion: 2,
    unlocked: uniq([SITE_IDS[0], ...ids(legacy.open, SITE_IDS)]),
    stars: uniq(ids(legacy.found, STAR_IDS)),
    quests: [],
    visits: [],
    items: [],
    enabled: [],
    position: null,
    clock: {
      hour: 9.1,
      elapsed: 0,
      seed: 73491,
      mode: 0,
      wet: 0,
      snow: 0,
      flow: true,
    },
    prefs: {
      quality: -1,
      adaptive: true,
      volume: 0.42,
      fps: 0,
      shake: true,
      blur: false,
      flash: false,
    },
  };
}
function parse(value: Save): Save {
  check(
    value?.worldId === WORLD && value.saveSchemaVersion === 2,
    "世界或存档版本不受支持",
  );
  const { clock: c, prefs: p, position: q } = value;
  check(
    c &&
      finite(c.hour, 0, 24) &&
      finite(c.elapsed, 0, 1e12) &&
      integer(c.seed, 0, 4294967295) &&
      integer(c.mode, 0, 10) &&
      finite(c.wet, 0, 1) &&
      finite(c.snow, 0, 1) &&
      typeof c.flow === "boolean",
    "时间或天气信息损坏",
  );
  check(
    p &&
      integer(p.quality, -1, 4) &&
      finite(p.volume, 0, 1) &&
      [0, 30, 60, 90, 120].includes(p.fps) &&
      [p.shake, p.adaptive, p.blur, p.flash].every(
        (v) => typeof v === "boolean",
      ),
    "配置损坏",
  );
  if (q !== null) {
    identifier(q.region);
    check(
      LAYERS.includes(q.layer) &&
        Array.isArray(q.xyz) &&
        q.xyz.length === 3 &&
        q.xyz.every((v) => finite(v, -4096, 4096)) &&
        finite(q.yaw, -1e9, 1e9),
      "存档位置损坏",
    );
  }
  check(
    Array.isArray(value.enabled) &&
      value.enabled.length <= 100 &&
      value.enabled.every(
        (id) =>
          typeof id === "string" &&
          /^[a-z0-9.-]{1,128}@\d+\.\d+\.\d+$/.test(id),
      ),
    "扩展信息不正确",
  );
  const save: Save = {
    worldId: WORLD,
    saveSchemaVersion: 2,
    unlocked: uniq([SITE_IDS[0], ...list(value.unlocked)]),
    stars: list(value.stars),
    quests: list(value.quests),
    items: list(value.items),
    visits: list(value.visits),
    enabled: uniq(value.enabled),
    position: q
      ? { region: q.region, layer: q.layer, xyz: [...q.xyz], yaw: q.yaw }
      : null,
    clock: {
      hour: c.hour,
      elapsed: c.elapsed,
      seed: c.seed,
      mode: c.mode,
      wet: c.wet,
      snow: c.snow,
      flow: c.flow,
    },
    prefs: {
      quality: p.quality,
      volume: p.volume,
      fps: p.fps,
      adaptive: p.adaptive,
      shake: p.shake,
      blur: p.blur,
      flash: p.flash,
    },
  };
  return save;
}
export function record(array: string[], id: string) {
  if (array.includes(id)) return false;
  array.push(id);
  return true;
}
function numbers(ids: string[], table: string[]) {
  return ids.map((v) => table.indexOf(v)).filter((i) => i >= 0);
}
export function legacyView(s: Save) {
  return {
    open: numbers(s.unlocked, SITE_IDS),
    found: numbers(s.stars, STAR_IDS),
  };
}
export async function decodeSave(raw: string) {
  check(raw.length <= MAX_SAVE, "存档过大");
  const envelope = JSON.parse(raw);
  if (
    Array.isArray(envelope?.open) &&
    Array.isArray(envelope?.found) &&
    !Object.hasOwn(envelope, "saveSchemaVersion")
  )
    return migrate(envelope);
  check(
    envelope?.kind === "windstars-save" &&
      typeof envelope.payload === "string" &&
      (await hash(envelope.payload)) === envelope.sha256,
    "存档校验失败",
  );
  return parse(JSON.parse(envelope.payload));
}
export class SaveBook {
  data = migrate({ open: [0], found: [] });
  notice = "";
  writable = false;
  private last: string | null = null;
  private store: Storage;
  constructor(storage: Storage) {
    this.store = storage;
    try {
      this.last = storage.getItem(SLOT);
      if (this.last !== null) this.data = parse(JSON.parse(this.last));
      else {
        const legacy = storage.getItem(OLD);
        if (legacy !== null) {
          if (storage.getItem(ORIGINAL) === null)
            storage.setItem(ORIGINAL, legacy);
          this.data = migrate(JSON.parse(legacy));
          this.notice = "已备份并继承旧版观景和星光进度";
        }
        // Prototype quest IDs retain their original progress when upgrading from the workspace build.
        for (const id of ["dawn", "dusk"])
          if (
            storage.getItem("wind-stars:quest:1:cloud-harbor:" + id) === "lit"
          )
            record(
              this.data.quests,
              "windstars.cloud-harbor." + id + ".beacon",
            );
        this.data = parse(this.data);
        this.last = JSON.stringify(this.data);
        storage.setItem(SLOT, this.last);
      }
      this.writable = true;
    } catch (e) {
      this.notice = "存档保护 · " + String(e).slice(0, 80);
    }
  }
  persist() {
    if (!this.writable) return false;
    try {
      const raw = JSON.stringify(this.data);
      check(this.store.getItem(SLOT) === this.last, "另一页面已保存，请刷新");
      if (raw !== this.last) {
        this.store.setItem(SLOT, raw);
        this.last = raw;
      }
      // Compatibility mirror only, written after the authoritative v2 record.
      const legacy = JSON.stringify(legacyView(this.data));
      if (this.store.getItem(OLD) !== legacy) this.store.setItem(OLD, legacy);
      return true;
    } catch (e) {
      this.notice = "未能保存 · " + String(e).slice(0, 80);
      this.writable = false;
      return false;
    }
  }
  async export(previous = false) {
    const payload = previous
      ? this.store.getItem(RESTORE)
      : JSON.stringify(this.data);
    check(payload, "没有旧备份");
    return JSON.stringify({
      kind: "windstars-save",
      payload,
      sha256: await hash(payload),
    });
  }
  restore(incoming: Save) {
    const value = JSON.stringify(parse(incoming));
    check(this.store.getItem(SLOT) === this.last, "另一页面已保存，请刷新");
    if (this.last !== null) this.store.setItem(RESTORE, this.last);
    this.store.setItem(SLOT, value);
    this.writable = false; // Prevent pagehide from writing the old in-memory state over the import.
  }
  hasBackup() {
    return this.store.getItem(RESTORE) !== null;
  }
}
