import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { existsSync } from "node:fs";

const required = [
  "packages/contracts/src/candidate.ts", "packages/contracts/src/index.ts",
  "packages/contracts/src/candidate.test.ts",
  "apps/api/src/candidate/candidate.controller.ts", "apps/api/src/candidate/candidate.module.ts",
  "apps/api/src/candidate/candidate.service.ts", "apps/api/src/candidate/extraction.ts",
  "apps/api/src/candidate/comparison.ts", "apps/api/src/candidate/extraction.test.ts",
  "apps/api/src/candidate/comparison.test.ts",
  "apps/api/prisma/migrations/20261215220000_candidate_provenance_versions/migration.sql",
  "apps/web/src/app/candidate-profile/page.tsx", "apps/web/src/app/resumes/[id]/versions/page.tsx",
  "apps/web/src/components/candidate-workspace.tsx", "apps/web/src/components/resume-versions.tsx",
  "apps/web/src/lib/candidate.ts", "scripts/phase4-integration.mjs", "scripts/phase4-browser-check.mjs",
  "docs/phase-4-candidate-provenance.md", "scripts/verify-phase4-completeness.mjs",
];
if (process.argv.includes("--worktree")) {
  for (const path of required) if (!existsSync(path)) throw Error("Missing source: " + path);
} else try {
  execFileSync("git", ["--literal-pathspecs", "ls-files", "--error-unmatch", "--", ...required],
    { stdio: ["ignore", "pipe", "pipe"] });
} catch (error) {
  process.stderr.write("Required Phase 4 files are missing from the Git index:\n" + (error.stderr?.toString() ?? ""));
  process.exit(1);
}
const require = createRequire(resolve("apps/api/package.json"));
const contracts = require("@negu/contracts");
for (const name of ["FactCategorySchema", "FactStatusSchema", "FactInputSchema", "FactUpdateSchema",
  "ProfileUpdateSchema", "VersionInputSchema", "RestoreInputSchema", "ActiveVersionSchema"]) {
  if (typeof contracts[name]?.safeParse !== "function") throw Error("Missing runtime contract export: " + name);
}
if (!contracts.FactInputSchema.safeParse({ category: "SKILL", value: "Synthetic" }).success ||
    contracts.FactInputSchema.safeParse({ category: "UNKNOWN", value: "" }).success) {
  throw Error("Candidate contract validation failed");
}
console.log("PASS tracked Phase 4 sources and runtime contract exports");
