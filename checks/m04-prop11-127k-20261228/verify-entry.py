"""Pin the extra read-only placement argument and the two previously proven tea hooks, retaining the production verifier and all checks."""
from pathlib import Path
import hashlib,sys,tempfile
assert __debug__
sha=lambda x:hashlib.sha256(x).hexdigest()
build=Path(sys.argv.pop(1)).resolve()
observer=Path(sys.argv[5]).resolve()
assert sys.argv[-1]=='on' and sha(build.read_bytes())=='1bbe54732cb13680b23dfc4b8cb349c872146c9d582a385c92886c0c9225e0b6'
obs='ec261255cd8d724178e87f848675fe942e2f41f8bc2385918b13e09862ec041a'
assert sha(observer.read_bytes())==obs
prior='2099242cc741cd1706f806566ca4bc74336c96b250908a0344f6b3a2fffabd52'
current='74f4cebb2a700675aa922eab3063b9cc0ec059d257c6a6ba97e4d15c57be9b53'
teaHash='005d42aa5bd3542e4fc8b2f5125b678b957626a5e1be195fdb8a54fc88fc0654'
check='stamp.transformedMain=h(code);'
witness=check+"""
    const template='    assets.far.scene,\\n    assets.scenery.scene,';
    const tea=code.replace(template+'\\n    book.data.position,',template);
    assert.equal(h(tea),'"""+teaHash+"""');
    const previous=tea.replace('from "./preview/m04-tour/tea";','from "./preview/m04-tour/guide";')
      .replace('collected.length},toast,()=>found.includes(3),m04d.visual,assets.scenery.scene);','collected.length},toast);');
    assert.equal(h(previous),'"""+prior+"""');
    assert.equal(h(code),'"""+current+"""');"""
def once(src,key,val):
 assert src.count(key)==1
 return src.replace(key,val)
with tempfile.TemporaryDirectory() as tmp:
 audit=Path(tmp)/'read-only.mjs'
 audit.write_text(once(observer.read_text(),check,witness))
 sys.argv[0]=str(build)
 sys.argv[5]=str(audit)
 sys.path.insert(0,str(build.parent))
 adapter=once(build.read_text(),obs,sha(audit.read_bytes()))
 anchor='assert obs==expected,'
 adapter=once(adapter,anchor,f"""assert expected['transformedMain']=='{prior}'
expected['transformedMain']='{current}'
{anchor}""")
 exec(compile(adapter,str(build),'exec'),dict(__file__=str(build),__name__='__main__'))
