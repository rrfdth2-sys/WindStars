import hashlib, json, pathlib, zipfile

def content_digest(path):
    with zipfile.ZipFile(path) as z:
        names=z.namelist()
        if len(names)!=len(set(names)) or z.testzip() is not None: raise ValueError('Invalid subset ZIP')
        ns=sorted(n for n in names if n.startswith('glTF/') or n=='License_Standard.txt')
        if set(names)-set(ns)-{'ASSET_INDEX.json'}: raise ValueError('Unexpected subset entry')
        if 'License_Standard.txt' not in ns or 'ASSET_INDEX.json' not in names: raise ValueError('Missing metadata')
        rows=[{'path':n,'sha256':hashlib.sha256(z.read(n)).hexdigest()} for n in ns]
        digest=hashlib.sha256(json.dumps(rows,ensure_ascii=True,sort_keys=True,separators=(',',':')).encode()).hexdigest()
        return digest,len(ns),sum(n.endswith('.gltf') for n in ns)

def verify(path, expected, count, models):
    got=content_digest(path)
    if got!=(expected,count,models): raise ValueError(f'Subset mismatch: {got}')
    return got
