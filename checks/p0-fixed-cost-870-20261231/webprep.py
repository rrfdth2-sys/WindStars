"""Private Web smoke. Reuse the pinned production launcher flow with a separate, explicitly labelled test manifest."""
from stage import *
import types
kit,u,d,original=map(lambda f:Path(f).resolve(),sys.argv[1:])
launcher=original/'play.mjs'
assert sha(launcher.read_bytes())=='a368ee16b4a75e511a948d7084efe49a5e6072cd146342893955da7eb598241f'
proof=load(d/'B/trace-build.json')
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=original,text=True).strip()=='OK 101 '+proof['raw']
assert digest(inv(d/'on'))==load(here/'trial-lock.json')['trial']
assert sha((prior/'prepare.py').read_bytes())=='4d83ea8b3fee2279301d56860793570d9171ceda2c111d1cb09b6ad51e08ab5f'
prep=(prior/'prepare.py').read_text()
for k,v in [('out=d/mode',"out=d/'Web'"),("d/'observe-instrumented.mjs'","d/'observe-web.mjs'"),("here/'tap.mjs'","here/'webtap.mjs'")]:
 assert prep.count(k)==1
 prep=prep.replace(k,v)
cfg={'__file__':str(prior/'prepare.py'),'__name__':'production_probe'}
exec(compile(prep,'prepare_web','exec'),cfg)
cfg['here']=here
cfg['prepare'](kit,u,d,'B')
web=d/'Web'
stamp=load(web/'trace-build.json')
assert stamp['observed']!=proof['observed'] and stamp['raw']==proof['raw'] and stamp['proof']==proof['proof']
assert load(web/'observed.json')==load(d/'B/observed.json')
# Neither the original launcher nor the test-only copy can load the other's manifest.
assert launcher.read_text().count(proof['raw'])==1
lab=launcher.read_text().split('export async function play()')[0].replace(proof['raw'],stamp['observed']).replace(
 '  const files=validate(),web=', '  assert(test&&high&&test.touch);const files=validate(),web=')
put(web/'lab-only.mjs',('// Isolated trial with its own measurement-only manifest. No production entry.\n'+lab).encode())
shutil.copytree(original/'runtime',web/'runtime',copy_function=os.link)
meta=dict(source=proof['source'],officialWeb=proof['raw'],launcher=sha(launcher.read_bytes()),labWeb=stamp['observed'],
   labAdapter=sha((web/'lab-only.mjs').read_bytes()),probe=sha((here/'webtap.mjs').read_bytes()),unchanged=stamp['fixed'],effective=stamp['flags'])
write(web/'stamp.json',meta)
print(meta)
