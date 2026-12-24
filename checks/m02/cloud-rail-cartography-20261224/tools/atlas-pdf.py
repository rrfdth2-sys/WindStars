#!/usr/bin/env python3
"""Render just this atlas's SVG vocabulary with Pycairo and searchable Unicode.
Needs the Noto Sans CJK SC typeface and Poppler. No source assets are loaded.
"""
import io
import math
import re
from pathlib import Path
from subprocess import run
from xml.etree.ElementTree import parse

import cairo as c

ROOT = Path(__file__).resolve().parent.parent
PDF = ROOT / "output" / "pdf" / "M02-R8-rail-atlas.pdf"
SVG = "{http://www.w3.org/2000/svg}"
SHEETS = sorted((ROOT / "drawings").glob("[0-9][0-9]-*.svg"))
assert len(SHEETS) == 12


def rgb(ctx, colour):
    assert re.fullmatch("#[0-9a-fA-F]{6}", colour)
    ctx.set_source_rgb(*(int(colour[i : i + 2], 16) / 255 for i in (1, 3, 5)))


def box(ctx, node):
    x, y, w, h = (float(node.get(n)) for n in ("x", "y", "width", "height"))
    r = float(node.get("rx", "0"))
    if r == 0:
        ctx.rectangle(x, y, w, h)
    else:
        for i, (u, v) in enumerate(
            [(x + w - r, y + r), (x + w - r, y + h - r),
             (x + r, y + h - r), (x + r, y + r)]
        ):
            ctx.arc(u, v, r, (i - 1) * math.pi / 2, i * math.pi / 2)
        ctx.close_path()


def draw(ctx, node, clips):
    tag = node.tag.removeprefix(SVG)
    if tag in ("metadata", "title", "desc", "defs"):
        return
    if tag in ("svg", "g"):
        ctx.save()
        if node.get("clip-path"):
            box(ctx, clips[node.get("clip-path")])
            ctx.clip()
        for child in node:
            draw(ctx, child, clips)
        ctx.restore()
        return
    ctx.new_path()
    ctx.set_line_width(float(node.get("stroke-width", "1")))
    ctx.set_dash([float(x) for x in node.get("stroke-dasharray", "").split()])
    fill, stroke = node.get("fill", "none"), node.get("stroke", "none")
    if tag == "text":
        # SVG collapses whitespace. Preserve all other original Unicode codepoints.
        t = " ".join(node.text.split())
        wt = c.FONT_WEIGHT_BOLD if int(node.get("font-weight", "400")) >= 600 else c.FONT_WEIGHT_NORMAL
        ctx.select_font_face("Noto Sans CJK SC", c.FONT_SLANT_NORMAL, wt)
        ctx.set_font_size(float(node.get("font-size")))
        x, y = float(node.get("x")), float(node.get("y"))
        ratio = {"start": 0, "middle": .5, "end": 1}[node.get("text-anchor", "start")]
        width = ctx.text_extents(t).x_advance
        x -= width * ratio
        assert 0 < x < x + width < 1800 and 0 < y < 1200, t
        if stroke != "none":
            ctx.move_to(x, y)
            ctx.text_path(t)
            rgb(ctx, stroke)
            ctx.stroke()
        ctx.move_to(x, y)
        rgb(ctx, fill)
        ctx.show_text(t)
        return
    if tag == "rect":
        box(ctx, node)
    elif tag == "circle":
        ctx.arc(float(node.get("cx")), float(node.get("cy")), float(node.get("r")), 0, 2 * math.pi)
    elif tag in ("path", "polygon"):
        path = node.get("d")[1:] if tag == "path" else node.get("points")
        for i, xy in enumerate(path.split()):
            x, y = map(float, xy.split(","))
            (ctx.line_to if i else ctx.move_to)(x, y)
        if tag == "polygon":
            ctx.close_path()
    else:
        raise ValueError("Unsupported SVG shape " + tag)
    if fill != "none":
        rgb(ctx, fill)
        ctx.fill_preserve()
    if stroke != "none":
        rgb(ctx, stroke)
        ctx.stroke()
    ctx.new_path()


def build():
    data = io.BytesIO()
    surface = c.PDFSurface(data, 1350, 900)
    surface.set_metadata(c.PDF_METADATA_TITLE, "风与群星之境 · M02 铁路工程测绘册")
    surface.set_metadata(c.PDF_METADATA_AUTHOR, "WindStars / M02")
    surface.set_metadata(c.PDF_METADATA_SUBJECT, "R8 ON / 72eaf861ab7037f0e7b4f7d47fc77b2d1f3f3343cebc7b6fa0c3bdb29be5e98d")
    surface.set_metadata(c.PDF_METADATA_CREATE_DATE, "2026-12-24")
    ctx = c.Context(surface)
    ctx.scale(.75, .75)
    ctx.set_line_cap(c.LINE_CAP_ROUND)
    ctx.set_line_join(c.LINE_JOIN_ROUND)
    font = c.FontOptions()
    font.set_hint_metrics(c.HINT_METRICS_OFF)
    ctx.set_font_options(font)
    titles = []
    for num, src in enumerate(SHEETS, 1):
        tree = parse(src)
        assert src.name.startswith(f"{num:02}-")
        assert tree.getroot().attrib["viewBox"] == "0 0 1800 1200"
        title = tree.findtext(SVG + "title").replace("M02 · ", "")
        titles.append(title)
        surface.add_outline(c.PDF_OUTLINE_ROOT, f"{num:02}  {title}", f"page={num}", c.PDF_OUTLINE_FLAG_OPEN)
        clips = {"url(#" + n.get("id") + ")": n[0] for n in tree.findall(f".//{SVG}clipPath")}
        draw(ctx, tree.getroot(), clips)
        ctx.show_page()
    surface.finish()
    blob = data.getvalue()
    raw = run(["pdftotext", "-", "-"], input=blob, capture_output=True, check=True).stdout.decode()
    pages = [page for page in raw.split("\f") if page.strip()]
    assert len(pages) == len(titles)
    for title, page in zip(titles, pages):
        flat = re.sub(r"\s+", "", page)
        assert re.sub(r"\s+", "", title) in flat, (title, flat[:150])
        assert "WINDSTARS" in flat and "M02" in flat and "共12张" in flat
        assert "HOLD" in flat or "不并入R8" in flat
        assert "�" not in page
    assert "2,584.483" in pages[0] and "0.218720" in pages[6] and "694.688185" in pages[-1]
    PDF.parent.mkdir(parents=True, exist_ok=True)
    PDF.write_bytes(blob)
    print(f"{PDF.name}   {len(pages)} searchable sheets with bookmarks   {len(blob):,} bytes")


if __name__ == "__main__":
    build()
