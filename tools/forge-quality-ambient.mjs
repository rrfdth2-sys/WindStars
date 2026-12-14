import {createHash} from "node:crypto";

// Converts exactly the existing browser A/B report family, not a formal quality-review receipt.
const version = "windstars.forge.ambient-night-flight-observation/1";
const match = (value, length) => typeof value === "string" && value.length === length && /^[a-f0-9]+$/.test(value);
const count = value => Number.isSafeInteger(value) && value >= 0;
const fields = ["petals", "motes", "drawCalls", "triangles", "petalCentersInFrustum", "moteCentersInFrustum"];

export function observeAmbientNightFlight(reportText, expected) {
  const reject = reason => ({version, status:"rejected", approval:"not-issued", reason});
  if (typeof reportText !== "string" || Buffer.byteLength(reportText) > 256 * 1024) return reject("invalid-size-or-type");
  if (!match(expected?.baseline, 40) || !match(expected?.candidate, 40) ||
      expected.baseline === expected.candidate || !match(expected?.sha256, 64)) return reject("missing-trusted-pins");
  const sha256 = createHash("sha256").update(reportText).digest("hex");
  if (sha256 !== expected.sha256) return reject("report-digest-mismatch");
  let report;
  try { report = JSON.parse(reportText); } catch { return reject("invalid-json"); }
  if (report?.baseline !== expected.baseline || report?.candidate !== expected.candidate) return reject("source-pin-mismatch");
  const {old, new: next} = report;
  if (typeof report.pose !== "string" || !report.pose.trim() ||
      !match(old?.screenshotSha256, 64) || !match(next?.screenshotSha256, 64) ||
      old.screenshotSha256 === next.screenshotSha256) return reject("missing-distinct-frame-references");
  if (old.android !== "NOT RUN" || next.android !== "NOT RUN") return reject("unsupported-device-tier");
  if (!Array.isArray(old.frames) || !Array.isArray(next.frames) ||
      old.frames.length < 2 || old.frames.length !== next.frames.length) return reject("incomplete-frame-pairs");
  const valid = (frame, mode) => frame?.mode === mode && frame.webgl === true &&
    typeof frame.label === "string" && !!frame.label.trim() &&
    typeof frame.hour === "string" && /^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(frame.hour) &&
    fields.every(key => count(frame[key])) && count(frame.petals + frame.motes) &&
    frame.petalCentersInFrustum <= frame.petals && frame.moteCentersInFrustum <= frame.motes;
  const pose = old.frames[0];
  if (!old.frames.every((a,i) => {
    const b = next.frames[i];
    return valid(a,"B23") && valid(b,"ambient-petals") &&
      a.label === pose.label && a.hour === pose.hour && a.label === b.label && a.hour === b.hour;
  })) return reject("inconsistent-browser-frame-data");

  const summarize = ({frames, screenshotSha256}) => ({
    screenshotSha256,
    peakRecordedAmbientCount: Math.max(...frames.map(f=>f.petals + f.motes)),
    ranges: Object.fromEntries(fields.map(key=>{
      const series = frames.map(f=>f[key]);
      return [key, [Math.min(...series), Math.max(...series)]];
    })),
  });
  return {
    version, status:"observation-only", approval:"not-issued",
    evidenceTier:"browser-webgl", android:"NOT RUN",
    source:{baseline:report.baseline, candidate:report.candidate, sha256}, pose:report.pose, samplesPerSide:old.frames.length,
    baseline:summarize(old), candidate:summarize(next),
    // These observations cannot fill a production-scope Forge metric or human signoff.
    qualityChecks:{},
    unproven:["peakAmbientCount","cameraReanchorJumps","mobileP95Ms","mobilePeakMiB",
      "blockedLegacyPaths","saveIdentityMismatches","manual"],
  };
}
