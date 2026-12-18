# M03 rail-walk visual markers
The Forge recipe mounts instanced, low-cost survey stones, warm lamps and work boxes along a supplied, measured on-foot route. It adds no collider, path, save, gameplay authority, or light; the caller must supply a verified walkable path and unique landmark indices. Protected collision and default scenes are unchanged by adding this module. The opt-in lower-berth world binding and scene assets are not part of this commit.

Run `node tests/m03-rail-walk-beacons.mjs`. The recipe was also exercised in an isolated lower-berth scene with seven markers and a Web walk/board/return/cold-reload regression; that is not Android or independent underground network acceptance.
