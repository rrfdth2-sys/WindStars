"""Separate rotation at the hair joint from the character's world turn.
Reads verified local captures. Writes only bounded deltas, counts and hashes.
"""
import hashlib
import json
import sys
from pathlib import Path

import numpy as np


def take(folder):
    raw = (folder / "poses.bin").read_bytes()
    desc = json.loads((folder / "capture.json").read_text())
    frames = json.loads((folder / "samples.json").read_text())
    assert hashlib.sha256(raw).hexdigest() == desc["poseHash"]
    assert desc["trajectory"] == "12aa670b4b527d38cebcffcb8578b37c62da72550e59a9635f0704325e6890d3"
    assert desc["frames"] == len(frames) == 2700
    m = np.frombuffer(raw, "<f4").reshape(2700, 65, 4, 4).swapaxes(-1, -2).astype(np.float64)
    assert np.isfinite(m).all()
    return m, frames, desc["poseHash"]


base, c, d = map(Path, sys.argv[1:])
before, reference, digest = take(base)


def metrics(path):
    after, samples, signature = take(path)
    # Both matrices map bind space to model/world space under the same root.
    # Isolate the relative rotation BEFORE measuring changes between frames.
    changed = (after != before).any(axis=(0,2,3))
    assert np.flatnonzero(changed).tolist() == [4,5]
    relative = np.linalg.inv(before[:,4]) @ after[:,4]
    rotation = relative[:, :3, :3]
    assert np.max(np.abs(np.linalg.det(rotation)-1)) < 1e-6
    assert np.max(np.abs(rotation.swapaxes(-1,-2) @ rotation - np.eye(3))) < 1e-6
    propagated = after[:,4] @ np.linalg.inv(before[:,4]) @ before[:,5]
    child_rot = np.max(np.abs(propagated[:,:3,:3] - after[:,5,:3,:3]))
    child_mm = np.max(np.linalg.norm(propagated[:,:3,3] - after[:,5,:3,3], axis=1))*1000
    assert child_rot < 1e-6 and child_mm < .04

    def degrees(r):
        return np.degrees(np.arccos(np.clip((np.trace(r,axis1=1,axis2=2)-1)/2,-1,1)))

    # Project small Float32 rounding errors onto SO(3) before the angular test.
    u, _, vt = np.linalg.svd(rotation)
    r = u @ vt
    magnitude = degrees(r)
    delta = degrees(r[:-1].swapaxes(1,2) @ r[1:])
    assert magnitude.max() < np.degrees(.29)
    assert delta.max() < 6
    offset = np.array([v["ends"] for v in samples])-np.array([v["ends"] for v in reference])
    tip_mm = np.linalg.norm(np.diff(offset,axis=0),axis=1)*1000
    peak_index = int(np.argmax(tip_mm))
    yaw = np.array([v["yaw"] for v in samples])
    assert np.array_equal(yaw,[v["yaw"] for v in reference])
    turn_delta = abs(np.degrees(np.angle(np.exp(1j*np.diff(yaw)[peak_index]))))
    return dict(matrices=signature, changed=[4,5], maximumJointRotationDeg=round(float(magnitude.max()),5),
                maxLocalChangeDeg=round(float(delta.max()),5),
                localChangeP95Deg=round(float(np.percentile(delta,95)),5),
                localChangeP99Deg=round(float(np.percentile(delta,99)),5),
                inheritedChildResidualMm=round(float(child_mm),6),
                maximumOffsetChange=dict(tick=peak_index+2, action=samples[peak_index+1]["anim"],
                    worldSampleMm=round(float(tip_mm[peak_index]),3),
                    sameControllerTurnDeg=round(float(turn_delta),5),
                    localRotationChangeDeg=round(float(delta[peak_index]),5)))


print(json.dumps(dict(scope="2700 R8 native poses. World hair-tip probe and local rotation are separate.",
                      B=digest, C=metrics(c), D=metrics(d)),indent=2))
