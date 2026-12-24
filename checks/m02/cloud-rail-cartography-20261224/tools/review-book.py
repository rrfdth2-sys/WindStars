"""Export a reading copy with the evidence plate first. Keep the atlas intact.
Print in a separate output folder. No private archives or game resources needed.
"""
import runpy
import sys
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from subprocess import run
from xml.etree.ElementTree import parse

ROOT = Path(__file__).resolve().parent.parent
ATLAS = ROOT / "output" / "pdf" / "M02-R8-rail-atlas.pdf"
COVER = ROOT / "evidence.svg"
TITLE = "风与群星之境 · M02 铁路工程与实测范围"


def cover():
    # Use the exact same glyph selection and page box as the engineering atlas.
    spec = runpy.run_path(str(ROOT / "tools" / "atlas-pdf.py"))
    cairo, svg = spec["c"], spec["SVG"]
    data = BytesIO()
    surface = cairo.PDFSurface(data, 1350, 900)
    surface.set_metadata(cairo.PDF_METADATA_TITLE, TITLE)
    surface.set_metadata(cairo.PDF_METADATA_CREATE_DATE, "2026-12-24")
    context = cairo.Context(surface)
    context.scale(.75, .75)
    context.set_line_cap(cairo.LINE_CAP_ROUND)
    context.set_line_join(cairo.LINE_JOIN_ROUND)
    options = cairo.FontOptions()
    options.set_hint_metrics(cairo.HINT_METRICS_OFF)
    context.set_font_options(options)
    tree = parse(COVER)
    clips = {"url(#" + n.get("id") + ")": n[0] for n in tree.findall(f".//{svg}clipPath")}
    spec["draw"](context, tree.getroot(), clips)
    context.show_page()
    surface.finish()
    sys.stdout.buffer.write(data.getvalue())


def export(out):
    import fitz
    from fontTools.cffLib import CFFFontSet
    from fontTools.ttLib import TTFont
    from pypdf import PdfReader

    assert out.resolve() != ROOT
    out.mkdir(exist_ok=True, parents=True)
    dest = out / "WindStars-M02-R8-Review.pdf"
    preview = out / "WindStars-M02-R8-Evidence.png"
    if dest.exists() or preview.exists():
        raise FileExistsError("Choose an empty destination for this reading copy")
    run(["node", "tools/evidence.mjs"], cwd=ROOT, check=True)
    raw = run(["/usr/bin/python3", __file__, "--cover"], check=True, capture_output=True).stdout
    original = fitz.open(stream=raw, filetype="pdf")
    book = fitz.open(stream=raw, filetype="pdf")
    for xref in range(1, book.xref_length()):
        if not book.xref_is_stream(xref) or book.xref_get_key(xref, "Subtype")[1] != "/CIDFontType0C":
            continue
        data = book.xref_stream(xref)
        fonts = CFFFontSet()
        fonts.decompile(BytesIO(data), TTFont())
        fonts.desubroutinize()
        data2 = BytesIO()
        fonts.compile(data2, TTFont())
        if len(data2.getvalue()) < len(data):
            book.update_stream(xref, data2.getvalue())
    atlas = fitz.open(ATLAS)
    assert len(atlas) == len(atlas.get_toc()) == 12
    book.insert_pdf(atlas)
    book.set_toc([[1, "总览  铁路工程与实测范围", 1]] +
                 [[level, name, page + 1] for level, name, page in atlas.get_toc()])
    book.set_metadata({"title": TITLE, "author": "WindStars / M02",
                       "subject": "Web R8 ON   |   evidence sheet + 12 engineering plates",
                       "creationDate": "D:20261224000000Z"})
    binary = book.tobytes(garbage=4, no_new_id=True, deflate=True, use_objstms=1)
    check = fitz.open(stream=binary, filetype="pdf")
    reader = PdfReader(BytesIO(binary))
    assert len(check) == len(check.get_toc()) == len(reader.pages) == len(reader.outline) == 13
    for i, page in enumerate(check):
        old = original[0] if not i else atlas[i - 1]
        assert page.get_pixmap().digest == old.get_pixmap().digest, i
        assert page.get_text() == old.get_text(), i
        assert check.get_toc()[i][2] == i + 1
        assert "M02" in reader.pages[i].extract_text()
    first = reader.pages[0].extract_text()
    for term in ["2,584.483318", "5.44", "58.435195", "16.886921", "HOLD", "1ac8029", "ef75f30"]:
        assert term in first, term
    image = check[0].get_pixmap(matrix=fitz.Matrix(2, 2), alpha=False)
    assert (image.width, image.height) == (2700, 1800)
    for file, content in [(dest, binary), (preview, image.tobytes("png"))]:
        file.write_bytes(content)
        assert file.read_bytes() == content
        print(file, len(content), sha256(content).hexdigest())


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("python tools/review-book.py <empty-output-directory>")
    if sys.argv[1] == "--cover":
        cover()
    else:
        export(Path(sys.argv[1]).resolve())
