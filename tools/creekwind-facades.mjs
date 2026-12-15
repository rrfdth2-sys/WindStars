import { strict as assert } from "node:assert";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import manifest from "../studio/forge/rustic-fronts.json" with { type: "json" };

export function inspectFacades(root = ".studio-build/v01b-courts-fronts") {
  assert.equal(manifest.schema, "windstars.creekwind.facade-candidate/1");
  assert.equal(manifest.admission, "HOLD");
  assert.equal(manifest.license, "CC0-1.0");
  const blobs = new Map();
  const presetPath = new URL(
    "../studio/forge/rustic-cottages.json",
    import.meta.url,
  );
  assert.equal(
    createHash("sha256").update(fs.readFileSync(presetPath)).digest("hex"),
    manifest.authoredRecipeSha256,
    "changed cottage grammar",
  );
  root = path.resolve(root);
  assert.equal(fs.realpathSync(root), root, "redirected facade inputs");
  for (const { asset, visual: v } of manifest.rows) {
    assert(
      /^ws_v01b_[a-z_0-9]+_s[0-9]{3}$/.test(asset) &&
        v.file === asset + "_lod1.glb" &&
        v.bytes <= 320000,
      "bad exterior input contract",
    );
    const file = path.join(root, v.file);
    assert(fs.lstatSync(file).isFile() && fs.realpathSync(file) === file);
    const bytes = fs.readFileSync(file);
    assert(
      bytes.length === v.bytes &&
        createHash("sha256").update(bytes).digest("hex") === v.sha256 &&
        bytes.toString("ascii", 0, 4) === "glTF" &&
        bytes.readUInt32LE(4) === 2 &&
        bytes.readUInt32LE(8) === bytes.length &&
        bytes.toString("ascii", 16, 20) === "JSON",
      "changed facade " + v.file,
    );
    const doc = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)));
    assert(
      doc.asset.copyright === manifest.copyright &&
        doc.nodes.length === 1 &&
        doc.nodes[0].mesh === 0 &&
        doc.nodes[0].name === asset + "_lod1" &&
        doc.scenes.length === 1 &&
        doc.scenes[0].extras?.windstars_v01b?.asset_id === asset &&
        !doc.animations?.length &&
        !doc.skins?.length &&
        doc.meshes.length === 1 &&
        doc.buffers.length === 1 &&
        !doc.buffers[0].uri &&
        doc.images.length === v.inlinePng &&
        doc.images.every(
          (o) =>
            !o.uri &&
            o.mimeType === "image/png" &&
            Number.isInteger(o.bufferView),
        ),
      "non-static or external facade " + v.file,
    );
    const primitives = doc.meshes[0].primitives;
    assert.equal(primitives.length, v.primitives);
    assert.equal(
      primitives.reduce((n, p) => n + doc.accessors[p.indices].count / 3, 0),
      v.triangles,
    );
    blobs.set("v01f/facades/" + v.file, bytes);
  }
  assert(
    blobs.size === 3 &&
      [...blobs.values()].reduce((n, b) => n + b.length, 0) <= 860000,
  );
  return blobs;
}

// Explicit private substitution. Keeping the broader shared texture set out of
// the ordinary package also leaves the current court/cottage build unchanged.
export function replaceWithMedievalRidge(blobs) {
  const source = JSON.parse(fs.readFileSync(new URL("../studio/forge/medieval-ridge-assembly.json",import.meta.url)));
  const recipe = fs.readFileSync(new URL("../studio/forge/medieval-ridge-kit.json",import.meta.url));
  const sha = (value) => createHash("sha256").update(value).digest("hex");
  assert.equal(source.recipe,sha(recipe));
  assert.equal(source.license,"CC0-1.0");
  assert.equal(source.licenseSha256,"ec6fd5004514cb0515a7dc1065f474644d31698861597b32e1745945ffec71de");
  assert.equal(source.row.plot,"cw-inn");
  const v=source.row.visual;
  assert(v.file==="ws_v01b_medieval_ridge_v1_s121_lod1.glb"&&v.bytes<=3_500_000);
  const file=path.resolve(".studio-build/medieval-ridge-stage",v.file);
  assert(fs.realpathSync(file)===file && fs.lstatSync(file).isFile());
  const b=fs.readFileSync(file);
  assert.equal(b.length,v.bytes);
  assert.equal(sha(b),v.sha256);
  assert(b.toString("ascii",0,4)==="glTF" && b.readUInt32LE(4)===2 && b.readUInt32LE(8)===b.length);
  const g=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
  assert(g.images.every(q=>!q.uri&&q.mimeType==="image/png"&&Number.isInteger(q.bufferView)));
  assert.equal(g.images.length,v.inlinePng);
  assert.equal(g.meshes[0].primitives.length,v.primitives);
  assert(g.nodes.length===1&&g.nodes[0].mesh===0&&!g.animations?.length&&!g.skins?.length);
  assert.equal(g.meshes[0].primitives.reduce((n,p)=>n+g.accessors[p.indices].count/3,0),v.triangles);
  assert(blobs.delete("v01f/facades/"+manifest.rows[0].visual.file));
  blobs.set("v01f/facades/"+v.file,b);
  assert.equal(blobs.size,3);
}

export function includeG15CourtDecoration(blobs) {
  const p=JSON.parse(fs.readFileSync(new URL("../studio/forge/g15-court-prop.json",import.meta.url)));
  assert(p.file==="g15-sm-prop-firewoodstack-near.glb" && p.bytes<=16384 && p.triangles===108);
  const file=path.resolve(".studio-build/g15-intake/stage-v2",p.file);
  assert(fs.realpathSync(file)===file && fs.lstatSync(file).isFile());
  const b=fs.readFileSync(file);
  assert.equal(b.length,p.bytes);
  assert.equal(createHash("sha256").update(b).digest("hex"),p.sha256);
  assert(b.toString("ascii",0,4)==="glTF" && b.readUInt32LE(4)===2 && b.readUInt32LE(8)===b.length);
  const g=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
  assert(!g.animations?.length&&!g.skins?.length&&g.images.length===1 && g.images.every(q=>!q.uri&&q.mimeType==="image/png"&&Number.isInteger(q.bufferView)));
  assert(g.nodes.some(n=>n.name==="Anchor_Root"));
  blobs.set("v01f/facades/"+p.file,b);
  assert.equal(blobs.size,4);
}
