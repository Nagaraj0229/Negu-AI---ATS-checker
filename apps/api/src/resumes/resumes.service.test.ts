import assert from "node:assert/strict";
import test from "node:test";
import { validateMetadata } from "./resumes.service.js";

const pdf = { originalname: "../private/Resume.pdf", mimetype: "application/pdf", size: 8, buffer: Buffer.from("%PDF-1.7") };
test("accepts matching signatures and strips path components", () => {
  assert.deepEqual(validateMetadata(pdf), { type: "PDF", name: "Resume.pdf" });
});
test("rejects empty, mismatched MIME, extension and signatures", () => {
  for (const file of [undefined, { ...pdf, buffer: Buffer.alloc(0) }, { ...pdf, mimetype: "text/plain" },
    { ...pdf, originalname: "file.docm" }, { ...pdf, buffer: Buffer.from("not a pdf") }]) {
    assert.throws(() => validateMetadata(file));
  }
});
test("accepts DOCX signature only with the matching MIME", () => {
  const doc = { originalname: "resume.docx", mimetype: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    size: 4, buffer: Buffer.from([0x50, 0x4b, 0x03, 0x04]) };
  assert.equal(validateMetadata(doc).type, "DOCX");
  assert.throws(() => validateMetadata({ ...doc, mimetype: "application/pdf" }));
});
