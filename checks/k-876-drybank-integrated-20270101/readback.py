import os,sys,pathlib,hashlib,json,zipfile
root=pathlib.Path(sys.argv[1]);records=json.loads((root/'packed.json').read_text())
result={}
for name,rec in records.items():
 p=root/'archives'/rec['name'];q=root/'library-check'/rec['name']
 assert p.is_file()and q.is_file()and not p.samefile(q)and not q.is_symlink()
 assert p.read_bytes()==q.read_bytes()and hashlib.sha256(q.read_bytes()).hexdigest()==rec['sha256']
 assert q.stat().st_size==rec['bytes']
 for attr in ('user.library-file-id','user.library-file-version'):
  assert os.getxattr(p,attr)==os.getxattr(q,attr)
 with zipfile.ZipFile(q)as z:
  assert z.testzip()is None and len(z.namelist())==rec['members']
  assert all(z.read(k)==(root/'dist-check'/k).read_bytes()for k in z.namelist())
  assert hashlib.sha256(z.read(q.stem+'/SHA256SUMS')).hexdigest()==rec['manifestSHA']
 result[name]=dict(**rec,readBack=True,separateFile=True,verifiedIdentityAndVersion=True,verifiedUnpackedMembers=True)
print(json.dumps(result,indent=1))
