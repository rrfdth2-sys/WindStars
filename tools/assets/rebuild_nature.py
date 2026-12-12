import hashlib,json,pathlib,sys,zipfile
original=pathlib.Path(sys.argv[1]); output=pathlib.Path(sys.argv[2])
assert hashlib.file_digest(original.open('rb'),'sha256').hexdigest()=='298f6732b872e4cf7b30e6e7abf9641c7f6dc6b326df37ac089533ed7e3d58c9'
readme='''# WindStars candidate nature assets
Source: Quaternius Stylized Nature MegaKit Standard, CC0-1.0. Original glTF files and dependencies retained unmodified; FBX/OBJ duplicates omitted.
Use Three.js GLTFLoader. Preserve alpha MASK, doubleSided and color/normal texture semantics. Test scale, origin, shadows, wind animation and disposal. Instance repeated foliage; use LOD/culling for distant trees. Do not overwrite existing scenery, shaders, world IDs or gameplay code. Use ASSET_INDEX.json to select only necessary models. Candidate assets only; rendering and mobile performance NOT RUN.
'''
with zipfile.ZipFile(original) as z,zipfile.ZipFile(output,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=5) as out:
 names=[i.filename for i in z.infolist() if not i.is_dir() and i.filename.startswith('glTF/') and i.filename!='glTF/desktop.ini']
 models=[]
 for n in sorted(n for n in names if n.endswith('.gltf')):
  g=json.loads(z.read(n)); deps=list(dict.fromkeys([b['uri'] for b in g.get('buffers',[])]+[b['uri'] for b in g.get('images',[])])); assert all('glTF/'+d in names for d in deps)
  tris=sum(g['accessors'][p['indices']]['count']//3 for m in g['meshes'] for p in m['primitives']); models.append(dict(path=n,triangles=tris,dependencies=deps))
 assert len(models)==68 and len(names)==156
 entries=[(n,z.read(n)) for n in names]+[('License_Standard.txt',z.read('License_Standard.txt')),('ASSET_INDEX.json',json.dumps(dict(source='Quaternius Stylized Nature MegaKit Standard',license='CC0-1.0',model_count=len(models),models=models),indent=2).encode()),('README_CODEX.md',readme.encode())]
 for j,(n,data) in enumerate(entries):
  info=zipfile.ZipInfo(n,(2026,12,12,14,28,14 if j<139 else 16)); info.compress_type=zipfile.ZIP_DEFLATED; info.create_system=3; info.external_attr=25165824
  out.writestr(info,data,compress_type=zipfile.ZIP_DEFLATED,compresslevel=5)
digest=hashlib.file_digest(output.open('rb'),'sha256').hexdigest()
print(digest)
assert digest=='e471872c817bb65187d7a7e6e4e6bdd5eb14b0d964e5e2e8504de04ec00613ec', 'Rebuilt ZIP differs; do not publish as the original'
