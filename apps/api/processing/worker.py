"""Local, bounded document extraction. stdout is a single JSON response."""
import json
import os
import re
import subprocess
import sys
import zipfile
if sys.platform != "win32":
    import resource
    resource.setrlimit(resource.RLIMIT_AS, (1536 * 1024 * 1024, 1536 * 1024 * 1024))
    resource.setrlimit(resource.RLIMIT_CPU, (180, 180))
from pathlib import PurePosixPath

MAX_TEXT = 2_000_000
MAX_ZIP = 64 * 1024 * 1024
MAX_ENTRIES = 2000
MAX_IMAGE_PIXELS = 12_000_000

class InvalidDocument(Exception):
    def __init__(self, code):
        self.code = code

def fail(code):
    raise InvalidDocument(code)

def normalize(text):
    return "\n".join(re.sub(r"[^\S\n]+", " ", line).strip() for line in text.splitlines()).strip()

def check_zip(path):
    with zipfile.ZipFile(path) as z:
        entries = z.infolist()
        if len(entries) > MAX_ENTRIES or sum(e.file_size for e in entries) > MAX_ZIP:
            fail("ZIP_LIMIT")
        names = set()
        for e in entries:
            name = e.filename
            parts = PurePosixPath(name).parts
            if name in names or name.startswith("/") or "\\" in name or ".." in parts or e.flag_bits & 1:
                fail("INVALID_DOCX")
            names.add(name)
            lower = name.lower()
            if "vbaproject" in lower or lower.endswith((".bin", ".exe", ".js", ".vbs")):
                fail("MACRO_OR_EMBEDDED_CONTENT")
            if e.file_size > MAX_ZIP or (e.file_size > 1024 * 1024 and e.file_size > max(e.compress_size, 1) * 200):
                fail("ZIP_LIMIT")
        if not {"[Content_Types].xml", "word/document.xml"}.issubset(names):
            fail("INVALID_DOCX")
        for e in entries:
            if e.filename.lower().endswith((".xml", ".rels")):
                data = z.read(e)
                if re.search(br"<!\s*(DOCTYPE|ENTITY)", data, re.I) or b"\x00" in data:
                    fail("INVALID_XML")
                if e.filename == "[Content_Types].xml" and b"macroEnabled" in data:
                    fail("MACRO_OR_EMBEDDED_CONTENT")

def pdf(path, max_pages, validate, tesseract, language):
    from pypdf import PdfReader
    reader = PdfReader(path, strict=True)
    if reader.is_encrypted:
        fail("ENCRYPTED")
    count = len(reader.pages)
    if count < 1 or count > max_pages:
        fail("PAGE_LIMIT")
    if validate:
        return {"pageCount": count}
    pages, warnings = [], []
    rendered = None
    try:
        for index, page in enumerate(reader.pages):
            text = normalize(page.extract_text() or "")
            method, confidence = "TEXT", None
            if len(re.sub(r"\s", "", text)) < 20:
                import pypdfium2 as pdfium
                if rendered is None:
                    rendered = pdfium.PdfDocument(path)
                p = rendered[index]
                width, height = p.get_size()
                scale = min(2.5, (MAX_IMAGE_PIXELS / max(width * height, 1)) ** 0.5)
                if scale < 0.5:
                    fail("IMAGE_LIMIT")
                bitmap = p.render(scale=scale)
                image = bitmap.to_pil().convert("L")
                try:
                    import io
                    data = io.BytesIO()
                    image.save(data, format="PNG")
                    result = subprocess.run(
                        [tesseract, "stdin", "stdout", "-l", language, "tsv"],
                        input=data.getvalue(), stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                        timeout=int(os.environ.get("OCR_PAGE_TIMEOUT", "30")), check=True)
                    lines, scores = {}, []
                    for row in result.stdout.decode("utf-8", "replace").splitlines()[1:]:
                        fields = row.split("\t", 11)
                        if len(fields) != 12 or not fields[11].strip():
                            continue
                        score = float(fields[10])
                        if score >= 0:
                            scores.append(score)
                        key = tuple(fields[1:5])
                        lines.setdefault(key, []).append(fields[11])
                    ocr_text = normalize("\n".join(" ".join(words) for words in lines.values()))
                    if ocr_text:
                        text, method = ocr_text, "OCR"
                        confidence = round(sum(scores) / len(scores), 1) if scores else None
                        if confidence is None or confidence < 75:
                            warnings.append("LOW_OCR_CONFIDENCE_PAGE_" + str(index + 1))
                    else:
                        warnings.append("NO_TEXT_PAGE_" + str(index + 1))
                finally:
                    image.close()
                    bitmap.close()
                    p.close()
            pages.append({"page": index + 1, "text": text, "method": method, "confidence": confidence})
    finally:
        if rendered:
            rendered.close()
    text = "\n\n".join(p["text"] for p in pages)
    if not text.strip():
        fail("EMPTY")
    if len(text) > MAX_TEXT:
        fail("TEXT_LIMIT")
    if count > 1:
        warnings.append("PDF_READING_ORDER_MAY_VARY")
    methods = {p["method"] for p in pages}
    return {"pageCount": count, "text": text, "pages": pages,
            "method": "MIXED" if len(methods) > 1 else next(iter(methods)), "warnings": warnings}

def docx(path, validate):
    check_zip(path)
    from docx import Document
    from docx.oxml.ns import qn
    from docx.table import Table
    from docx.text.paragraph import Paragraph
    document = Document(path)
    if validate:
        return {"pageCount": None}
    def blocks(parent, element):
        out = []
        for child in element.iterchildren():
            if child.tag == qn("w:p"):
                out.append(Paragraph(child, parent).text)
            elif child.tag == qn("w:tbl"):
                table = Table(child, parent)
                for row in table.rows:
                    out.append("\t".join("\n".join(blocks(cell, cell._tc)) for cell in row.cells))
        return out
    lines = blocks(document, document.element.body)
    for section in document.sections:
        for part in (section.header, section.footer):
            if not part.is_linked_to_previous:
                lines.extend(blocks(part, part._element))
    text = normalize("\n".join(lines))
    if not text:
        fail("EMPTY")
    if len(text) > MAX_TEXT:
        fail("TEXT_LIMIT")
    return {"pageCount": None, "text": text, "pages": [], "method": "DOCX",
            "warnings": ["DOCX_PAGE_COUNT_UNAVAILABLE"]}

def main():
    req = json.load(sys.stdin)
    path = req["path"]
    if req["type"] == "PDF":
        return pdf(path, int(req["maxPages"]), req.get("validate", False),
                   req.get("tesseract", "tesseract"), req.get("language", "eng"))
    if req["type"] == "DOCX":
        return docx(path, req.get("validate", False))
    fail("UNSUPPORTED")

try:
    result = {"ok": True, "result": main()}
except InvalidDocument as exc:
    result = {"ok": False, "code": exc.code}
except subprocess.TimeoutExpired:
    result = {"ok": False, "code": "TIMEOUT"}
except FileNotFoundError:
    result = {"ok": False, "code": "OCR_UNAVAILABLE"}
except Exception:
    result = {"ok": False, "code": "INVALID_DOCUMENT"}
sys.stdout.write(json.dumps(result, ensure_ascii=True))
