"""Restore the already-reviewed private G15 GLB from its exact original archive.
No archive code or external dependencies. Usage: python3 this.py input.zip new.glb
"""
import hashlib
import json
import pathlib
import struct
import sys
import zipfile

source, output = map(pathlib.Path, sys.argv[1:])
def sha(data):
    return hashlib.sha256(data).hexdigest()
assert sha(source.read_bytes()) == "4d00bdf6012c825f5710acbe0d5d751c7d6a7fe6f67682e6f50ea83d6cf7dc57"
folder = "WindStars_G15_Batch3_VillageProps/assets/"
with zipfile.ZipFile(source) as z:
    base = z.read(folder + "meshes/SM_Prop_FirewoodStack_LOD0.glb")
    png = z.read(folder + "textures/T_Village_Props_Atlas_Albedo.png")
assert sha(base) == "a92656e68c36ba79d2cb7ebd8b6f1805cb2c1820feae0f1310ce236e842297c8"
assert sha(png) == "6197aad0bb5fe71b2a439941c1d70e0cd2a41187e3ce5b6b48808614897f8f82"
size = struct.unpack_from("<I", base, 12)[0]
scene = json.loads(base[20:20 + size])
data = base[28 + size:]
assert scene["buffers"] == [{"byteLength": len(data)}]
assert len(scene["images"]) == 1 and len(scene["bufferViews"]) == 4
scene["images"][0] = {"bufferView": 4, "mimeType": "image/png"}
scene["bufferViews"].append({"buffer": 0, "byteOffset": len(data), "byteLength": len(png)})
data += png
data += bytes((-len(data)) % 4)
scene["buffers"][0]["byteLength"] = len(data)
j = json.dumps(scene, separators=(",", ":"), ensure_ascii=False).encode()
j += b" " * ((-len(j)) % 4)
result = struct.pack("<4sII", b"glTF", 2, 28 + len(j) + len(data))
result += struct.pack("<I4s", len(j), b"JSON") + j
result += struct.pack("<II", len(data), 0x004E4942) + data
assert sha(result) == "9f3e9468ece4762f2ad19e9d672abbb32650cda4a73423d25162a63d9043c9a3"
with output.open("xb") as f:
    f.write(result)
print(f"{len(result)} {sha(result)}")
