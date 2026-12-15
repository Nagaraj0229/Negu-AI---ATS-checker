"""Synthetic end-to-end worker tests. OCR tests require the Tesseract executable."""
import io
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
import zipfile

from docx import Document
from PIL import Image, ImageDraw, ImageFont
from pypdf import PdfReader, PdfWriter
from pypdf.generic import DictionaryObject, NameObject, DecodedStreamObject

HERE = Path(__file__).resolve().parent

def fixtures(folder):
    folder.mkdir(parents=True, exist_ok=True)
    writer = PdfWriter()
    page = writer.add_blank_page(width=612, height=792)
    font = DictionaryObject({NameObject("/Type"): NameObject("/Font"), NameObject("/Subtype"): NameObject("/Type1"),
        NameObject("/BaseFont"): NameObject("/Helvetica")})
    page[NameObject("/Resources")] = DictionaryObject({NameObject("/Font"): DictionaryObject({
        NameObject("/F1"): writer._add_object(font)})})
    stream = DecodedStreamObject()
    stream.set_data(b"BT /F1 20 Tf 50 700 Td (Synthetic Resume Experience) Tj ET")
    page[NameObject("/Contents")] = writer._add_object(stream)
    writer.write(folder / "text.pdf")
    other = PdfWriter(); other.append(str(folder / "text.pdf")); other.add_metadata({"/Title": "Other synthetic"}); other.write(folder / "other.pdf")
    second = PdfWriter()
    second.append(str(folder / "text.pdf")); second.append(str(folder / "text.pdf"))
    second.write(folder / "multi.pdf")
    encrypted = PdfWriter()
    encrypted.append(str(folder / "text.pdf")); encrypted.encrypt("test-only")
    encrypted.write(folder / "encrypted.pdf")
    image = Image.new("RGB", (1400, 900), "white")
    draw = ImageDraw.Draw(image)
    draw.text((80, 100), "Synthetic Resume Experience", font=ImageFont.load_default(size=60), fill="black")
    image.save(folder / "scan.pdf", "PDF", resolution=150)
    image.close()
    mixed = PdfWriter()
    mixed.append(str(folder / "text.pdf")); mixed.append(str(folder / "scan.pdf"))
    mixed.write(folder / "mixed.pdf")
    doc = Document()
    doc.add_heading("Synthetic Resume", 0)
    doc.add_paragraph("Experience in sample systems", style="List Bullet")
    table = doc.add_table(rows=1, cols=2)
    table.cell(0, 0).text = "Project"; table.cell(0, 1).text = "Example"
    doc.sections[0].header.paragraphs[0].text = "Synthetic Header"
    doc.save(folder / "sample.docx")
    (folder / "bad.pdf").write_bytes(b"%PDF-not a valid document")
    (folder / "empty.pdf").write_bytes(b"")
    with zipfile.ZipFile(folder / "bomb.docx", "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("[Content_Types].xml", "<Types/>")
        z.writestr("word/document.xml", "A" * (2 * 1024 * 1024))
    with zipfile.ZipFile(folder / "macro.docx", "w") as z:
        z.writestr("[Content_Types].xml", "<Types/>")
        z.writestr("word/document.xml", "<document/>")
        z.writestr("word/vbaProject.bin", b"test")

def run_worker(path, kind, **options):
    request = {"path": str(path), "type": kind, "maxPages": 20, **options}
    p = subprocess.run([sys.executable, str(HERE / "worker.py")], input=json.dumps(request),
        text=True, capture_output=True, timeout=90, check=True)
    return json.loads(p.stdout)

class WorkerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory(dir=os.environ.get("TEST_TMPDIR"))
        cls.folder = Path(cls.tmp.name)
        fixtures(cls.folder)
    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()
    def test_pdf(self):
        result = run_worker(self.folder / "multi.pdf", "PDF")
        self.assertTrue(result["ok"]); self.assertEqual(result["result"]["pageCount"], 2)
        self.assertIn("Synthetic Resume", result["result"]["text"])
    def test_page_limit(self):
        self.assertEqual(run_worker(self.folder / "multi.pdf", "PDF", maxPages=1)["code"], "PAGE_LIMIT")
    def test_docx(self):
        r = run_worker(self.folder / "sample.docx", "DOCX")
        self.assertTrue(r["ok"])
        for text in ("Synthetic Resume", "Project", "Synthetic Header"):
            self.assertIn(text, r["result"]["text"])
    def test_invalid(self):
        for name, kind in (("bad.pdf", "PDF"), ("empty.pdf", "PDF"), ("bomb.docx", "DOCX"), ("macro.docx", "DOCX")):
            with self.subTest(name=name): self.assertFalse(run_worker(self.folder / name, kind)["ok"])
    def test_encrypted(self):
        self.assertEqual(run_worker(self.folder / "encrypted.pdf", "PDF")["code"], "ENCRYPTED")
    @unittest.skipUnless(shutil.which("tesseract"), "Tesseract not installed")
    def test_ocr(self):
        for name, method in (("scan.pdf", "OCR"), ("mixed.pdf", "MIXED")):
            with self.subTest(name=name):
                r = run_worker(self.folder / name, "PDF")
                self.assertTrue(r["ok"], r.get("code"))
                self.assertEqual(r["result"]["method"], method)
                self.assertIn("Synthetic Resume", r["result"]["text"])
    @unittest.skipIf(os.name == "nt", "POSIX executable fixture")
    def test_ocr_timeout(self):
        from unittest.mock import patch
        fake = self.folder / "slow-ocr"
        fake.write_text("#!/bin/sh\nexec sleep 3\n")
        fake.chmod(0o700)
        with patch.dict(os.environ, {"OCR_PAGE_TIMEOUT": "1"}):
            self.assertEqual(run_worker(self.folder / "scan.pdf", "PDF", tesseract=str(fake))["code"], "TIMEOUT")
    def test_missing_ocr(self):
        self.assertEqual(run_worker(self.folder / "scan.pdf", "PDF", tesseract="nonexistent-negu-ocr")["code"], "OCR_UNAVAILABLE")

if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "--fixtures":
        fixtures(Path(sys.argv[2]))
    else:
        unittest.main()
