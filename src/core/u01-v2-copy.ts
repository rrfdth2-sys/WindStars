/** Private Web acceptance of a *copy*, not an Android upgrade or a new save format.
 * Only the explicit joint-world build can opt in. Never write the live v2, its
 * legacy mirror, or either backup. A target that already exists always wins.
 */
import { localRailCandidateStorage } from "./m02-save-scope";
import { MAX_SAVE, OLD, ORIGINAL, RESTORE, SLOT, SaveBook, type Location } from "./save";

export const copyPrefix = import.meta.env?.VITE_WS_M02_UNIFIED==="1"
  ? "windstars.u01-g-m02-unified-copy-v2." : import.meta.env?.VITE_WS_M02_JADE_MIRROR==="1"
  ? "windstars.u01-g-jade-mirror-copy-v2." : import.meta.env?.VITE_WS_M02_SHAFT_PIN
  ? "windstars.u01-g-ridge-tide-shaft-copy-v2." : import.meta.env?.VITE_WS_M02_RIDGE_LINK === "1"
  ? "windstars.u01-g-ridge-link-copy-v2." : import.meta.env?.VITE_WS_M02_RIDGE_WEST === "1"
  ? "windstars.u01-g-ridge-west-copy-v2." : import.meta.env?.VITE_WS_M02_DUAL_END_POCKETS === "1"
  ? "windstars.u01-g-dual-end-copy-v2." : import.meta.env?.VITE_WS_M02_MIRROR_TRUNK_SHORE === "1"
  ? "windstars.u01-g-mirror-trunk-shore-copy-v2." : import.meta.env?.VITE_WS_M02_SILVER_WEST_POCKET === "1"
  ? "windstars.u01-g-silver-west-copy-v2." : import.meta.env?.VITE_WS_M02_MIRROR_TRUNK_POCKET === "1"
  ? "windstars.u01-g-mirror-trunk-copy-v2." : import.meta.env?.VITE_WS_U01_WEST_RUNOFF === "2"
  ? "windstars.u01-west-runoff-saddle-copy-v2." : import.meta.env?.VITE_WS_U01_WEST_RUNOFF === "1"
  ? "windstars.u01-west-runoff-build-copy-v2." : import.meta.env?.VITE_WS_U01_WEST_CHAIN === "cut"
  ? "windstars.u01-west-chain-build-copy-v2." : import.meta.env?.VITE_WS_U01_WEST_PINE_TRANSPLANT === "1"
  ? "windstars.u01-west-pine-inspect-copy-v2." : import.meta.env?.VITE_WS_U01_WEST_REV2_INSPECT === "1"
  ? "windstars.u01-west-rev2-inspect-copy-v2." : import.meta.env?.VITE_WS_U01_JADE_BANK_NEXT === "1"
  ? "windstars.u01-g-jade-bank-next-copy-v2." : import.meta.env?.VITE_WS_U01_S43_NEXT === "1"
  ? "windstars.u01-g-s43-next-copy-v2." : import.meta.env?.VITE_WS_U01_RETURN_MOUTH_PILOT === "lap"
  ? "windstars.u01-g-return-first-lap-copy-v2." : import.meta.env?.VITE_WS_U01_RETURN_MOUTH_PILOT
  ? "windstars.u01-g-return-mouth-copy-v2." : import.meta.env?.VITE_WS_U01_RETURN_COLD
  ? "windstars.u01-g-return-cold-copy-v2." : import.meta.env?.VITE_WS_U01_G_S43 === "1"
  ? "windstars.u01-g-s43-test-copy-v2." : import.meta.env?.VITE_WS_U01_G_MANUAL_LIFT === "1"
  ? "windstars.u01-g-manual-lift-copy-v2." : import.meta.env?.VITE_WS_U01_G === "1"
  ? "windstars.u01-g-copy-v2." : "windstars.u01-copy-v2.";
const guard = (valid: boolean, reason: string) => {
  if (!valid) throw Error("存档保护 · " + reason + "，未改写原进度");
};

// SaveBook normalizes IDs and omits unrecognized properties. On transfer,
// any lossy normalization is a reason to stop, not permission to drop data.
function unchanged(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object" ||
      Array.isArray(a) !== Array.isArray(b)) return false;
  const entries = Object.entries(a);
  return entries.length === Object.keys(b).length &&
    entries.every(([k,v])=>Object.hasOwn(b,k) && unchanged(v,(b as Record<string,unknown>)[k]));
}

export function prepareV2Copy(store: Storage, href: string) {
  guard(href === "https://appassets.androidplatform.net/index.html", "仅允许离线候选入口");
  const dest = localRailCandidateStorage(store, copyPrefix);
  const existing = dest.getItem(SLOT);
  const first = existing === null;
  guard(!first || !dest.length, "候选槽记录不完整");
  const source = first ? store.getItem(SLOT) : null;
  const fresh = first && source === null;
  const noLegacy = () => [OLD, ORIGINAL, RESTORE].every(k=>store.getItem(k) === null);
  guard(!fresh || noLegacy(), "只有旧版或备份记录，不能按空档启动");
  const original = existing ?? source;
  guard(original === null || original.length <= MAX_SAVE, "进度过大");

  // Stage only one slot, including SaveBook's initialization on a clean
  // device. No candidate record exists until the real world is mounted.
  let staged = original;
  let activated = false;
  const view: Storage = {
    get length() { return activated ? dest.length : Number(staged !== null); },
    key: i => activated ? dest.key(i) : !i && staged !== null ? SLOT : null,
    getItem: k => activated ? dest.getItem(k) : k === SLOT ? staged : null,
    setItem(k,v) {
      if (activated) return dest.setItem(k,v);
      guard(k === SLOT && staged === null, "过早的写入");
      staged = v;
    },
    removeItem(k) { guard(activated,"过早的删除"); dest.removeItem(k); },
    clear() { throw Error("不能批量清除存档"); },
  };
  const book = new SaveBook(view);
  guard(book.writable && staged !== null, "v2 格式或内容无效");
  if (original !== null) {
    const json: unknown = JSON.parse(original);
    // Native SLOT is compact JSON (not an export envelope). Reject duplicate
    // keys and unexpected changes; ordinary v2 has no cryptographic signature.
    guard(JSON.stringify(json) === original && unchanged(json, book.data), "v2 数据不能无损读取");
  }
  guard(!first || book.data.enabled.length === 0, "原档依赖尚未迁移的扩展包");
  const at = book.data.position;
  if (first && !fresh) book.notice = "已从旧进度创建体验副本，后续只保存到副本";

  return {
    book,
    confirm(writable: boolean, live: string[], position: Location | null) {
      guard(!activated && writable && book.writable, "候选存储不可写");
      guard(unchanged(book.data.enabled, live), "扩展包与存档不匹配");
      if (at) {
        // Never silently persist World.restore's fallback spawn. Wider
        // shifts (e.g. a newly blocked parcel) require a separate review.
        guard(position !== null && position.region === at.region && position.layer === at.layer &&
          Math.hypot(...position.xyz.map((v,i)=>v-at.xyz[i])) <= 0.25, "落脚点与旧进度不一致");
      }
      guard(dest.getItem(SLOT) === existing && (!first ||
        (!dest.length && store.getItem(SLOT) === source && (!fresh || noLegacy()))),
        "加载期间进度已变更");
      if (first) {
        try { dest.setItem(SLOT, staged!); }
        catch { throw Error("存档保护 · 体验副本不能保存，未改写原进度"); }
      }
      guard(dest.getItem(SLOT) === staged, "副本写入校验失败");
      activated = true;
    },
  };
}
