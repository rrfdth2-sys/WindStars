"""Check the player save schema and the separate in-session guide flag."""
import json,re,hashlib,sys
from pathlib import Path
assert __debug__
root=Path(sys.argv[1])
here=Path(__file__).resolve().parent
identity=json.loads((here/"inputs.json").read_bytes())
def source(path,expected=None):
 b=(root/path).read_bytes()
 assert hashlib.sha256(b).hexdigest()==(expected or identity["files"][path])
 return b.decode()
schema=source("src/core/save.ts")
main=source("src/main.ts")
guideHash="6cf32a61d14caf06404af7e66d889bd54830dc43e615c15689a0bca5c67a3adf"
guide=source("src/preview/m04-tour/brook.ts",guideHash)
fields=re.findall(r"^  (\w+):",schema.split("export type Save = {",1)[1].split("};",1)[0],re.M)
assert fields=="worldId saveSchemaVersion unlocked stars quests visits items enabled position clock prefs".split()
assert all(x in main for x in ["found.push(i);","for (const i of found) record(book.data.stars, STAR_IDS[i]);"])
assert "recorded=false" in guide and "recorded=true;stop()" in guide and "brook:true" in guide
assert not any(n in guide for n in ("localStorage","sessionStorage","book.persist","SaveBook"))
assert "brook"not in fields and "recorded"not in fields
print(json.dumps(dict(saveFields=fields,star="stars",legacy="found",sessionGuide="brook",guideSource=guideHash,
 guideRecordedLines=[i for i,v in enumerate(guide.splitlines(),1)if "recorded"in v],
 scope="Source check only. No deer route, no guide clear test."),indent=2))
