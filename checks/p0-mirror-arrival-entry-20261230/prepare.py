"""Extend only the browser test driver. Reuse the pinned, in-memory candidate without any game edits."""
from pathlib import Path
import hashlib,sys
assert __debug__
source,dest=map(Path,sys.argv[1:3])
assert not dest.exists()
base=(source/'web.mjs').read_bytes()
assert hashlib.sha256(base).hexdigest()=='04d09f6de55f8d96102b3c516943f902b8411eb0b2d44b92ab2e6bb2517aa208'
head,part=base.decode().split('     const tap=async selector=>{')
assert 'await tap(' not in head and 'await tap(' in part
assert head.count("'ws-perf-export'].includes(b.id)")==1
head=head.replace("'ws-perf-export'].includes(b.id)","'ws-perf-export','ws-perf-hide','ws-full-perf-run'].includes(b.id)")
pin="assert.equal(sha(candidate),'10f00bd371cb683ff0da80497de56a3b340d5ad918585893b5a8ff029f8b4b31')\n"
head=head.replace("if(process.argv[6]==='--check')",pin+"if(process.argv[6]==='--check')")
assert pin in head
body=(Path(__file__).resolve().parent/'touch.mjs.in').read_text()
driver=head+body
assert driver.count('chromium.launch(')==driver.count('browser.newContext(')==driver.count("page.goto(")==1
assert all(word not in driver for word in ('readPixels','toDataURL(','screenshot(','requestAnimationFrame(','performance.now=','dispatchEvent(','page.reload(','setPixelRatio(','clipboard.writeText('))
dest.write_text(driver)
print('pinned driver',hashlib.sha256(driver.encode()).hexdigest())
