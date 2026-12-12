import {
  API,
  WORLD,
  CORE,
  MAX_BYTES,
  satisfies,
  check,
  fields,
  identifier,
  text,
  checkRequirements,
  hash,
  inspect,
  type Manifest,
} from "./protocol";
import type { AssetStore, PartialDownload } from "./library";

type Release = Pick<
  Manifest,
  | "packId"
  | "name"
  | "version"
  | "requiresCore"
  | "requires"
  | "conflicts"
  | "releaseNotes"
> & { bytes: number; sha256: string; url: string };
const base = new URL("./", document.baseURI);
const local = (url: URL) =>
  ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
const remote = import.meta.env.VITE_WINDSTARS_INDEX as string | undefined;
const pub = import.meta.env.VITE_WINDSTARS_PUBLIC_KEY as string | undefined;
export const endpoint =
  remote || (local(base) ? new URL("updates/index.json", base).href : "");
function policy(s: string) {
  const u = new URL(s);
  check(
    (u.protocol === "https:" ||
      (u.protocol === "http:" && local(u) && local(base))) &&
      !u.username &&
      !u.password &&
      !u.search &&
      !u.hash,
    "不允许的更新来源",
  );
  return u;
}
function b64(s: string) {
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}
async function verify(catalog: unknown, signature: unknown, publicKey: string) {
  check(
    typeof signature === "string" && signature.length <= 180,
    "目录签名缺失",
  );
  const key = await crypto.subtle.importKey(
    "spki",
    b64(publicKey),
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["verify"],
  );
  check(
    await crypto.subtle.verify(
      { name: "ECDSA", hash: "SHA-256" },
      key,
      b64(signature),
      new TextEncoder().encode(JSON.stringify(catalog)),
    ),
    "目录签名无效",
  );
}
const options: RequestInit = {
  cache: "no-store",
  credentials: "omit",
  redirect: "error",
  referrerPolicy: "no-referrer",
};
async function consume(
  response: Response,
  limit: number,
  cb: (u: Uint8Array) => void,
) {
  const reader = response.body?.getReader();
  check(reader, "下载流不可用");
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      check(size <= limit, "响应超出声明长度");
      cb(value);
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
}
export async function catalog(
  url = endpoint,
  publicKey = pub,
  signal?: AbortSignal,
) {
  const u = policy(url);
  const res = await fetch(u, { ...options, signal });
  check(res.ok, "更新目录不可用");
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let raw = "";
  await consume(
    res,
    192 * 1024,
    (b) => (raw += decoder.decode(b, { stream: true })),
  );
  const envelope = JSON.parse(raw + decoder.decode());
  fields(envelope, "catalog signature");
  const c = envelope.catalog;
  if (publicKey) await verify(c, envelope.signature, publicKey);
  else
    check(
      local(base) && local(u) && envelope.signature === null,
      "公开更新必须由受信密钥签名",
    );
  fields(c, "worldId protocolVersion releases");
  check(
    c.worldId === WORLD &&
      c.protocolVersion === API &&
      Array.isArray(c.releases) &&
      c.releases.length <= 256,
    "目录不兼容",
  );
  const list: Release[] = [];
  for (const r of c.releases as Release[]) {
    fields(
      r,
      "packId version name releaseNotes requiresCore requires conflicts url bytes sha256",
    );
    identifier(r.packId);
    text(r.name, 40);
    text(r.releaseNotes, 420);
    check(
      Array.isArray(r.conflicts) && r.conflicts.length <= 24,
      "冲突列表超限",
    );
    r.conflicts.forEach(identifier);
    checkRequirements(r.requires, r.packId);
    check(
      Number.isSafeInteger(r.bytes) &&
        r.bytes > 0 &&
        r.bytes <= MAX_BYTES &&
        /^[a-f0-9]{64}$/.test(r.sha256),
      "目录缺少包大小或哈希",
    );
    check(
      satisfies(r.version, r.version) &&
        r.url === r.packId + "-" + r.version + ".wind.json",
      "目录地址异常",
    );
    if (satisfies(CORE, r.requiresCore)) list.push(r);
  }
  return { items: list, signed: !!publicKey, base: u };
}
export async function download(
  store: AssetStore,
  entry: Release,
  baseURL: URL,
  onProgress: (n: number) => void,
  signal?: AbortSignal,
) {
  const u = policy(new URL(entry.url, baseURL).href);
  check(
    u.origin === baseURL.origin &&
      entry.url === entry.packId + "-" + entry.version + ".wind.json" &&
      entry.bytes <= MAX_BYTES,
    "更新地址不符",
  );
  const key = u.href + "#" + entry.sha256;
  const old = await store.read<PartialDownload>("staging", key);
  const bytes = new Uint8Array(entry.bytes);
  let offset = 0;
  const strong = (s: string) => /^"[^"\r\n]{1,128}"$/.test(s);
  if (old && strong(old.etag) && old.bytes.length < entry.bytes) {
    bytes.set(old.bytes);
    offset = old.bytes.length;
  }
  let response = await fetch(u, {
    ...options,
    signal,
    headers: offset
      ? { Range: "bytes=" + offset + "-", "If-Range": old!.etag }
      : {},
  });
  const end = entry.bytes - 1;
  if (
    offset &&
    (response.status !== 206 ||
      response.headers.get("ETag") !== old!.etag ||
      response.headers.get("Content-Range") !==
        "bytes " + offset + "-" + end + "/" + entry.bytes)
  ) {
    offset = 0;
    if (response.status !== 200) {
      await response.body?.cancel();
      response = await fetch(u, { ...options, signal });
    }
  }
  check(
    response.status === (offset ? 206 : 200),
    "服务器响应异常 · " + response.status,
  );
  const etag = response.headers.get("ETag") ?? "";
  let pos = offset,
    last = offset;
  function save() {
    return store.put("staging", key, { bytes: bytes.slice(0, pos), etag });
  }
  try {
    await consume(response, entry.bytes - offset, (data) => {
      bytes.set(data, pos);
      pos += data.byteLength;
      onProgress(pos);
      if (pos - last >= 128 * 1024 && strong(etag)) {
        last = pos;
        void save().catch(() => {});
      }
    });
    check(pos === entry.bytes, "下载中断，可重新尝试");
  } catch (e) {
    if (pos > 0 && pos < entry.bytes && strong(etag)) await save();
    throw e;
  }
  await store.put("staging", key, undefined);
  check((await hash(bytes)) === entry.sha256, "下载包校验失败");
  const loaded = await inspect(
    new TextDecoder("utf8", { fatal: true }).decode(bytes),
  );
  const m = loaded.manifest;
  for (const k of [
    "packId",
    "name",
    "version",
    "requiresCore",
    "requires",
    "conflicts",
    "releaseNotes",
  ] as const)
    check(
      JSON.stringify(m[k]) === JSON.stringify(entry[k]),
      "目录与清单不匹配",
    );
  return loaded.raw;
}
