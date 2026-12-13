// Node >=22.18. Queries share the exact catalog and selection policy used by Studio.
import { readFileSync } from "node:fs";
import {
  queryAssets,
  selectAssets,
  assetById,
  assetByModel,
  auditSelection,
} from "../src/resources/registry.ts";

import { queryInventory } from "../src/resources/inventory.ts";
function command(op, input) {
  const read = () =>
    JSON.parse(input === "-" ? readFileSync(0, "utf8") : input);
  switch (op) {
    case "inventory":
      return queryInventory(input ? read() : {});
    case "query":
      return queryAssets(input ? read() : {});
    case "select":
      return selectAssets(read());
    case "get": {
      const a = assetById(input) ?? assetByModel(input);
      if (!a) throw Error("未知素材 ID；候选只能通过稳定 ID 查询");
      return a;
    }
    case "preview": {
      const a = assetById(input) ?? assetByModel(input);
      if (!a?.thumbnail) throw Error("暂无本地缩略图");
      return { id: a.id, thumbnail: a.thumbnail, approved: a.approved };
    }
    case "audit": {
      const { keys, previous } = read();
      return auditSelection(keys, previous);
    }
    default:
      throw Error(
        "node tools/e09-assets.mjs query|select|audit|inventory '<JSON>' 或 get|preview <ID>；使用 - 从 stdin 读取 JSON",
      );
  }
}
try {
  const [op, input] = process.argv.slice(2);
  const value = command(op, input);
  console.log(
    JSON.stringify(
      value,
      (key, v) => (key === "thumbnail" && op !== "preview" ? undefined : v),
      2,
    ),
  );
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
