"""Stage only the accepted scope's one exterior via the Forge/V01-B adapter."""
from pathlib import Path
import runpy
import sys

assert len(sys.argv) == 2
root = Path(__file__).resolve().parent.parent
engine = root / "tools/creekwind-generate-cottages.py"
sys.argv = [str(engine), sys.argv[1], str(root / ".studio-build/v01b-fronts"), "--stage-prototype"]
runpy.run_path(str(engine), run_name="__main__")
