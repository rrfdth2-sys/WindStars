import hashlib,json,pathlib,re,sys,zipfile
D=pathlib.Path(__file__).resolve().parent
old,yard,yhs,shaft,shs,out=sys.argv[1:]
sha=lambda b:hashlib.sha256(b).hexdigest()
old=pathlib.Path(old)
assert sha(old.read_bytes())=="aa4b0a1575a9db35a2bb214ce79378b96ac038ec41369d2750a06de8b96a35b3"
payload={}
with zipfile.ZipFile(old) as prior, zipfile.ZipFile(D/"out/manifest.apk") as base:
 for name in base.namelist():
  assert name in {"AndroidManifest.xml","resources.arsc"}
  payload[name]=base.read(name)
 for mode,digest,location in [("yard",yhs,yard),("shaft",shs,shaft)]:
  root=pathlib.Path(location)
  inventory=[]
  for f in sorted(root.rglob("*")):
   assert not f.is_symlink()
   if not f.is_file():continue
   name=f.relative_to(root).as_posix()
   assert re.fullmatch(r"[A-Za-z0-9._/-]+",name) and not {"",".",".."} & set(name.split("/"))
   b=f.read_bytes();d=sha(b)
   payload["assets/objects/"+d]=b
   inventory.append({"name":name,"bytes":len(b),"sha256":d})
  i=json.dumps(inventory,separators=(",",":"),ensure_ascii=False).encode()
  assert sha(i)==digest and any(row["name"]=="index.html" for row in inventory),(mode,sha(i),digest)
  payload[f"assets/preview/{mode}-inventory.json"]=i
  key=f"assets/preview/{mode}-synthetic-save.json"
  seed=prior.read(key);s=json.loads(seed)
  assert s["saveSchemaVersion"]==2 and s["enabled"]==[] and s["position"]
  payload[key]=seed
  print(f"{mode}: {len(inventory)} assets inventory {digest}; synthetic {sha(seed)}")
payload["classes.dex"]=(D/"out/classes.dex").read_bytes()
with zipfile.ZipFile(out,"w") as Z:
 for n,b in sorted(payload.items()):
  Z.writestr(zipfile.ZipInfo(n),b,compress_type=zipfile.ZIP_STORED if n=="resources.arsc" else zipfile.ZIP_DEFLATED,compresslevel=8)
with zipfile.ZipFile(out) as Z:
 assert not Z.testzip() and set(Z.namelist())==set(payload)
 assert all(Z.read(n)==b for n,b in payload.items())
print(f"Unsigned {pathlib.Path(out).stat().st_size} bytes")
