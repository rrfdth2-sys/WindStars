# M02 map and evidence ledger

This reporting-only export uses the existing regional Forge registry and the
same Atlas / surface-chart projection as the game. It needs the **exact**
districts.json from the previously pinned M02 production Web field snapshot
(`5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4`).
No packaging, runtime, navigation privileges, saved state or B25 changes.

Run from the M02 dual-world production baseline
(`7a10d4b1704a085a4f12cbe733dbd2eb080f2232`, or this report branch built on it):

```sh
npm ci
node tools/m02-rail-overview.mjs /path/to/pinned/districts.json /path/to/overview studio/examples/m02/world-overview-sources.json /path/to/meadow-jade-lift.geometry.json
```

Fetch the candidate refs named in the source manifest so the tool can load their
Git objects; it checks all bytes against SHA-256. An empty additions file is
`[]` to omit worksite candidates. Include the lift file only if it matches the
published survey (`3b64e773737e9a921d35b6c9a8f1cc0547e029fc`); its approaches
are compiled as **disconnected**, never linked to the two existing services,
and its 19.73 m vertical stroke is listed separately. Outputs are deterministic
SVG and JSON: no timestamp, no stored player state. Local staging paths are
not included in the JSON. Existing World and QA2 sample counters remain separate.

The review inventory separates a route drive on isolated native Web, a
driven engineering sample, a surveyed or constructed isolated candidate, and
a planning item. None is Android or signed delivery evidence. Planned entries
without exact geometry are listed in the backlog, never drawn or counted.
The district boundaries use the same authoritative sources as the approved
map; the outlines are not a terrain screenshot. The lake label is the
existing world anchor, not the polygon bounds of its S4 sampling envelope.

Only unique rail centreline edges count, independent of track direction or
wheel rails; duplicate IDs, duplicate exact silhouettes and duplicate station
IDs abort exports. The two isolated test layouts are counted in a separate
line item. Adjacent or overlapping symbols do not imply connectivity. The
JSON lists original ports, their pinned versions, the existing directed
boundary link and a separate non-authoritative namespace for survey-only
lift atlas adapters.
