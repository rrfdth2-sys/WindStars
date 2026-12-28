"""Check known markers under ONE WindStars workspace. Python 3.12+. Never extract archives."""
import argparse
import hashlib
import json
import os
from pathlib import Path
from zipfile import BadZipFile, ZipFile

from inputs import LAUNCH, WEB

SKIP = {'node_modules', '.git', 'profile', 'preview-profile', 'isolated', '__pycache__',
        '.cache', 'cache', 'gpucache', 'default', 'browser-data', 'user-data-dir'}
MORE = ('.7z', '.tgz', '.tar', '.rar', '.zst', '.bundle', '.tar.gz')
TYPES = {'A': 'baseline', 'K': 'candidate'}


def markers(root):
    counts = dict.fromkeys(('directories archives errors motionFile buildFile targetsTogether '
                            'candidateLauncher baselineLauncher candidateManifest baselineManifest '
                            'archiveMotion archiveBuild archiveBoth archiveCandidateLauncher '
                            'archiveBaselineLauncher archiveOther').split(), 0)
    if not (root / 'source').is_dir() or not (root / 'candidates').is_dir():
        raise ValueError('expected WindStars workspace with source and candidates')

    def error(_):
        counts['errors'] += 1

    def fingerprint(data, archived=False):
        digest = hashlib.sha256(data).hexdigest()
        for role, label in TYPES.items():
            if digest == LAUNCH[role]:
                key = 'archive' + label.title() if archived else label
                counts[key + 'Launcher'] += 1
            if not archived and digest == WEB[role]:
                counts[label + 'Manifest'] += 1

    def archive(path):
        with ZipFile(path) as z:
            names = z.namelist()
            counts['archives'] += 1
            m = any(n.endswith('src/world/p0-motion83.ts') for n in names)
            b = any(n.endswith('tools/m04-69.mjs') for n in names)
            counts['archiveMotion'] += int(m)
            counts['archiveBuild'] += int(b)
            counts['archiveBoth'] += int(m and b)
            for entry in z.infolist():
                if entry.filename.split('/')[-1] == 'play.mjs' and entry.file_size <= 65536:
                    fingerprint(z.read(entry), True)

    for folder, dirs, files in os.walk(root, onerror=error, followlinks=False):
        here = Path(folder)
        dirs[:] = [d for d in dirs if d.lower() not in SKIP and not (here / d).is_junction()]
        counts['directories'] += 1
        for name in files:
            n = name.lower()
            if n not in {'p0-motion83.ts', 'm04-69.mjs', 'play.mjs', 'web.manifest.json',
                         'manifest.json'} and not n.endswith(MORE + ('.zip',)):
                continue
            p = here / name
            try:
                if p.is_symlink() or p.is_junction():
                    continue
                if n == 'p0-motion83.ts':
                    counts['motionFile'] += 1
                    if here.name == 'world' and here.parent.name == 'src' and here.parent != root:
                        counts['targetsTogether'] += int((here.parents[1] / 'tools' / 'm04-69.mjs').is_file())
                elif n == 'm04-69.mjs':
                    counts['buildFile'] += 1
                elif n.endswith('.zip'):
                    archive(p)
                elif n.endswith(MORE):
                    counts['archiveOther'] += 1
                elif p.stat().st_size <= 200000:
                    fingerprint(p.read_bytes())
            except (OSError, RuntimeError, BadZipFile) as exc:
                error(exc)
    return counts


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('workspace', type=Path)
    output = markers(ap.parse_args().workspace)
    print(json.dumps(output))
    raise SystemExit(2 if output['errors'] else 0)
