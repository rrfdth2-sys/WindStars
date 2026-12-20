// Shared binary glTF writer with Meshopt filters.
import { Document, NodeIO } from "@gltf-transform/core";
import { EXTMeshoptCompression as Ext } from "@gltf-transform/extensions";
import { MeshoptEncoder } from "meshoptimizer";
await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions([Ext])
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder });
export function asset() {
  const doc = new Document(),
    buf = doc.createBuffer(),
    scene = doc.createScene();
  doc
    .createExtension(Ext)
    .setRequired(true)
    .setEncoderOptions({ method: Ext.EncoderMethod.FILTER });
  function acc(type, data, C = Float32Array) {
    return doc
      .createAccessor()
      .setType(type)
      .setArray(new C(data))
      .setBuffer(buf);
  }
  return { doc, scene, acc, write: (path) => io.write(path, doc) };
}
