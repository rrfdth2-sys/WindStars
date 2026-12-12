// Immutable base world; all add-on state lives outside wind-stars-v1.
export type Isle = {
  id: string;
  x: number;
  y: number;
  z: number;
  r: number;
  hall: boolean;
};
export type Pack = {
  api: 1;
  world: "wind-stars";
  id: string;
  name: string;
  revision: number;
  isles: Isle[];
};
type Envelope = { payload: Pack; sha256: string };
type Library = Record<string, Envelope[]>;
const key = "wind-stars:library:1";
const id = (s: unknown) =>
  typeof s === "string" && /^[a-z][a-z0-9-]{0,35}$/.test(s);
function check(ok: unknown, msg = "扩展格式错误"): asserts ok {
  if (!ok) throw Error(msg);
}
async function verify(e: Envelope) {
  const p = e.payload;
  check(p.api === 1 && p.world === "wind-stars", "不兼容的世界或接口版本");
  check(
    id(p.id) &&
      typeof p.name === "string" &&
      p.name.length > 0 &&
      p.name.length <= 32 &&
      Number.isSafeInteger(p.revision) &&
      p.revision > 0,
  );
  check(Array.isArray(p.isles) && p.isles.length > 0 && p.isles.length <= 12);
  const ids = new Set<string>();
  for (const a of p.isles) {
    check(
      id(a.id) &&
        !ids.has(a.id) &&
        [a.x, a.y, a.z, a.r].every(Number.isFinite) &&
        typeof a.hall === "boolean",
    );
    ids.add(a.id);
    check(
      Math.abs(a.x) <= 180 &&
        Math.abs(a.z) <= 180 &&
        a.y >= 95 &&
        a.y <= 130 &&
        a.r >= 8 &&
        a.r <= 16,
      "浮岛超出扩展层范围",
    );
  }
  check(crypto.subtle, "请使用 HTTPS、localhost 或安卓客户端");
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(JSON.stringify(p)),
  );
  check(
    Array.from(new Uint8Array(hash), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join("") === e.sha256,
    "内容校验失败",
  );
}
function active(lib: Library) {
  return Object.values(lib).map((stack) => stack[stack.length - 1].payload);
}
function validate(lib: Library) {
  check(Object.keys(lib).length <= 8, "扩展数量达到上限");
  const all = active(lib).flatMap((p) => p.isles);
  check(all.length <= 24, "扩展层已满");
  all.forEach((a, i) =>
    check(
      !all
        .slice(0, i)
        .some((b) => Math.hypot(a.x - b.x, a.z - b.z) < a.r + b.r + 2),
      "浮岛位置冲突",
    ),
  );
}
export async function library() {
  const raw = localStorage.getItem(key);
  const lib: Library = JSON.parse(raw ?? "{}");
  check(lib && typeof lib === "object" && !Array.isArray(lib));
  for (const [name, stack] of Object.entries(lib)) {
    check(Array.isArray(stack) && stack.length > 0 && stack.length <= 8);
    let n = 0;
    for (const e of stack) {
      await verify(e);
      check(e.payload.id === name && e.payload.revision > n);
      n = e.payload.revision;
    }
  }
  validate(lib);
  function commit(next: Library) {
    validate(next);
    check(localStorage.getItem(key) === raw, "扩展已变更，请刷新");
    localStorage.setItem(key, JSON.stringify(next));
  }
  return {
    packs: active(lib),
    async install(file: File) {
      check(file.size <= 32768, "扩展超过 32 KiB");
      const e: Envelope = JSON.parse(await file.text());
      await verify(e);
      const p = e.payload,
        stack = Object.hasOwn(lib, p.id) ? lib[p.id] : [];
      check(stack.length < 8, "请先回滚旧版本");
      check(
        !stack.length || stack[stack.length - 1].payload.revision < p.revision,
        "请安装更高版本",
      );
      commit({ ...lib, [p.id]: [...stack, e] });
    },
    rollback(name: string) {
      check(Object.hasOwn(lib, name));
      const next = { ...lib, [name]: lib[name].slice(0, -1) };
      if (!next[name].length) delete next[name];
      commit(next);
    },
  };
}
export const questKey = (pack: string, isle: string) =>
  "wind-stars:quest:1:" + pack + ":" + isle;
