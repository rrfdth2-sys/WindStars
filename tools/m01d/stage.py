"""Temporary overlay on a verified private generator, never on the source ZIP or the game."""
from dataclasses import asdict, replace
import hashlib
import io
import json
from pathlib import Path
import sys
from zipfile import ZipFile

PACKAGE = "a0aee5d675fba0cb5e4221d04c0265ba2a4dd01cdf8ee4a48e1952de94586bac"
BASE = "windstars_m01b3_machinery"
HERE = Path(__file__).resolve().parent


def sha(data):
    return hashlib.sha256(data).hexdigest()


def stage(archive, temp):
    data = Path(archive).read_bytes()
    if sha(data) != PACKAGE:
        raise ValueError("M01D_SOURCE_HASH")
    if any(key.startswith("windstars_machinery") for key in sys.modules):
        raise RuntimeError("M01D_USE_FRESH_PROCESS")
    root = Path(temp) / BASE
    with ZipFile(io.BytesIO(data)) as z:
        for member in z.infolist():
            name = Path(member.filename)
            if name.parts[0] != BASE or name.is_absolute() or ".." in name.parts:
                raise ValueError("M01D_BAD_ARCHIVE_MEMBER")
            if member.is_dir() or name.parts[1] not in {"windstars_machinery", "schemas", "presets", "dist"}:
                continue
            path = Path(temp) / name
            path.parent.mkdir(parents=True, exist_ok=True)
            with path.open("xb") as fp:
                fp.write(z.read(member))
    module = root / "windstars_machinery"
    (module / "__init__.py").write_text("")
    # Keep the supplier's OBB reader; replace, do not wrap, its two permissive gates.
    source, marker, _ = (module / "verifier.py").read_text().partition("def verify_lift_docking(")
    if not marker:
        raise ValueError("M01D_UNEXPECTED_VERIFIER")
    (module / "dock_gate.py").write_bytes((HERE / "geometry.py").read_bytes())
    (module / "verifier.py").write_text(
        source + "from .dock_gate import verify_lift_docking, verify_turntable_sweep\n")
    sys.path.insert(0, str(root))
    return root


def rig_params(raw):
    """Bridge B2 track + M01-P measured 280 kg test cart, NOT the B2 stock cart.

    The package's gauge_m means *centre pitch*. B2's inner gauge is 1.000 m.
    Never claim HOST_M01B2_CONFIRMED. The trial schema rejects this rig's
    larger flange. Bind only this frozen, versioned fixture, not arbitrary input.
    """
    from windstars_machinery.params import parse_machinery_params

    if "rail_spec" in raw:
        raise ValueError("M01D_NO_USER_RIG_OVERRIDE")
    p = parse_machinery_params(raw)
    if p.asset_type == "minecart_lift_platform" and (
        p.config["platform_length_m"] != 4 or p.config["platform_width_m"] < 1.51
    ):
        raise ValueError("M01D_4M_DECK_REQUIRED")
    if p.asset_type == "railway_turntable" and p.config["bridge_length_m"] < 2.75:
        raise ValueError("M01D_SHORT_BRIDGE")
    rail = replace(
        p.rail_spec, spec_source="M01D_RIG_280_V1_CANDIDATE",
        cart_mass_kg=280., cart_length_m=2.4, cart_width_m=1.24,
        gauge_m=1.06, rail_head_width_m=.06, rail_height_m=.06, rail_base_width_m=.06,
        wheel_diameter_m=.32, wheel_tread_width_m=.12, axle_base_m=1.56,
        flange_height_m=.052, flange_thickness_m=.044,
        # From inner edge of head (+/-0.500) to inner flange face (+/-0.432).
        # Includes the flange, NOT 68 mm of free air.
        min_flangeway_m=.068,
    )
    sig = {**p.canonical_signature, "rail_spec": asdict(rail)}
    digest = sha(json.dumps(sig, sort_keys=True, separators=(",", ":")).encode())
    return replace(p, rail_spec=rail, canonical_signature=sig,
                   asset_id=f"m01d_v1_{p.asset_type}_{digest[:16]}")


def generate(p, target):
    """Run the supplier's own LOD/COL pipeline for an isolated candidate."""
    from windstars_machinery.base_builder import export_machinery_asset
    from windstars_machinery.lift_builder import build_lift_platform
    from windstars_machinery.turntable_builder import build_turntable
    from windstars_machinery.signals_builder import build_priority1_asset
    build = {"minecart_lift_platform": build_lift_platform,
             "railway_turntable": build_turntable}.get(p.asset_type, build_priority1_asset)
    result = export_machinery_asset(p, target / p.asset_id, target / "textures",
                                    lambda lod: build(p, lod))
    return Path(result["lods"]["col"]["file"])
