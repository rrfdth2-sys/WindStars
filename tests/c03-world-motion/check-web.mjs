// Compare two private Web directories and their original build receipts.
// No browser, server, model or player save is created by this check.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
const hash = (data) => createHash('sha256').update(data).digest('hex');
function inspect(folder) {
  const path = resolve(folder);
  const file = (name) => readFileSync(join(path, name));
  const receipt = JSON.parse(readFileSync(path + '.receipt.json', 'utf8'));
  const rows = readdirSync(path, { recursive: true })
    .sort()
    .flatMap((name) => {
      const p = join(path, name),
        m = statSync(p);
      return m.isFile() ? [{ name: name.replaceAll('\\', '/'), bytes: m.size, sha256: hash(file(name)) }] : [];
    })
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const manifest = {
    files: rows.length,
    bytes: rows.reduce((n, r) => n + r.bytes, 0),
    sha256: hash(JSON.stringify(rows)),
  };
  assert.deepEqual(manifest, receipt.result, 'web output or receipt changed');
  assert.equal(manifest.files, 95);
  assert.equal(receipt.android, 'NOT RUN');
  assert.equal(receipt.signing, 'NOT RUN');
  const assets = rows.filter((q) => !q.name.startsWith('assets/') && q.name !== 'index.html');
  assert.equal(assets.length, 70);
  assert.equal(hash(file('liora.glb')), receipt.source.c03Model.sha256);
  const html = file('index.html').toString('utf8');
  const entry = html.match(/<script\b[^>]*\bsrc=["'](?:\.\/|\/)?(assets\/index-[\w-]+\.js)["']/)?.[1];
  assert(entry && rows.find((r) => r.name === entry), 'entry missing');
  const src = file(entry).toString('utf8');
  for (const id of ['stick', 'run', 'jump', 'attack', 'c03-skill-mode']) {
    assert(html.includes('id="' + id + '"') && src.includes('"' + id + '"'), id);
  }
  const graph = new Set([entry]);
  for (const fileName of graph) {
    const body = file(fileName).toString('utf8');
    for (const [, target] of body.matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)["']\.\/([\w.-]+\.js)["']/g)) {
      const path = 'assets/' + target;
      assert(
        rows.some((r) => r.name === path),
        'missing bundled dependency',
      );
      graph.add(path);
    }
  }
  assert([...graph].some((k) => k.startsWith('assets/three-')));
  assert([...graph].some((k) => k.startsWith('assets/rapier-wasm-')));
  assert([...graph].some((k) => k.startsWith('assets/m02-dual-entry-')));
  return { manifest, assets, source: receipt.source, graph: graph.size, entryHash: hash(file(entry)) };
}
assert.equal(process.argv.length, 4, 'usage: node check-web.mjs R8_WEB PRIVATE_BUILD');
const a = inspect(process.argv[2]),
  b = inspect(process.argv[3]);
assert.equal(a.manifest.sha256, '72eaf861ab7037f0e7b4f7d47fc77b2d1f3f3343cebc7b6fa0c3bdb29be5e98d');
assert.notEqual(a.entryHash, b.entryHash);
assert.deepEqual(a.assets, b.assets);
assert.deepEqual(a.source, b.source);
console.log(
  JSON.stringify(
    {
      baseline: a.manifest,
      candidate: b.manifest,
      staticIdentical: a.assets.length,
      sourceIdentical: true,
      model: a.source.c03Model.sha256,
      modulesReachable: [a.graph, b.graph],
      entry: [a.entryHash, b.entryHash],
      scope: 'Private built entry and import graph only. Browser, Android, signing and FPS not tested.',
    },
    null,
    2,
  ),
);
