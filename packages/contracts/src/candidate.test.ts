import test from "node:test";
import assert from "node:assert/strict";
import { FactInputSchema, FactUpdateSchema, VersionInputSchema, ActiveVersionSchema,
  type SnapshotFact, type VersionContent } from "./index";

test("candidate contracts export validated inputs and snapshots", () => {
  const fact: SnapshotFact = { id: "synthetic", category: "SKILL", value: "Example",
    details: {}, status: "USER_CONFIRMED" };
  const content: VersionContent = { text: "Example", facts: [fact], extractionId: null };
  assert.equal(content.facts.length, 1);
  assert.equal(FactInputSchema.safeParse({ category: "SKILL", value: "Example" }).success, true);
  assert.equal(FactInputSchema.safeParse({ category: "UNKNOWN", value: "Example" }).success, false);
  assert.equal(FactUpdateSchema.safeParse({ status: "USER_CONFIRMED" }).success, false);
  assert.equal(VersionInputSchema.safeParse({ title: "Synthetic", text: "Example" }).success, true);
  assert.equal(ActiveVersionSchema.safeParse({ versionId: "" }).success, false);
});
