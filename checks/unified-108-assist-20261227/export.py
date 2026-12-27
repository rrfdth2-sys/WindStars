"""Transform 108's private frame exporter by three checked substitutions."""
from integrate import *
from prepare import once,folder
def emit(b,p,walk,out):
    src=pin(b/'checks/unified-103-stop57-20261227/export.py','a2f5eca3ad052905f13fff150646e07fa1e35b7d8c9ec89cfb984a15af85a449').decode()
    assert src.count("pins['again.mjs']")==2
    src=src.replace("pins['again.mjs']","pins['touch.mjs']")
    src=once(src,"{'stopped','exit','landed','away','board','refused'}","{'stopped','exit','landed','away','board','assisting'}")
    env={'__name__':'trial_export','__file__':str(folder/'export.py')}
    exec(compile(src,'108-export','exec'),env)
    # Compact only the two large tables without changing any observation.
    def tables(path,value):
        if path.name in {'touch.json','labels.json'}:
            put(path,(json.dumps(value,ensure_ascii=False,separators=(',',':'))+chr(10)).encode())
        else:save(path,value)
    env['save']=tables
    env['export'](p,walk,out)
if __name__=='__main__':emit(*(Path(x).resolve() for x in sys.argv[1:]))
