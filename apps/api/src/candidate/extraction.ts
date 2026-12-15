import { createHash } from "node:crypto";
import type { FactCategory } from "@negu/contracts";

export type SourcePage = { page: number; text: string; method: string; confidence: number | null };
export type Suggestion = {
  category: FactCategory; value: string; page: number | null; startOffset: number; endOffset: number;
  type: "PDF_TEXT" | "DOCX_TEXT" | "OCR"; ocrPageConfidence: number | null; importKey: string;
};
export function suggestFacts(extraction: { id: string; text: string; method: string; pages: unknown }): Suggestion[] {
  const result: Suggestion[] = [];
  const pages = Array.isArray(extraction.pages) ? extraction.pages as SourcePage[] : [];
  const segments: { text: string; offset: number; page: number | null; type: Suggestion["type"]; confidence: number | null }[] = [];
  if (pages.length) {
    let cursor = 0;
    for (const page of pages) {
      if (typeof page.text !== "string" || !Number.isInteger(page.page)) continue;
      const offset = extraction.text.indexOf(page.text, cursor);
      if (offset < 0) continue; // Never invent an offset when the source cannot be matched.
      cursor = offset + page.text.length;
      segments.push({ text: page.text, offset, page: page.page, type: page.method === "OCR" ? "OCR" : "PDF_TEXT",
        confidence: page.method === "OCR" && typeof page.confidence === "number" ? page.confidence : null });
    }
  } else {
    segments.push({ text: extraction.text, offset: 0, page: null, type: extraction.method === "DOCX" ? "DOCX_TEXT" : "PDF_TEXT", confidence: null });
  }
  const patterns: { category: FactCategory; regex: RegExp; accept?: (s: string) => boolean }[] = [
    { category: "CONTACT", regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi },
    { category: "LINK", regex: /https?:\/\/(?:www\.)?(?:linkedin\.com|github\.com)\/[^\s<>"']+/gi },
    { category: "CONTACT", regex: /\+?\d[\d ()-]{7,20}\d/g, accept: s => { const n = s.replace(/\D/g, "").length; return n >= 10 && n <= 15; } },
    { category: "SECTION", regex: /^(?:professional summary|summary|work experience|experience|education|technical skills|skills|projects|certifications|achievements|languages)\s*:?$/gim },
  ];
  for (const segment of segments) for (const pattern of patterns) {
    for (const match of segment.text.matchAll(pattern.regex)) {
      const value = match[0].trim().replace(pattern.category === "LINK" ? /[.,;:)]+$/ : /$^/, "");
      if (!value || value.length > 4000 || (pattern.accept && !pattern.accept(value))) continue;
      const startOffset = segment.offset + (match.index ?? 0);
      const endOffset = startOffset + value.length;
      if (result.some(r => r.startOffset === startOffset && r.endOffset === endOffset)) continue;
      const importKey = createHash("sha256").update([extraction.id, pattern.category, startOffset, endOffset].join(":")).digest("hex");
      result.push({ category: pattern.category, value, page: segment.page, startOffset, endOffset,
        type: segment.type, ocrPageConfidence: segment.confidence, importKey });
      if (result.length >= 200) return result;
    }
  }
  return result;
}
