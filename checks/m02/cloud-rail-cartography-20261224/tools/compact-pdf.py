"""Trim unused CFF subroutines and check the rendered result before replacing the PDF."""
from hashlib import sha256
from io import BytesIO
from pathlib import Path

import fitz
from fontTools.cffLib import CFFFontSet
from fontTools.ttLib import TTFont
from pypdf import PdfReader

PDF = Path(__file__).resolve().parent.parent / "output" / "pdf" / "M02-R8-rail-atlas.pdf"
source = PDF.read_bytes()
old = fitz.open(stream=source, filetype="pdf")
work = fitz.open(stream=source, filetype="pdf")
for xref in range(1, work.xref_length()):
    if not work.xref_is_stream(xref) or work.xref_get_key(xref, "Subtype")[1] != "/CIDFontType0C":
        continue
    data = work.xref_stream(xref)
    cff = CFFFontSet()
    cff.decompile(BytesIO(data), TTFont())
    cff.desubroutinize()
    out = BytesIO()
    cff.compile(out, TTFont())
    if len(out.getvalue()) < len(data):
        work.update_stream(xref, out.getvalue())
blob = work.tobytes(garbage=4, no_new_id=True, deflate=True, use_objstms=1)
doc = fitz.open(stream=blob, filetype="pdf")
assert doc.get_toc() == old.get_toc() and len(doc.get_toc()) == 12
pdf = PdfReader(BytesIO(blob))
assert len(pdf.pages) == len(doc) == len(pdf.outline) == len(old) == 12
for i, page in enumerate(doc):
    assert page.get_pixmap().digest == old[i].get_pixmap().digest, i + 1
    assert page.get_text() == old[i].get_text(), i + 1
    words = pdf.pages[i].extract_text()
    assert "M02" in words and "�" not in words
assert len(blob) < 1_000_000
PDF.write_bytes(blob)
print(f"{len(doc)} identical page renderings and text streams, {len(blob):,} bytes, {sha256(blob).hexdigest()}")
