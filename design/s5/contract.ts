// S5-A design-only TypeScript shape. Not imported or compiled into G6.
// A type is not a validator. Size, trust, ownership and geometric gates are
// specified in docs/S5_A_WIRE.md. Art fixture digests are illustrative.
export type Sha256 = string; // only /^[0-9a-f]{64}$/
export type StableId = string; // namespaced, version-independent, never reused
export type ApplicationVersion = string; // distinct from engine ABI
export type Layer = "L-2" | "L-1" | "L0" | "L+1" | "L+2";
export type VecMM = [xMm: number, yMm: number, zMm: number];
export type BoundsMM = [min: VecMM, exclusiveMax: VecMM];
export type Ref = { sha256: Sha256; bytes: number };
export type ObjectRef = Ref & {
  codec: "grid-i16le" | "mesh-indexed-v1" | "model-glb-filtered" | "texture-ktx2-approved";
  decodedBytesLimit: number;
  blocks: Ref[];
};
export type Needs = "zone-stream-r1" | "terrain1" | "cavern1" | "structure1" | "carrier1" | "hydro1" | "habitat1";
export type Identity = {
  worldId: "windstars";
  protocolVersion: 2;
  layoutVersion: 1;
  engineAbi: "windstars.world.2";
  minCore: ApplicationVersion;
  needs: Needs[];
};
export type Envelope = {
  envelopeVersion: 1;
  keyId: string; // pinned/rotated key registry; never establishes trust itself
  payloadB64: string;
  signatureB64: string;
};
export type Catalog = Identity & {
  kind: "windstars.world-v2.catalog";
  catalogSeq: number;
  issuedAt: string;
  releases: { packId: StableId; displayName: string; release: Ref }[];
};
export type Release = Identity & {
  kind: "windstars.world-v2.release";
  packId: StableId;
  revision: number;
  builtAgainst: Sha256;
  requires: { packId: StableId; release: Ref }[];
  conflicts: StableId[];
  root: Ref;
  objects: Ref[]; // closed set of approved recipes, world/metadata blobs
};
export type Locator = {
  zoneId: StableId;
  layer: Layer;
  ix: number;
  iz: number;
  band: number;
};
export type Owner = Locator & { boundsMm: BoundsMM; originMm: VecMM };
export type Root = {
  kind: "windstars.world-v2.index-root";
  worldId: "windstars";
  layoutVersion: 1;
  tileMeters: 64;
  pages: {
    id: StableId;
    boundsMm: BoundsMM;
    layers: Layer[];
    page: Ref;
  }[];
};
export type IndexPage = {
  kind: "windstars.world-v2.index-page";
  id: StableId;
  entries: {
    owner: Owner;
    title: string;
    region: Ref;
    neighborTiles: Locator[];
    preview: Ref | null;
  }[];
};
export type Anchor = { id: StableId; layer: Layer; localMm: VecMM };
export type Seam = {
  id: StableId;
  neighbor: Locator;
  counterpart: StableId;
  kind: "terrain" | "walk" | "water" | "carrier";
  proof: Ref;
  exit: StableId;
};
export type AssetPlacement = {
  id: StableId;
  assetId: string; // existing resource catalog alias, not path, never URI
  profileSha: Sha256;
  localMm: VecMM;
  yawMilliRadians: number;
  scalePermille: number;
  style: "stock" | "jade" | "indigo";
  collider: "none" | "trunk" | "approved-box" | "approved-open-shell";
};
export type Geometry =
  | { kind: "terrain"; id: StableId; heightDatumMm: number; heights: Ref; inheritMask: Ref; tints: Ref; cutMask: Ref; samples: [65, 65]; stepMm: 1000; edgeKeys: StableId[] }
  | { kind: "cavern"; id: StableId; solid: Ref; collision: Ref; exits: StableId[]; geometryRev: Sha256 }
  | { kind: "building"; id: StableId; placement: AssetPlacement; doors: StableId[]; navigation: "none" | "existing-hinged-door" }
  | { kind: "transport"; id: StableId; style: "lift" | "cable" | "boat"; lineMm: VecMM[]; stops: StableId[]; requiredResident: Locator[]; safeStops: StableId[] }
  | { kind: "water"; id: StableId; data: Ref; bedOwner: StableId; geometryRev: Sha256; exitIds: StableId[] }
  | { kind: "ecology"; id: StableId; seed: number; ownerWater: StableId; stock: Ref; densityPermille: number };
export type Region = {
  kind: "windstars.world-v2.region";
  identity: Owner;
  title: string;
  anchors: Anchor[];
  returnAnchor: StableId;
  seams: Seam[];
  components: Geometry[];
  budget: {
    nearTriangles: number;
    colliders: number;
    gpuBytes: number;
    decodedBytes: number;
  };
};
export type Closure = {
  generation: number;
  active: Ref[]; // manifests, complete closure, not partial wildcards
  previous: Ref[];
  candidate: {
    planId: StableId;
    baseGeneration: number;
    target: Ref[];
    state: "queued" | "mounting";
  } | null;
};
export type SafeLocalState =
  | { kind: "active"; generation: number; layers: Layer[] }
  | { kind: "waiting"; reason: "not-installed" | "loading" | "incompatible" | "insufficient-space" }
  | { kind: "blocked"; reason: "invalid-hash" | "lost-asset" | "unsafe-entry" | "conflict" };
