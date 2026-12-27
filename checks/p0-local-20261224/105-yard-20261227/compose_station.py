from pathlib import Path
import os
os.umask(0o077)
H=Path(__file__).resolve().parent
e=(H/'entry.mjs').read_text()
e=e[:e.index('try{\n assert(fresh&&host.entry')]
e=e[:e.index('const testSeed=')]+"""const fixture=read(join(root,'near-A1/input.json'));
assert.equal(hash(fixture),'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6');
const testSeed=JSON.stringify(JSON.parse(fixture));
"""+e[e.index("const k='windstars.save.2'"):]
e=e.replace("['wind-stars-v1','{\"open\":[0],\"found\":[]}'", "['wind-stars-v1','{\"open\":[0,1],\"found\":[5,20]}'")
(H/'station.mjs').write_text(e+(H/'station.js').read_text())
(H/'station-serial.py').write_text((H/'serial.py').read_text().replace('entry.mjs','station.mjs'))
