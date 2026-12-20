// Exact CC0 candidate subset. This does NOT alter the E10-B registry, grant
// public distribution, approve all supplied assets or emit a signing artifact.
import fs from "node:fs";
import { resolve, join } from "node:path";
import { strict as assert } from "node:assert";
import { createHash } from "node:crypto";
const hash = (b) => createHash("sha256").update(b).digest("hex");
export const contract = Object.freeze({
  schema: "windstars.f.v01.private-set/1",
  admission: "HOLD",
  Android: "NOT RUN",
  scope: "Local unsigned packaging tests only, no public release",
  manifest: "75ba009a823151f282af85f02a1ebdf29d5337dc874b6bdc53904e3e1164abc6",
  b: {
    archive: "63432d37b06271fdc75ab0b853c33f352e9b4617a61e0e901729f32f82161a4e",
    license: "c6580e4addb183271a80a5db91f5a1cb522ca38cb4ea6e44fbe9100ca72f4016",
    provenance:
      "40eb835974d478f37a3bbf38cb25dc0fb125872f3119f076652626fe9dc3e9cd",
  },
  g: {
    archive: "620f135b59fa9f922b4c76920ef5b67434751158947838cda4a83866a3bc5f8e",
    license: "788c4e6e491b7198aa7cd67918d74d9de9ce3d5992bf106ba7cc5b5ddec07298",
    provenance:
      "e100b836c4dd4f6c44aa5e0cda9716fce84f905442b688adca94f3c794345cf9",
  },
  count: 38,
  bytes: 767702,
});
function locked(file, expected) {
  const path = resolve(file);
  assert(
    fs.realpathSync(path) === path && fs.lstatSync(path).isFile(),
    "Not a regular screened input",
  );
  const b = fs.readFileSync(path);
  assert(hash(b) === expected, "Stale or mismatched screened input");
  return b;
}
const read = (name, key) => JSON.parse(locked(name, key));
const cc = "WindStars Original Procedural Asset (CC0-1.0 / Internal)";
export function inspectSet(b, g, ledger, readBytes) {
  assert(
    b.archiveSha256 === contract.b.archive &&
      b.licenseSha256 === contract.b.license &&
      b.admission === "HOLD" &&
      b.embedded.copyright === cc &&
      b.files.length === 4,
  );
  assert(
    g.source.sha256 === contract.g.archive &&
      g.source.licenseSha256 === contract.g.license &&
      g.status === "HOLD" &&
      g.releaseAllowed === false &&
      g.files.length === 34,
  );
  assert.equal(ledger.length, contract.count);
  const expected = new Map();
  for (const f of b.files) {
    assert(
      /^ws_v01b_cottage_(single|loft)_s101_(lod0|col)\.glb$/.test(f.candidate),
    );
    expected.set("v01b-private/" + f.candidate, {
      name: "v01f/b/" + f.candidate,
      hash: f.candidateSha256,
      bytes: f.bytes,
    });
  }
  for (const f of g.files) {
    assert(/^[a-f0-9]{64}\.(glb|json|png)$/.test(f.file));
    expected.set("f04-private/" + f.file, {
      name: "v01f/g/" + f.file,
      hash: f.file.slice(0, 64),
      bytes: f.bytes,
    });
  }
  assert.equal(expected.size, contract.count);
  const blobs = new Map();
  let total = 0;
  const formats = { glb: 0, png: 0, json: 0 };
  for (const f of ledger) {
    const x = expected.get(f.path);
    assert(
      x && f.bytes === x.bytes && f.sha256 === x.hash && !blobs.has(x.name),
      "Changed private set or unsupported reference",
    );
    const bytes = readBytes(f.path, x.hash);
    assert(
      bytes.length === f.bytes && hash(bytes) === x.hash,
      "Private bytes do not match manifest",
    );
    if (x.name.endsWith(".glb")) {
      assert(
        bytes.toString("ascii", 0, 4) === "glTF" &&
          bytes.readUInt32LE(4) === 2 &&
          bytes.readUInt32LE(8) === bytes.length &&
          bytes.toString("ascii", 16, 20) === "JSON",
      );
      const doc = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)));
      assert.equal(doc.asset.copyright, cc);
      assert(doc.buffers.every((a) => a.uri === undefined));
      for (const img of doc.images ?? [])
        if (img.uri !== undefined)
          assert(
            /^\.\.\/textures\/[a-f0-9]{64}\.png$/.test(img.uri) &&
              expected.has(
                "f04-private/" + img.uri.slice("../textures/".length),
              ),
            "Unapproved texture URI",
          );
      formats.glb++;
    } else if (x.name.endsWith(".json")) {
      const m = JSON.parse(bytes);
      assert(
        m.state === "HOLD" &&
          m.source.sha256 === contract.g.archive &&
          m.source.licenseSha256 === contract.g.license,
      );
      assert(
        m.instances.length === 14 &&
          Object.keys(m.models).length === 12 &&
          Object.values(m.models).every((p) => p.approved === false),
      );
      formats.json++;
    } else {
      assert.equal(bytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
      formats.png++;
    }
    blobs.set(x.name, bytes);
    total += f.bytes;
  }
  assert.equal(total, contract.bytes);
  assert.deepEqual(formats, { glb: 32, png: 5, json: 1 });
  return blobs;
}
export function loadSet(bDoc, gDoc) {
  const base = resolve(".studio-build");
  const manifest = read(
    join(base, "f04-inputs-" + contract.manifest + ".json"),
    contract.manifest,
  );
  const b = read(bDoc, contract.b.provenance),
    g = read(gDoc, contract.g.provenance);
  const readBytes = (relative, digest) => locked(join(base, relative), digest);
  return { b, g, manifest, blobs: inspectSet(b, g, manifest, readBytes) };
}
export function emitSet(blobs, folder) {
  assert(!fs.existsSync(join(folder, "v01f")) && blobs.size === contract.count);
  for (const dir of ["b", "g"])
    fs.mkdirSync(join(folder, "v01f", dir), { mode: 0o700, recursive: true });
  for (const [name, b] of blobs) {
    assert(/^v01f\/[bg]\/[a-z0-9_]+\.(glb|json|png)$/.test(name));
    fs.writeFileSync(join(folder, name), b, { flag: "wx", mode: 0o600 });
  }
}
