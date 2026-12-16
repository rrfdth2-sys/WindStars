# First-loop reporting snapshot

This standalone diagram draws measured world X/Z coordinates. It does not
modify the game, release a build, imply physical closure or grant travel.

```sh
node tools/m02-return-loop-map.mjs studio/examples/m02/first-loop-sources.json /tmp/first-loop
inkscape --export-type=png --export-filename=/tmp/first-loop.png /tmp/first-loop.svg
```

Fetch the exact source commits in the manifest before running. Inputs are
SHA-256 checked. The bundled west controls are a reporting-only projection
source: for each of twelve pieces, the raw input was selected by exact
SHA-256 in the published Rev2 contract, then existing cubic control triples
were copied without resampling or constructing missing segments. No joins
are inferred from drawing proximity. The dashed north profile is the actual
survey sequence, not commissioned steel. Only the pinned north sample is
drawn as physical. Its two true stops delimit 16.05753 m of travel inside
20.531 m constructed. The approved next 36 m is recorded as work started,
not track laid. Separate acceptance distances are not added to G or each
other. G remains 323.766319 m, 14 stations, five services, zero closed loops.
