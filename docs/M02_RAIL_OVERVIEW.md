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
node tools/m02-rail-overview.mjs /path/to/pinned/districts.json /path/to/overview studio/examples/m02/world-overview-sources.json /path/to/meadow-jade-lift.geometry.json studio/examples/m02/world-overview-lift-sources.json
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

## U01 combined snapshot

The 8a968720 joint Web receipt promotes the North Ring–Mirror Lake through service
instead of counting the old standalone Mirror Lake service again. The two
registrations are installed in dependency order, then displayed in through-route
order using their pinned directed boundary. Total: five independent services,
251.573937 m, 12 stops. The changed-service true Web run was 77.493006 m
station to station; the joint return was not run (separate branch proves both
directions). No inter-service transfers, Android test, signing, or release.

The optional lift proof manifest supplies isolated manual operation and the
final zero-moving-pin regression, not a boundary admission. The orange two
approaches total 92.348666 m; 19.73 m is separate vertical travel. The three-stage
Z reserve is not mapped because it has no verified world placement.

## Mobile pictogram (second artifact; previous desktop figure is unchanged)

Append `studio/examples/m02/world-phone-sources.json` to the U01 command above
to generate `.phone.svg` and `.phone.json`. Fetch source commits named in the
manifest. The mobile drawing keeps the five F lines at 251.573937 m / 12 stops.
The exact independently driven increments at Silver Foothills and Jade West
are styled as dashed, not mounted in default F. Sum across verified candidates,
with the old tracks counted only once, is 323.766319 m / 14 stops.
The physical loop count remains zero. The optional U01 high-side lift ride
does not authorize an automatic crossing, and the lift approaches and stroke
are excluded from the total. No gameplay code is read from or altered by
the render pass except consuming Forge's existing projection and rail registry.

Determinism: two exports from the same SHA-pinned inputs compare byte-for-byte.

## G production Web mobile snapshot

Use `studio/examples/m02/world-phone-g-sources.json` as the final CLI
argument instead of the F mobile manifest. The renderer checks all 14
plotted station IDs, labels and locations against the pinned G scope
and checks the acceptance receipt for the same Web build. G is five
services in one production Web: 323.766319 m / 14 stops. These are
independent services and zero actual closed loops, not one route.
The optional lift is not part of default G; s43 is a verified closed
trial, shown only in text and excluded from railway topology and totals.
Prior phone figures and Library attachments are not changed.
