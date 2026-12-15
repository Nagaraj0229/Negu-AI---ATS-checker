import test from "node:test";
import assert from "node:assert/strict";
import { compareVersions } from "./comparison.js";
import type { SnapshotFact } from "@negu/contracts";
const fact = (id: string, value: string): SnapshotFact => ({ id, value, category: "SKILL", details: {}, status: "USER_CONFIRMED" });
test("compares text and fact snapshots deterministically", () => {
  const result = compareVersions({ text: "one\nold\nsame", facts: [fact("1","old"),fact("2","removed"),fact("3","same")], extractionId: null },
    { text: "one\nnew\nsame", facts: [fact("1","new"),fact("3","same"),fact("4","added")], extractionId: null });
  assert.deepEqual(result.facts.map(f => f.kind).sort(), ["ADDED","REMOVED","MODIFIED","UNCHANGED"].sort());
  assert.deepEqual(result.lines.map(l => l.kind), ["UNCHANGED","REMOVED","ADDED","UNCHANGED"]);
  assert.equal(result.coarse, false);
});
test("bounds large comparisons", () => {
  const result = compareVersions({ text: "x\n".repeat(900), facts: [], extractionId: null },
    { text: "y", facts: [], extractionId: null });
  assert.equal(result.coarse, true); assert.equal(result.lines.length, 2);
});
