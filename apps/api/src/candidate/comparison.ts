import type { SnapshotFact, VersionContent } from "@negu/contracts";

export function compareVersions(a: VersionContent, b: VersionContent) {
  const left = new Map(a.facts.map(f => [f.id, f]));
  const right = new Map(b.facts.map(f => [f.id, f]));
  const facts: { kind: "ADDED" | "REMOVED" | "MODIFIED" | "UNCHANGED"; before: SnapshotFact | null; after: SnapshotFact | null }[] = [];
  for (const id of new Set([...left.keys(), ...right.keys()])) {
    const before = left.get(id) ?? null, after = right.get(id) ?? null;
    const kind = !before ? "ADDED" : !after ? "REMOVED" : JSON.stringify(before) === JSON.stringify(after) ? "UNCHANGED" : "MODIFIED";
    facts.push({ kind, before, after });
  }
  const x = a.text.split("\n"), y = b.text.split("\n");
  // Bound memory for long documents. Large inputs use a coarse replacement.
  const lines: { kind: "ADDED" | "REMOVED" | "UNCHANGED"; text: string }[] = [];
  if (x.length > 800 || y.length > 800) {
    if (a.text === b.text) return { facts, lines: [{ kind: "UNCHANGED" as const, text: a.text }], coarse: false };
    return { facts, lines: [{ kind: "REMOVED" as const, text: a.text }, { kind: "ADDED" as const, text: b.text }], coarse: true };
  }
  const table = Array.from({ length: x.length + 1 }, () => new Uint16Array(y.length + 1));
  for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) {
    table[i][j] = x[i] === y[j] ? 1 + table[i+1][j+1] : Math.max(table[i+1][j], table[i][j+1]);
  }
  let i = 0, j = 0;
  while (i < x.length || j < y.length) {
    if (i < x.length && j < y.length && x[i] === y[j]) { lines.push({ kind: "UNCHANGED", text: x[i++] }); j++; }
    else if (i < x.length && (j === y.length || table[i+1][j] >= table[i][j+1])) lines.push({ kind: "REMOVED", text: x[i++] });
    else lines.push({ kind: "ADDED", text: y[j++] });
  }
  return { facts, lines, coarse: false };
}
