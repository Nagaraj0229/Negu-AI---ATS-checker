import test from "node:test";
import assert from "node:assert/strict";
import { suggestFacts } from "./extraction.js";

test("extracts exact source spans without inferring skills or jobs", () => {
  const text = "EXPERIENCE\nEngineer at Example\nSkills\nUnknown framework\nsynthetic@example.test\nhttps://github.com/example";
  const result = suggestFacts({ id: "extraction", text, method: "DOCX", pages: [] });
  assert.deepEqual(result.map(f => f.category).sort(), ["CONTACT","LINK","SECTION","SECTION"].sort());
  for (const f of result) {
    assert.equal(text.slice(f.startOffset, f.endOffset), f.value);
    assert.equal(f.type, "DOCX_TEXT"); assert.equal(f.ocrPageConfidence, null);
  }
  assert.deepEqual(result, suggestFacts({ id: "extraction", text, method: "DOCX", pages: [] }));
});
test("preserves real page OCR metadata and skips unmatched pages", () => {
  const text = "Summary\n\nscan@example.test";
  const result = suggestFacts({ id: "scan", text, method: "MIXED", pages: [
    { page: 1, text: "Summary", method: "TEXT", confidence: null },
    { page: 2, text: "scan@example.test", method: "OCR", confidence: 83 },
    { page: 3, text: "missing@example.test", method: "OCR", confidence: null }
  ] });
  assert.equal(result.length, 2);
  const contact = result.find(f => f.category === "CONTACT")!;
  assert.equal(contact.page, 2); assert.equal(contact.type, "OCR");
  assert.equal(contact.ocrPageConfidence, 83);
  assert.equal(text.slice(contact.startOffset, contact.endOffset), contact.value);
});
test("limits suggestions and ignores ambiguous numeric strings", () => {
  const text = "2020-2024\n" + Array.from({length: 250}, (_,i) => "user" + i + "@example.test").join("\n");
  const result = suggestFacts({ id: "limit", text, method: "PDF", pages: [] });
  assert.equal(result.length, 200);
  assert.ok(result.every(f => f.category === "CONTACT"));
});
