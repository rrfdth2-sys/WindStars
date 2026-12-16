# Return corridor construction map

The **331 m** in the title is the nominal project length, not commissioned
track. The diagram covers the true southeast-world coordinates occupied by
the available construction evidence. Separate construction paths are not
connected by decorative strokes. No added edge, station, or loop enters G.

Regenerate with Node from the WindStars checkout once the commits in the
source manifest are fetched:

```sh
node tools/m02-return-map.mjs studio/examples/m02/return331-sources.json /tmp/return331
inkscape --export-type=png --export-filename=/tmp/return331.png /tmp/return331.svg
```

The generator compares exact SHA-256s before reading geometry, uses shared
X-east/Z-south metres, and plots exact x/z cubic controls. The crop circle is
the protected reserve, not a guessed field boundary. The old rock marker is
from its real production trial observation. Outputs are SVG and a readable
JSON ledger. This is reporting only: no map edits, APK or B25 changes.
