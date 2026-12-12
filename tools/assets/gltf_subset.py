import hashlib, json, pathlib, posixpath, stat, sys, urllib.parse, zipfile

def build(source, output, expected, include_preview=True):
    with open(source, 'rb') as f:
        assert hashlib.file_digest(f, 'sha256').hexdigest() == expected, 'Source hash mismatch'
    with zipfile.ZipFile(source) as z:
        entries = [i for i in z.infolist() if not i.is_dir()]
        assert len(entries) <= 20000 and sum(i.file_size for i in entries) <= 2*1024**3
        names = set()
        for i in entries:
            p = pathlib.PurePosixPath(i.filename)
            assert not p.is_absolute() and '..' not in p.parts and '\\' not in i.filename and ':' not in i.filename and not stat.S_ISLNK(i.external_attr >> 16)
            assert i.filename not in names, 'Duplicate entry'; names.add(i.filename)
        assert z.testzip() is None
        licenses = sorted(n for n in names if pathlib.PurePosixPath(n).name == 'License_Standard.txt')
        assert len(licenses) == 1 and b'CC0 1.0' in z.read(licenses[0]), 'License not verified'
        root = posixpath.dirname(licenses[0]); prefix = (root+'/' if root else '')+'glTF/'
        models = sorted(n for n in names if n.startswith(prefix) and n.lower().endswith('.gltf'))
        assert models, 'No glTF models'
        keep = set(models); index = []
        for name in models:
            g = json.loads(z.read(name)); deps = set()
            for item in g.get('buffers', []) + g.get('images', []):
                uri = item.get('uri')
                if uri is None or uri.startswith('data:'): continue
                u = urllib.parse.urlsplit(uri); rel = urllib.parse.unquote(u.path)
                assert not (u.scheme or u.netloc or u.query or u.fragment or rel.startswith('/') or '\\' in rel or '..' in pathlib.PurePosixPath(rel).parts), 'Unsafe URI'
                dep = posixpath.normpath(posixpath.join(posixpath.dirname(name), rel))
                assert dep.startswith(prefix) and dep in names, 'Missing dependency: '+dep
                deps.add(dep)
            keep.update(deps)
            index.append({'path':'glTF/'+name[len(prefix):], 'dependencies':['glTF/'+d[len(prefix):] for d in sorted(deps)]})
        def write(out, name, data):
            info = zipfile.ZipInfo(name, (1980,1,1,0,0,0)); info.compress_type = zipfile.ZIP_DEFLATED
            out.writestr(info, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=5)
        with zipfile.ZipFile(output,'w') as out:
            write(out,'License_Standard.txt',z.read(licenses[0]))
            for name in sorted(keep): write(out,'glTF/'+name[len(prefix):],z.read(name))
            preview = (root+'/' if root else '')+'Preview.jpg'
            if include_preview and preview in names: write(out,'Preview.jpg',z.read(preview))
            write(out,'ASSET_INDEX.json',json.dumps({'source_sha256':expected,'license':'CC0-1.0','model_count':len(index),'models':index},indent=2).encode())
    with zipfile.ZipFile(output) as z: assert z.testzip() is None
    with open(output,'rb') as f: digest=hashlib.file_digest(f,'sha256').hexdigest()
    print(json.dumps({'models':len(index),'files':len(keep),'sha256':digest,'bytes':pathlib.Path(output).stat().st_size}))

if __name__ == '__main__': build(*sys.argv[1:])
